<template>
    <div class="page home">
        <header class="page-header">
            <div>
                <h1>Network overview</h1>
                <p class="page-subtitle">Real-time activity on the Carmentis blockchain</p>
            </div>
            <span class="live" :class="{ lost: !connected }" role="status">
                <span class="dot" aria-hidden="true"></span>
                <template v-if="connected">Live<template v-if="lastSync"> · synced {{ getTimeAgo(lastSync, now) }}</template></template>
                <template v-else>Connection lost, retrying…</template>
            </span>
        </header>

        <div class="kpis">
            <KpiTile label="Latest block" :loading="loading">
                <RouterLink v-if="head" :to="routes.blockByHeight(head.height)" class="kpi-link">{{ formatInteger(head.height) }}</RouterLink>
                <template #hint>{{ head ? getTimeAgo(head.time, now) : '' }}</template>
            </KpiTile>

            <KpiTile label="Avg block time" :loading="avgBlockTime === null">
                {{ avgBlockTime?.toFixed(1) }} <small>s</small>
                <template #hint>last {{ STATS_WINDOW }} blocks</template>
            </KpiTile>

            <KpiTile label="Microblocks" :loading="gas === null">
                {{ formatInteger(gas?.microblocks ?? 0) }}
                <template #hint>last {{ STATS_WINDOW }} blocks</template>
                <template #extra>
                    <div class="spark" :title="`Microblocks in the last ${spark.length} blocks`" aria-hidden="true">
                        <i
                            v-for="(count, i) in spark"
                            :key="i"
                            :class="{ zero: count === 0 }"
                            :style="{ height: sparkHeight(count) }"
                        ></i>
                    </div>
                </template>
            </KpiTile>

            <KpiTile label="Avg gas price" :loading="gas === null">
                <template v-if="gas?.consistent"><AmountDisplay :atomics="gas.average" /></template>
                <template v-else>-</template>
                <template #hint>
                    <template v-if="gas?.consistent">
                        min <AmountDisplay :atomics="gas.min" unit="" /> · max <AmountDisplay :atomics="gas.max" unit="" />
                    </template>
                    <template v-else>no microblock in the last {{ STATS_WINDOW }} blocks</template>
                </template>
            </KpiTile>

            <KpiTile label="Active validators" :loading="validators === null">
                <RouterLink :to="routes.validators()" class="kpi-link">{{ validators?.active }}</RouterLink>
                <small> / {{ validators?.total }}</small>
                <template #hint>voting power {{ validators?.votingPowerShare }}</template>
            </KpiTile>
        </div>

        <div class="feeds">
            <BlockFeed :blocks="blocks" :loading="loading" :now="now" />
            <LatestMicroblocks :microblocks="microblocks" :loading="microblocksLoading" :now="now" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useNow } from '@vueuse/core'
import * as api from '@/indexer-sdk/indexer-api'
import { getTimeAgo } from '@/utils/formatTime'
import { routes } from '@/router/navigation'
import AmountDisplay from '@/components/utils/AmountDisplay.vue'
import KpiTile from '@/components/home/KpiTile.vue'
import BlockFeed, { type FeedBlock } from '@/components/home/BlockFeed.vue'
import { blockCommitTime } from '@/utils/blockTime'
import LatestMicroblocks, { type FeedMicroblock } from '@/components/home/LatestMicroblocks.vue'

const POLL_MS = 1000
const FEED_BLOCKS = 10
const SPARK_BLOCKS = 24
const STATS_WINDOW = 100
const FEED_MICROBLOCKS = 8
const VALIDATORS_POLL_MS = 30_000
const MAX_CACHED_BLOCK_TIMES = 500

interface NodeInfo {
    nodeId: string
    nodeMoniker: string
    nodeOwnerId: string
    nodeOwnerName: string
}

const now = useNow({ interval: 1000 })
const loading = ref(true)
const connected = ref(true)
const lastSync = ref<Date | null>(null)
const blocks = ref<FeedBlock[]>([])
const spark = ref<number[]>([])
const microblocks = ref<FeedMicroblock[]>([])
const microblocksLoading = ref(true)
const avgBlockTime = ref<number | null>(null)
const gas = ref<{ consistent: boolean, min: number, max: number, average: number, microblocks: number } | null>(null)
const validators = ref<{ active: number, total: number, votingPowerShare: string } | null>(null)

