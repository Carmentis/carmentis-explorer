<template>
    <div class="page">
        <PageHeader title="Accounts" subtitle="Token accounts and their balances" />

        <DataTable
            :value="accounts"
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
                <div class="empty">No accounts found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column field="hash" header="ID">
                <template #body="{ data }">
                    <RouterLink :to="routes.account(data.hash)" class="mono-cell entity-link" :title="data.hash">{{ shortenHash(data.hash) }}</RouterLink>
                </template>
            </Column>
            <Column v-if="minWidth(1000)" field="pk" header="Public key">
                <template #body="{ data }">
                    <span class="mono-cell" :title="data.pk">{{ shortenHash(data.pk, 20, 4) || "(none)" }}</span>
                </template>
            </Column>
            <Column field="balance" header="Balance" headerClass="align-right" bodyClass="align-right num whitespace-nowrap">
                <template #body="{ data }">
                    <PriceDisplay :amount="data.balance" :show-fiat="false" />
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { CMTSToken, TokenUnit } from '@cmts-dev/carmentis-sdk-core'
import { minWidth } from '@/utils/minWidth'
import { shortenHash } from '@/utils/shortenHash'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable';
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import * as api from "@/indexer-sdk/indexer-api";
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { usePagination } from '@/utils/pagination'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const accounts = ref<Account[]>([])

export interface Account {
    hash: string
    pk: string
    balance: number
}

const onRowClick = (event: DataTableRowClickEvent) => {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.account(event.data.hash)
    }
}

onMounted(async () => {
    try {
        const fetchedAccounts = await api.appControllerGetAccounts({
            sort: "balance",
            order: "DESC",
            offset: pagination.first,
        });
        pagination.totalRecords = fetchedAccounts.data.totalRecords;
        accounts.value = []
        for (const account of fetchedAccounts.data.items) {
            accounts.value.push({
                hash: account.id,
                pk: account.publicKey,
                balance: CMTSToken.createAtomic(account.balance).getAmountAsCMTS(),
            })
        }
    } catch (error) {
        console.error('Error fetching accounts:', error)
    } finally {
        loading.value = false
    }
})
</script>
