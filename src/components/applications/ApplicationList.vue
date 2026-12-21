<template>
    <div class="page">
        <PageHeader title="Applications" subtitle="Applications declared by the organizations" />

        <DataTable
            :value="applications"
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
                <div class="empty">No applications found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column field="name" header="Name">
                <template #body="{ data }">
                    <RouterLink :to="routes.application(data.hash)" class="entity-link">{{ data.name }}</RouterLink>
                </template>
            </Column>
            <Column field="organizationName" header="Organization">
                <template #body="{ data }">
                    <RouterLink :to="routes.organization(data.organizationId)" class="text-fg font-medium">{{ data.organizationName }}</RouterLink>
                </template>
            </Column>
            <Column v-if="minWidth(768)" field="hash" header="ID">
                <template #body="{ data }">
                    <span class="mono-cell" :title="data.hash">{{ shortenHash(data.hash) }}</span>
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { shortenHash } from '@/utils/shortenHash'
import { minWidth } from '@/utils/minWidth'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable'
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import * as api from '@/indexer-sdk/indexer-api'
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { usePagination } from '@/utils/pagination'

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const applications = ref<Application[]>([])

export interface Application {
    hash: string
    organizationName: string
    organizationId: string
    name: string
}

const onRowClick = (event: DataTableRowClickEvent) => {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.application(event.data.hash)
    }
}

onMounted(async () => {
    try {
        const fetchedApps = await api.appControllerGetApplications({ offset: pagination.first })
        pagination.totalRecords = fetchedApps.data.totalRecords;
        applications.value = []
        for (const app of fetchedApps.data.items) {
            const appObject = {
                hash: app.virtualBlockchainId,
                organizationName: shortenHash(app.organizationId),
                organizationId: app.organizationId,
                name: app.name,
            };
            const index = applications.value.push(appObject) - 1;

            api.appControllerGetOrganizations({
                vb_id: app.organizationId
            })
            .then((answer) => {
                const org = answer.data.items[0];
                applications.value[index] = {
                    ...applications.value[index],
                    organizationName: org.name,
                }
            });
        }
    } catch (error) {
        console.error('Error fetching applications:', error)
    } finally {
        loading.value = false
    }
})
</script>