const head = computed(() => blocks.value[0] ?? null)

const integerFormat = new Intl.NumberFormat('en-US')
const formatInteger = (n: number) => integerFormat.format(n)

const sparkMax = computed(() => Math.max(1, ...spark.value))
function sparkHeight(count: number) {
    return count === 0 ? '12%' : `${Math.max(20, Math.round((count / sparkMax.value) * 100))}%`
}

let mounted = false
let pollTimer: ReturnType<typeof setTimeout> | null = null
let validatorsTimer: ReturnType<typeof setInterval> | null = null
let headHeight = 0
let feedSignature = ''
const nodeCache = new Map<string, NodeInfo>()
const blockTimes = new Map<number, Date>()

function rememberBlockTime(height: number, time: Date) {
    blockTimes.set(height, time)
    if (blockTimes.size > MAX_CACHED_BLOCK_TIMES) {
        // Map keeps insertion order: drop the oldest entry
        blockTimes.delete(blockTimes.keys().next().value!)
    }
}

async function getNodeInfo(address: string): Promise<NodeInfo> {
    const cached = nodeCache.get(address)
    if (cached) return cached

    let info: NodeInfo
    try {
        const nodes = await api.appControllerGetValidatorNodes({ address })
        const node = nodes.data.items[0]
        if (!node) throw new Error('node not found')
        const organizations = await api.appControllerGetOrganizations({ vb_id: node.organizationId })
        const owner = organizations.data.items[0]
        info = {
            nodeId: node.virtualBlockchainId,
            nodeMoniker: node.moniker,
            nodeOwnerId: owner?.virtualBlockchainId ?? '',
            nodeOwnerName: owner?.name ?? '',
        }
    } catch {
        info = { nodeId: '', nodeMoniker: '(unknown)', nodeOwnerId: '', nodeOwnerName: '' }
    }
    nodeCache.set(address, info)
    return info
}

/**
 * Reads the latest blocks. They are all read again at each poll, not only the new ones: the indexer
 * may save a block before its microblocks and fees, so a block first seen empty is updated later.
 */
async function pollBlocks() {
    const response = await api.appControllerGetBlocks({ sort: 'height', order: 'DESC', limit: SPARK_BLOCKS })
    const items = response.data.items
    if (items.length === 0) {
        blocks.value = []
        return
    }

    for (const block of items) {
        rememberBlockTime(block.height, blockCommitTime(block))
    }

    const feedItems = items.slice(0, FEED_BLOCKS)
    blocks.value = await Promise.all(feedItems.map(async (block) => ({
        height: block.height,
        // commit time, not the header time which is the commit time of the previous block
        time: blockCommitTime(block),
        microblocks: block.microblocks,
        fees: block.feesInAtomics,
        ...(await getNodeInfo(block.proposerAddress)),
    })))
    spark.value = items.map((block) => block.microblocks).reverse()

    const latest = items[0]
    if (latest.height !== headHeight) {
        headHeight = latest.height
        refreshStats(latest.height, latest.milliseconds)
    }

    const signature = feedItems.map((block) => `${block.height}:${block.microblocks}`).join(',')
    if (signature !== feedSignature) {
        feedSignature = signature
        refreshMicroblocks()
    }
}

async function refreshStats(height: number, milliseconds: number) {
    const fromHeight = Math.max(1, height - STATS_WINDOW)
    try {
        const [gasPrice, reference] = await Promise.all([
            api.appControllerGetGasPrice({ height_gte: fromHeight }),
            api.appControllerGetBlocks({ height: fromHeight }),
        ])
        gas.value = {
            consistent: gasPrice.data.average !== null,
            min: Math.round(gasPrice.data.min),
            max: Math.round(gasPrice.data.max),
            average: Math.round(gasPrice.data.average),
            microblocks: gasPrice.data.microblocks,
        }
        const referenceBlock = reference.data.items[0]
        if (referenceBlock && height > referenceBlock.height) {
            avgBlockTime.value = (milliseconds - referenceBlock.milliseconds) / (height - referenceBlock.height) / 1000
        }
    } catch (error) {
        console.error('Unable to fetch statistics:', error)
    }
}

