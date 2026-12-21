<script setup lang="ts">
import { ref, onMounted } from 'vue'
import StackedBarChart from '@/components/charts/StackedBarChart.vue'
import { type StackedBarChartData } from '@/components/charts/ChartData'
import { useRoute } from 'vue-router'
import { formatHour } from '@/utils/formatTime'
import { CMTSToken, Utils } from '@cmts-dev/carmentis-sdk-core'
import { getBalanceAvailability } from '@/utils/accountBalanceAvailability.ts'
import * as api from "@/indexer-sdk/indexer-api";
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { shortenHash } from '@/utils/shortenHash'
import { CHART_COLORS } from '@/components/charts/ChartData'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"
import AbbreviatedValue from '@/components/utils/AbbreviatedValue.vue'

const route = useRoute()
const loading = ref(true)

// node information
type NodeInfo = {
    hash: string
    status: string
    moniker: string
    rpc: string
    nodeOwnerName: string
    nodeOwnerOrgId: string
    publicKeyType: string
    publicKey: string
    address: string
}

type StakeInfo = {
    staked: number
    unstaked:
        | {
              unstakingAt: string | undefined
              unstaked: number
          }
        | undefined
}

const nodeHash = route.params.nodeId as string
const nodeObject = ref<NodeInfo | null>(null)
const stakeObject = ref<StakeInfo | null>(null)
const stats = ref<{ blocksChart: StackedBarChartData } | null>(null)

onMounted(async () => {
    try {
        const nodes = await api.appControllerGetValidatorNodes({ vb_id: nodeHash });
        const node = nodes.data.items[0];
        const orgs = await api.appControllerGetOrganizations({ vb_id: node.organizationId });
        const owner = orgs.data.items[0];
        const accounts = await api.appControllerGetAccounts({ id: owner.accountId });
        const account = accounts.data.items[0];
        const balanceAvailability = getBalanceAvailability(account);
        const nodeStakingLock = balanceAvailability.getNodeStakingLock(
            Utils.binaryFromHexa(nodeHash)
        )

        nodeObject.value = {
            hash: nodeHash,
            status: node.currentVotingPower > 0 ? 'Validator' : 'Replicator',
            moniker: node.moniker,
            rpc: node.rpcEndpoint,
            nodeOwnerName: owner.name,
            nodeOwnerOrgId: node.organizationId,
            publicKeyType: node.cometPublicKeyType,
            publicKey: node.cometPublicKey,
            address: node.address,
        }

        if (nodeStakingLock) {
            stakeObject.value = {
                staked: CMTSToken.createAtomic(nodeStakingLock.lockedAmountInAtomics).getAmountAsCMTS(),
                unstaked:
                    nodeStakingLock.parameters.plannedUnlockAmountInAtomics !== 0
                        ? {
                              unstakingAt: new Date(
                                  nodeStakingLock.parameters.plannedSlashingTimestamp * 1000,
                              ).toLocaleString('en-US'),
                              unstaked: CMTSToken.createAtomic(
                                  nodeStakingLock.parameters.plannedUnlockAmountInAtomics,
                              ).getAmountAsCMTS(),
                          }
                        : undefined,
            }
        }

        const now = new Date;
        const blocksChart = {
            labels: [],
            datasets: [
                { label: "signed", data: [], backgroundColor: CHART_COLORS.secondary },
                { label: "proposed", data: [], backgroundColor: CHART_COLORS.primary },
            ]
        };

        for (let n = 24; n--;) {
            const hour = Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate(),
                now.getUTCHours() - n,
            );
            const res = await api.appControllerGetValidatorStats({
                node_id: nodeHash,
                timestamp_gte: hour,
                timestamp_lte: hour,
            });
            blocksChart.labels.push(formatHour(new Date(hour)));
            blocksChart.datasets[0].data.push(res.data.stats?.[0]?.signedBlocks ?? 0);
            blocksChart.datasets[1].data.push(res.data.stats?.[0]?.proposedBlocks ?? 0);
        }
        stats.value = { blocksChart }
    } catch (error) {
        console.error('Error fetching node:', error)
    } finally {
        loading.value = false
    }
})
</script>

<template>
    <div class="page">
        <PageHeader
            :title="nodeObject?.moniker || 'Node'"
            :hash="nodeHash"
            :crumbs="[{ label: 'Nodes', to: routes.nodes() }, { label: shortenHash(nodeHash, 6, 4), mono: true }]"
        >
            <template v-if="nodeObject" #badge>
                <span class="type-badge" :class="{ 't-node': nodeObject.status === 'Validator' }">{{ nodeObject.status }}</span>
            </template>
            <template #actions>
                <RouterLink :to="routes.virtualBlockchain(nodeHash)" class="link-button">
                    <i class="pi pi-link" aria-hidden="true"></i>Virtual blockchain
                </RouterLink>
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading node details...</p>
        </div>

        <div v-if="nodeObject !== null && !loading">
            <div class="details-card mb-5">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h3>Moniker</h3>
                        {{ nodeObject.moniker }}
                    </div>

                    <div class="detail-section">
                        <h3>CometBFT Public Key Type</h3>
                        {{ nodeObject.publicKeyType }}
                    </div>

                    <div class="detail-section">
                        <h3>CometBFT Public Key</h3>
                        <p class="mono"><AbbreviatedValue :value="nodeObject.publicKey" /></p>
                    </div>

                    <div class="detail-section">
                        <h3>CometBFT Address</h3>
                        <p class="mono">{{ nodeObject.address }}</p>
                    </div>

                    <div class="detail-section">
                        <h3>RPC Endpoint</h3>
                        <p>
                            <a :href="nodeObject.rpc" target="_blank" rel="noopener noreferrer">
                                {{ nodeObject.rpc }}
                                <i class="pi pi-external-link ext-icon" aria-hidden="true"></i>
                            </a>
                        </p>
                    </div>

                    <div class="detail-section">
                        <h3>Owner</h3>
                        <RouterLink :to="routes.organization(nodeObject.nodeOwnerOrgId)" class="entity-link">{{ nodeObject.nodeOwnerName }}</RouterLink>
                    </div>

                    <div v-if="stakeObject !== null" class="flex flex-col gap-4">
                        <div class="detail-section">
                            <h3>Staked</h3>
                            <PriceDisplay :amount="stakeObject.staked" />
                        </div>

                        <div class="detail-section" v-if="stakeObject.unstaked">
                            <h3>Unstaking</h3>
                            <p>
                                {{ stakeObject.unstaked.unstakingAt }} - <PriceDisplay :amount="stakeObject.unstaked.unstaked" />
                            </p>
                        </div>
                    </div>
                    <div v-else>
                        <div class="detail-section">
                            <h3>Staked</h3>
                            <p>No stake</p>
                        </div>
                    </div>
                </div>
            </div>

            <section class="panel">
                <h2 class="panel-head">
                    Proposed and signed blocks per hour
                </h2>
                <div class="panel-body h-80">
                    <StackedBarChart :chart-data="stats.blocksChart" />
                </div>
            </section>
        </div>
        <p v-else-if="!loading" class="empty">Node not found.</p>
    </div>
</template>
