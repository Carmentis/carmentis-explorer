<template>
    <div class="page">
        <PageHeader title="Nodes" subtitle="Validator and replicator nodes of the network">
            <template #actions>
                <nav class="link-group" aria-label="Node views">
                    <span class="link-button active-view" aria-current="page">All nodes</span>
                    <RouterLink :to="routes.validators()" class="link-button">
                        <i class="pi pi-chart-bar" aria-hidden="true"></i>Validators activity
                    </RouterLink>
                </nav>
            </template>
        </PageHeader>

        <DataTable
            :value="nodes"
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
                <div class="empty">No nodes found.</div>
            </template>
            <template #loading>
                <ProgressSpinner />
            </template>
            <Column v-if="minWidth(1000)" field="hash" header="ID">
                <template #body="{ data }">
                    <span class="mono-cell font-mono" :title="data.hash">{{ shortenHash(data.hash) }}</span>
                </template>
            </Column>
            <Column field="moniker" header="Moniker">
                <template #body="{ data }">
                    <RouterLink :to="routes.node(data.hash)" class="entity-link" :title="data.moniker">{{ data.moniker }}</RouterLink>
                </template>
            </Column>
            <Column field="owner" header="Owner">
                <template #body="{ data }">
                    <RouterLink :to="routes.organization(data.ownerVbId)" class="text-fg font-medium">{{ data.ownerName }}</RouterLink>
                </template>
            </Column>
            <Column field="status" header="Status" headerClass="center-header" :bodyStyle="{ textAlign: 'center' }">
                <template #body="{ data }">
                    <span :class="['node-status', data.statusClass]"><i :class="data.statusIcon" aria-hidden="true"></i> {{ data.statusLabel }}</span>
                </template>
            </Column>
            <Column field="votingPower" header="Staking" headerClass="align-right" bodyClass="align-right">
                <template #body="{ data }">
                    <span v-if="data.isValidator" class="mono-cell">
                        <NumberDisplay :value="data.votingPower" />
                    </span>
                    <span v-else class="mono-cell">Replicator</span>
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { minWidth } from '@/utils/minWidth'
import { shortenHash } from '@/utils/shortenHash'
import NumberDisplay from '@/components/utils/NumberDisplay.vue'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable';
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import * as api from "@/indexer-sdk/indexer-api";
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { NODE_STATUS as NodeStatus } from '@/utils/nodeStatus'
import { usePagination } from '@/utils/pagination'

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const nodes = ref<Node[]>([])

const NODE_STATUS_LIFESPAN = 10000;

export interface Node {
    hash: string
    moniker: string
    ownerName: string
    ownerVbId: string
    statusIcon: string
    statusLabel: string
    statusClass: string
    votingPower: number
    isValidator: boolean
}

function onRowClick(event: DataTableRowClickEvent) {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.node(event.data.hash)
    }
}

onMounted(async () => {
    try {
        const fetchedNodes = await api.appControllerGetValidatorNodes({
            sort: 'votingPower',
            order: 'DESC',
            offset: pagination.first,
        });
        pagination.totalRecords = fetchedNodes.data.totalRecords;
        nodes.value = []
        for (const node of fetchedNodes.data.items) {
            const isValidator = node.currentVotingPower > 0;
            const hash = node.virtualBlockchainId;

            const nodeObject = {
                hash,
                moniker: node.moniker,
                ownerName: shortenHash(node.organizationId),
                ownerVbId: node.organizationId,
                statusIcon: NodeStatus[node.status].icon,
                statusLabel: NodeStatus[node.status].label,
                statusClass: NodeStatus[node.status].className,
                isValidator: isValidator,
                votingPower: node.currentVotingPower,
            };

            nodes.value.push(nodeObject);

            api.appControllerGetOrganizations({
                vb_id: node.organizationId
            })
            .then((answer) => {
                const owner = answer.data.items[0];
                const index = nodes.value.findIndex((o) => o.hash === hash);
                nodes.value[index] = {
                    ...nodes.value[index],
                    ownerName: owner.name,
                }
            });

            if (node.statusTimestamp + NODE_STATUS_LIFESPAN < Date.now()) {
                api.appControllerGetNodeStatus({ node_id: hash })
                .then((answer) => {
                    const index = nodes.value.findIndex((o) => o.hash === hash);
                    nodes.value[index] = {
                        ...nodes.value[index],
                        statusIcon: NodeStatus[answer.data.status].icon,
                        statusLabel: NodeStatus[answer.data.status].label,
                        statusClass: NodeStatus[answer.data.status].className,
                    }
                });
            }
        }
    } catch (error) {
        console.error('Error fetching nodes:', error)
    } finally {
        loading.value = false
    }
})
</script>
