<template>
    <div class="page">
        <PageHeader title="Validators activity" subtitle="Real-time status of the validator nodes, refreshed every second">
            <template #actions>
                <nav class="link-group" aria-label="Node views">
                    <RouterLink :to="routes.nodes()" class="link-button">
                        <i class="pi pi-server" aria-hidden="true"></i>All nodes
                    </RouterLink>
                    <span class="link-button active-view" aria-current="page">Validators activity</span>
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
            <Column field="moniker" header="Moniker">
                <template #body="{ data }">
                    <RouterLink :to="routes.node(data.hash)" class="entity-link" :title="data.moniker">{{ data.moniker }}</RouterLink>
                </template>
            </Column>
            <Column v-if="minWidth(1000)" field="url" header="RPC URL">
                <template #body="{ data }">
                    <span class="mono-cell">{{ data.url }}</span>
                </template>
            </Column>
            <Column field="status" header="Status" headerClass="center-header" :bodyStyle="{ textAlign: 'center' }">
                <template #body="{ data }">
                    <span :class="['node-status', data.statusClass]"><i :class="data.statusIcon" aria-hidden="true"></i> {{ data.statusLabel }}</span>
                </template>
            </Column>
            <Column field="height" header="Height" headerClass="center-header" :bodyStyle="{ textAlign: 'center' }">
                <template #body="{ data }">
                    <span class="num">{{ data.height }}</span>
                </template>
            </Column>
            <Column field="latency" header="Latency" headerClass="center-header" :bodyStyle="{ textAlign: 'center' }">
                <template #body="{ data }">
                    <span class="num">{{ data.latency }} ms</span>
                </template>
            </Column>
            <Column field="txInMempool" header="TX in mempool" headerClass="center-header" :bodyStyle="{ textAlign: 'center' }">
                <template #body="{ data }">
                    <span class="num">{{ data.txInMempool }}</span>
                </template>
            </Column>
            <Column v-if="minWidth(1000)" field="votingPower" header="Voting power" headerClass="align-right" bodyClass="align-right">
                <template #body="{ data }">
                    <span class="mono-cell">
                        <NumberDisplay :value="data.votingPower" />
                    </span>
                </template>
            </Column>
        </DataTable>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import DataTable from 'primevue/datatable'
import type { DataTableRowClickEvent } from 'primevue/datatable'
import { minWidth } from '@/utils/minWidth'
import NumberDisplay from '@/components/utils/NumberDisplay.vue'
import Column from 'primevue/column'
import ProgressSpinner from 'primevue/progressspinner'
import * as api from "@/indexer-sdk/indexer-api"
import { useNavigation, routes, isPlainRowClick } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { NODE_STATUS as NodeStatus } from '@/utils/nodeStatus'
import { usePagination } from '@/utils/pagination'

const navigation = useNavigation();
const pagination = usePagination();

const loading = ref(true)
const nodes = ref<Node[]>([])
const isMounted = ref(false);
let schedulerTimer: number | null = null

export interface Node {
    hash: string
    moniker: string
    url: string
    statusIcon: string
    statusLabel: string
    statusClass: string
    votingPower: number
    latency: number
    height: number
    txInMempool: number
}

function onRowClick(event: DataTableRowClickEvent) {
    if (isPlainRowClick(event.originalEvent)) {
        navigation.node(event.data.hash)
    }
}

function scheduleNextSynchronization() {
    schedulerTimer = setTimeout(
        () =>
            synchronize()
                .then(() => {})
                .catch((err) => {}),
        1000,
    )
}

async function synchronize() {
    try {
        for (const index in nodes.value) {
            const status = await api.appControllerGetNodeStatus({
                node_id: nodes.value[index].hash,
            });
            nodes.value[index] = {
                ...nodes.value[index],
                statusIcon: NodeStatus[status.data.status].icon,
                statusLabel: NodeStatus[status.data.status].label,
                statusClass: NodeStatus[status.data.status].className,
                latency: status.data.latency,
                height: status.data.height,
                txInMempool: status.data.txInMempool,
            }
        }
    } finally {
        if (isMounted.value) {
            scheduleNextSynchronization()
        }
    }
}

onMounted(async () => {
    isMounted.value = true;
    try {
        const fetchedNodes = await api.appControllerGetValidatorNodes({
            is_validator: true,
            offset: pagination.first,
            sort: 'votingPower',
            order: 'DESC',
        });
        pagination.totalRecords = fetchedNodes.data.totalRecords;
        nodes.value = []
        for (const node of fetchedNodes.data.items) {
            const status = await api.appControllerGetNodeStatus({
                node_id: node.virtualBlockchainId,
            });

            const nodeObject = {
                hash: node.virtualBlockchainId,
                moniker: status.data.moniker,
                url: node.rpcEndpoint,
                statusIcon: NodeStatus[status.data.status].icon,
                statusLabel: NodeStatus[status.data.status].label,
                statusClass: NodeStatus[status.data.status].className,
                votingPower: node.currentVotingPower,
                latency: status.data.latency,
                height: status.data.height,
                txInMempool: status.data.txInMempool,
            };

            nodes.value.push(nodeObject);
        }
    } catch (error) {
        console.error('Error fetching nodes:', error)
    } finally {
        loading.value = false
        scheduleNextSynchronization()
    }
})

onUnmounted(() => {
    isMounted.value = false;
    if (schedulerTimer !== null) {
        clearTimeout(schedulerTimer)
    }
})
</script>