async function refreshMicroblocks() {
    try {
        const response = await api.appControllerGetMicroblocks({ sort: 'blockHeight', order: 'DESC', limit: FEED_MICROBLOCKS })
        const items = response.data.items

        // times of blocks older than the feed
        const missing = [...new Set(items.map((mb) => mb.blockHeight))].filter((h) => !blockTimes.has(h))
        await Promise.all(missing.map(async (height) => {
            const block = await api.appControllerGetBlocks({ height })
            const found = block.data.items[0]
            if (found) rememberBlockTime(height, blockCommitTime(found))
        }))

        microblocks.value = items.map((mb) => ({
            hash: mb.hash,
            type: mb.type,
            height: mb.height,
            virtualBlockchainId: mb.virtualBlockchainId,
            blockHeight: mb.blockHeight,
            gas: mb.gas,
            time: blockTimes.get(mb.blockHeight) ?? null,
        }))
    } catch (error) {
        console.error('Unable to fetch microblocks:', error)
    } finally {
        microblocksLoading.value = false
    }
}

async function refreshValidators() {
    if (document.hidden) return
    try {
        const response = await api.appControllerGetValidatorNodes({ is_validator: true, limit: 100 })
        const nodes = response.data.items
        const active = nodes.filter((node) => node.status === 'OK')
        const totalPower = nodes.reduce((sum, node) => sum + node.currentVotingPower, 0)
        const activePower = active.reduce((sum, node) => sum + node.currentVotingPower, 0)
        validators.value = {
            active: active.length,
            total: response.data.totalRecords ?? nodes.length,
            votingPowerShare: totalPower > 0 ? `${((activePower / totalPower) * 100).toFixed(1)}%` : '-',
        }
    } catch (error) {
        console.error('Unable to fetch validators:', error)
    }
}

async function poll() {
    // no request while the tab is in the background
    if (!document.hidden) {
        try {
            await pollBlocks()
            connected.value = true
            lastSync.value = new Date()
        } catch (error) {
            console.error('Error fetching blocks:', error)
            connected.value = false
        } finally {
            loading.value = false
        }
    }
    if (mounted) {
        pollTimer = setTimeout(poll, POLL_MS)
    }
}

function onVisibilityChange() {
    if (!document.hidden && validators.value !== null) {
        refreshValidators()
    }
}

onMounted(() => {
    mounted = true
    poll()
    refreshValidators()
    validatorsTimer = setInterval(refreshValidators, VALIDATORS_POLL_MS)
    document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
    mounted = false
    if (pollTimer !== null) clearTimeout(pollTimer)
    if (validatorsTimer !== null) clearInterval(validatorsTimer)
    document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<style scoped>
.live {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--fg-2);
    padding: 6px 12px;
    border-radius: 999px;
    background: var(--surface);
    border: 1px solid var(--line);
    white-space: nowrap;
}

.dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--brand-green);
    box-shadow: 0 0 0 3px var(--accent-soft);
}

.live.lost {
    color: var(--danger);
}

.live.lost .dot {
    background: var(--danger);
    box-shadow: 0 0 0 3px var(--danger-soft);
}

.kpis {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 20px;
}

.kpi-link {
    color: inherit;
}

.kpi-link:hover {
    color: var(--accent);
}

.spark {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 22px;
    margin-top: 8px;
}

.spark i {
    flex: 1;
    border-radius: 2px;
    background: var(--accent-line);
    transition: height 0.3s ease;
}

.spark i.zero {
    background: var(--line);
}

.feeds {
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: 20px;
    align-items: start;
}

@media (max-width: 1100px) {
    .kpis {
        grid-template-columns: repeat(6, minmax(0, 1fr));
    }

    .kpis > :deep(*) {
        grid-column: span 2;
    }

    .kpis > :deep(*:nth-child(-n+2)) {
        grid-column: span 3;
    }

    .feeds {
        grid-template-columns: minmax(0, 1fr);
    }
}

@media (max-width: 767px) {
    .page-header {
        flex-direction: column;
        gap: 10px;
        margin-bottom: 14px;
    }

    .kpis {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-bottom: 16px;
    }

    .kpis > :deep(*),
    .kpis > :deep(*:nth-child(-n+2)) {
        grid-column: auto;
    }

    .kpis > :deep(*:first-child) {
        grid-column: 1 / -1;
    }

    .feeds {
        gap: 16px;
    }
}
</style>
