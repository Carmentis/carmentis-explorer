<template>
    <div class="page">
        <PageHeader title="Virtual blockchains" subtitle="All virtual blockchains, by type" />
        <SelectButton
            class="mb-4"
            v-model="vbType"
            :options="vbOptions"
            optionLabel="label"
            optionValue="value"
            @change="vbSelect"
            :allowEmpty="false"
        />
        <DataTable
            :value="vbs"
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
                <div class="empty">No virtual blockchains found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column field="hash" header="ID">
                <template #body="{ data }">
                    <RouterLink :to="routes.virtualBlockchain(data.id)" class="mono-cell entity-link" :title="data.id">
                        {{ minWidth(768) ? shortenHash(data.id) : shortenHash(data.id, 6, 4) }}
                    </RouterLink>
                </template>
            </Column>
            <Column field="type" header="Type">
                <template #body="{ data }">
                    <span class="type-badge" :class="vbTypeInfo(data.typeId).badge">{{ vbTypeInfo(data.typeId).label }}</span>
                </template>
            </Column>
            <Column field="height" header="Height" bodyClass="num" />
            <Column field="lastModified" header="Last modified">
                <template #body="{ data }">
                    <span class="whitespace-nowrap" :title="formatDate(data.lastModified)">{{ getTimeAgo(data.lastModified) }}</span>
                </template>
            </Column>
            <Column v-if="minWidth(1000)" field="lastMicroblockHash" header="Last microblock">
                <template #body="{ data }">
                    <RouterLink :to="routes.microblock(data.lastMicroblockHash)" class="mono-cell text-fg" :title="data.lastMicroblockHash">
                        {{ shortenHash(data.lastMicroblockHash) }}
                    </RouterLink>
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { minWidth } from '@/utils/minWidth'
import { shortenHash } from '@/utils/shortenHash'
import { vbTypeInfo } from '@/utils/vbTypes'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import SelectButton from 'primevue/selectbutton'
import { VB_NAME, VirtualBlockchainType } from '@cmts-dev/carmentis-sdk-core'
import { getTimeAgo, formatDate } from "@/utils/formatTime"
import * as api from '@/indexer-sdk/indexer-api'
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { usePagination } from '@/utils/pagination'

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const vbs = ref<Vb[]>([])
interface Option {
    label: string;
    value: number;
}
const vbOptions = ref<Option[]>([
    { label: 'All', value: -1 },
    { label: 'Protocol', value: VirtualBlockchainType.PROTOCOL_VIRTUAL_BLOCKCHAIN },
    { label: 'Accounts', value: VirtualBlockchainType.ACCOUNT_VIRTUAL_BLOCKCHAIN },
    { label: 'Organizations', value: VirtualBlockchainType.ORGANIZATION_VIRTUAL_BLOCKCHAIN },
    { label: 'Nodes', value: VirtualBlockchainType.NODE_VIRTUAL_BLOCKCHAIN },
    { label: 'Applications', value: VirtualBlockchainType.APPLICATION_VIRTUAL_BLOCKCHAIN },
    { label: 'App. Ledgers', value: VirtualBlockchainType.APP_LEDGER_VIRTUAL_BLOCKCHAIN },
])
const vbType = ref<Number>(-1)

export interface Vb {
    id: string
    type: string
    typeId: number
    height: number
    lastModified: Date
    lastMicroblockHash: string
}

async function vbSelect(event: any) {
    loading.value = true
    try {
        await load(event.value)
    } finally {
        loading.value = false
    }
}

const onRowClick = (event: DataTableRowClickEvent) => {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.virtualBlockchain(event.data.id)
    }
}

async function load(type: number) {
    const fetchedVbs = await api.appControllerGetVirtualBlockchains({
        sort: 'modificationTimestamp',
        order: 'DESC',
        ...type !== -1 && { type },
        offset: pagination.first,
    })
    pagination.totalRecords = fetchedVbs.data.totalRecords;
    vbs.value = []
    for (const vb of fetchedVbs.data.items) {
        vbs.value.push({
            id: vb.virtualBlockchainId,
            height: vb.height,
            type: VB_NAME[vb.type],
            typeId: vb.type,
            lastModified: new Date(vb.modificationTimestamp * 1000),
            lastMicroblockHash: vb.lastMicroblockHash,
        })
    }
}

onMounted(async () => {
    try {
        await load(-1)
    } catch (error) {
        console.error('Error fetching virtual blockchains:', error)
    } finally {
        loading.value = false
    }
})
</script>
