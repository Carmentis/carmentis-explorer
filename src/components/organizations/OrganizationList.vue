<template>
    <div class="page">
        <h2>Organizations</h2>

        <DataTable
            :value="organizations"
            :loading="loading"
            :paginator="true"
            :lazy="true"
            :rows="pagination.pageSize"
            :rowsPerPageOptions="pagination.sizeOptions"
            :first="pagination.first"
            :totalRecords="pagination.totalRecords"
            @page="pagination.newPage"
            stripedRows
            showGridlines
            selectionMode="single"
            @row-click="onRowClick"
            class="clickable-table"
        >
            <template #empty>
                <div class="empty-state">No organizations found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column v-if="minWidth(1000)" field="hash" header="ID">
                <template #body="{ data }">
                    <span class="mono-cell font-mono" :title="data.hash">{{ shortenHash(data.hash) }}</span>
                </template>
            </Column>
            <Column field="name" header="Name" />
            <Column field="country" header="Country">
                <template #body="{ data }">
                    <span class="mono-cell">{{ data.country }}</span>
                </template>
            </Column>
            <Column field="city" header="City" />
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { minWidth } from '@/utils/minWidth'
import { shortenHash } from '@/utils/shortenHash'
import { getCountry } from '@/utils/countryCodes'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable';
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import * as api from "@/indexer-sdk/indexer-api";
import { useNavigation } from '@/router/navigation'
import { usePagination } from '@/utils/pagination'

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const organizations = ref<Organization[]>([])

export interface Organization {
    hash: string
    name: string
    country: string
    city: string
}

const onRowClick = (event: DataTableRowClickEvent) => {
    navigation.organization(event.data.hash)
}

onMounted(async () => {
    try {
        const fetchedOrgs = await api.appControllerGetOrganizations({ offset: pagination.first });
        pagination.totalRecords = fetchedOrgs.data.totalRecords;
        organizations.value = []
        for (const org of fetchedOrgs.data.items) {
            organizations.value.push({
                hash: org.virtualBlockchainId,
                name: org.name,
                country: getCountry(org.countryCode),
                city: org.city,
            })
        }
    } catch (error) {
        console.error('Error fetching organizations:', error)
    } finally {
        loading.value = false
    }
})
</script>
