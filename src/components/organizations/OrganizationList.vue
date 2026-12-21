<template>
    <div class="page">
        <PageHeader title="Organizations" subtitle="Organizations registered on the network" />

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
            rowHover
            @row-click="onRowClick"
            class="clickable-table"
        >
            <template #empty>
                <div class="empty">No organizations found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column v-if="minWidth(1000)" field="hash" header="ID">
                <template #body="{ data }">
                    <span class="mono-cell" :title="data.hash">{{ shortenHash(data.hash) }}</span>
                </template>
            </Column>
            <Column field="name" header="Name">
                <template #body="{ data }">
                    <RouterLink :to="routes.organization(data.hash)" class="entity-link">{{ data.name }}</RouterLink>
                </template>
            </Column>
            <Column field="country" header="Country">
                <template #body="{ data }">
                    <span>{{ data.country }}</span>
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
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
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
    if (isPlainRowClick(event.originalEvent)) {
        navigation.organization(event.data.hash)
    }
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
