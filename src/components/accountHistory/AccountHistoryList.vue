<template>
    <div class="page">
        <PageHeader
            v-if="accountId"
            title="Account history"
            :hash="accountId"
            :crumbs="[{ label: 'Account history', to: '/account-history' }, { label: shortenHash(accountId, 6, 4), mono: true }]"
        >
            <template #actions>
                <RouterLink :to="routes.account(accountId)" class="link-button">
                    <i class="pi pi-user" aria-hidden="true"></i>Account
                </RouterLink>
            </template>
        </PageHeader>
        <PageHeader v-else title="Latest operations" subtitle="Token transfers, fees, staking and other operations on all accounts" />

        <DataTable
            :value="history"
            :loading="loading"
            :paginator="true"
            :lazy="true"
            :rows="pagination.pageSize"
            :rowsPerPageOptions="pagination.sizeOptions"
            :first="pagination.first"
            :totalRecords="pagination.totalRecords"
            @page="pagination.newPage"
            rowHover
            @row-click="onRowClick"
            class="clickable-table"
        >
            <template #empty>
                <div class="empty">No history found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column field="accountId" header="Account">
                <template #body="{ data }">
                    <RouterLink :to="routes.account(data.accountId)" class="mono-cell entity-link" :title="data.accountId">
                        {{ shortenHash(data.accountId) }}
                    </RouterLink>
                </template>
            </Column>
            <Column v-if="minWidth(1200)" field="linkedAccountId" header="Linked account">
                <template #body="{ data }">
                    <RouterLink v-if="data.linkedAccountId" :to="routes.account(data.linkedAccountId)" class="mono-cell text-fg" :title="data.linkedAccountId">
                        {{ shortenHash(data.linkedAccountId) }}
                    </RouterLink>
                </template>
            </Column>
            <Column field="timestamp" header="Date">
                <template #body="{ data }">
                    <span class="whitespace-nowrap" :title="formatDate(data.timestamp)">{{ getTimeAgo(data.timestamp) }}</span>
                </template>
            </Column>
            <Column field="type" header="Operation">
                <template #body="{ data }">
                    <span class="operation" :class="data.incoming ? 'incoming' : 'outgoing'">
                        <i :class="data.incoming ? 'pi pi-arrow-down-left' : 'pi pi-arrow-up-right'" aria-hidden="true"></i>
                        <span :title="data.type">{{ data.type }}</span>
                    </span>
                </template>
            </Column>
            <Column v-if="minWidth(1000)" field="chainReference" header="Chain ref.">
                <template #body="{ data }">
                    <RouterLink v-if="data.chainRefLink" :to="data.chainRefLink" class="text-fg font-medium">{{ data.chainRefName }}</RouterLink>
                    <span v-else>{{ data.chainRefName }}</span>
                </template>
            </Column>
            <Column field="amount" header="Amount" headerClass="align-right" bodyClass="align-right num whitespace-nowrap">
                <template #body="{ data }">
                    <PriceDisplay :amount="data.amount" :show-fiat="false" />
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { minWidth } from '@/utils/minWidth'
import { shortenHash } from '@/utils/shortenHash.ts'
import type { DataTableRowClickEvent } from 'primevue/datatable'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import {
    BK_NAMES,
    BK_PLUS,
    CMTSToken,
    Utils,
    BlockchainUtils,
    Base64,
    ChainReferenceType,
} from '@cmts-dev/carmentis-sdk-core'
import { getTimeAgo, formatDate } from '@/utils/formatTime'
import * as api from '@/indexer-sdk/indexer-api.ts'
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { usePagination } from '@/utils/pagination'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"

const navigation = useNavigation();
const pagination = usePagination();

const route = useRoute()
const accountId = route.params.accountId as string | undefined
const loading = ref(true)
const history = ref<AccountHistory[]>([])

export interface AccountHistory {
    accountId: string
    height: number
    linkedAccountId: string
    timestamp: Date
    incoming: boolean
    type: string
    chainRefName: string
    chainRefLink: string
    amount: number
}

const onRowClick = (event: DataTableRowClickEvent) => {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.accountHistoryHeight(event.data.accountId, event.data.height)
    }
}

onMounted(async () => {
    try {
        const accountId =
            typeof route.params.accountId === 'string' ? route.params.accountId : undefined
        const fetchedHistory = await api.appControllerGetAccountHistory({
            account_id: accountId,
            sort: accountId ? 'height' : 'timestamp',
            order: 'DESC',
            offset: pagination.first,
        })
        pagination.totalRecords = fetchedHistory.data.totalRecords;
        history.value = []
        for (const entry of fetchedHistory.data.items) {
            const encodedChainRef = Base64.decodeBinary(entry.chainReference, Base64.BASE64);
            const chainRef = BlockchainUtils.decodeChainReference(encodedChainRef);
            let chainRefName = "(unknown)";
            let chainRefLink = "";

            switch (chainRef.type) {
                case ChainReferenceType.BLOCK: {
                    chainRefName = `Block ${chainRef.height}`;
                    chainRefLink = `/block/height/${chainRef.height}`;
                    break;
                }
                case ChainReferenceType.MICROBLOCK: {
                    chainRefName = "Microblock";
                    chainRefLink = `/vb/mb/${Utils.binaryToHexa(chainRef.microblockHash)}`;
                    break;
                }
                case ChainReferenceType.SECTION: {
                    chainRefName = "Section";
                    chainRefLink = `/vb/mb/${Utils.binaryToHexa(chainRef.microblockHash)}/${chainRef.sectionIndex}`;
                    break;
                }
            }

            history.value.push({
                accountId: entry.accountId,
                height: entry.height,
                linkedAccountId: entry.linkedAccountId,
                timestamp: new Date(entry.timestamp * 1000),
                incoming: !!(entry.type & BK_PLUS),
                type: BK_NAMES[entry.type],
                chainRefName,
                chainRefLink,
                amount: CMTSToken.createAtomic(entry.amount).getAmountAsCMTS(),
            })
        }
    } catch (error) {
        console.error('Error fetching organizations:', error)
    } finally {
        loading.value = false
    }
})
</script>

<style scoped>
.operation {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
}

.operation .pi {
    font-size: 0.75rem;
    width: 22px;
    height: 22px;
    display: inline-grid;
    place-items: center;
    border-radius: 6px;
}

.incoming .pi {
    color: var(--success);
    background: var(--success-soft);
}

.outgoing .pi {
    color: var(--warning);
    background: var(--warning-soft);
}
</style>
