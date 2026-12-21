<template>
    <section class="feed-card" aria-labelledby="latest-blocks-title">
        <header class="feed-head">
            <h2 id="latest-blocks-title">Latest blocks</h2>
            <RouterLink :to="routes.stats()" class="head-link">
                View statistics <i class="pi pi-arrow-right" aria-hidden="true"></i>
            </RouterLink>
        </header>

        <ol v-if="loading" class="chain" aria-busy="true">
            <li v-for="i in 7" :key="i" class="blk">
                <Skeleton width="44px" height="44px" borderRadius="11px" />
                <div class="col-height"><Skeleton width="80px" height="1rem" /><Skeleton width="50px" height="0.75rem" class="mt-1" /></div>
                <div class="col-who"><Skeleton width="80%" height="0.9rem" /></div>
                <div class="col-fees"><Skeleton width="70px" height="1rem" /></div>
            </li>
        </ol>

        <p v-else-if="blocks.length === 0" class="empty">No blocks found.</p>

        <TransitionGroup v-else name="blk" tag="ol" class="chain" aria-live="polite">
            <li
                v-for="block in blocks"
                :key="block.height"
                class="blk"
                :class="{ 'no-mb': block.microblocks === 0 }"
                @click="onRowClick($event, block)"
            >
                <div class="cube" :title="microblocksLabel(block.microblocks)">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" />
                        <path d="m3 8 9 5 9-5" />
                        <path d="M12 13v8" />
                    </svg>
                    <span v-if="block.microblocks > 0" class="count num">{{ block.microblocks }}</span>
                </div>

                <div class="col-height">
                    <RouterLink :to="routes.blockByHeight(block.height)" class="height num">
                        {{ formatInteger(block.height) }}
                    </RouterLink>
                    <span class="time" :title="formatDate(block.time)">{{ getTimeAgo(block.time, now) }}</span>
                </div>

                <div class="col-who">
                    <div class="who">
                        Proposed by
                        <RouterLink v-if="block.nodeId" :to="routes.node(block.nodeId)">{{ block.nodeMoniker }}</RouterLink>
                        <span v-else>{{ block.nodeMoniker }}</span>
                        <template v-if="block.nodeOwnerId">
                            ·
                            <RouterLink :to="routes.organization(block.nodeOwnerId)">{{ block.nodeOwnerName }}</RouterLink>
                        </template>
                    </div>
                    <div class="txs" :class="{ some: block.microblocks > 0 }">{{ microblocksLabel(block.microblocks) }}</div>
                </div>

                <div class="col-fees">
                    <template v-if="block.fees > 0">
                        <div class="fees num"><AmountDisplay :atomics="block.fees" /></div>
                    </template>
                    <span v-else class="no-fees">-</span>
                </div>
            </li>
        </TransitionGroup>
    </section>
</template>

<script setup lang="ts">
import Skeleton from 'primevue/skeleton'
import AmountDisplay from '@/components/utils/AmountDisplay.vue'
import { formatDate, getTimeAgo } from '@/utils/formatTime'
import { routes, useNavigation, isPlainRowClick } from '@/router/navigation'

export interface FeedBlock {
    height: number
    time: Date
    microblocks: number
    fees: number
    nodeId: string
    nodeMoniker: string
    nodeOwnerId: string
    nodeOwnerName: string
}

defineProps<{ blocks: FeedBlock[], loading: boolean, now: Date }>()

const navigation = useNavigation()
const integerFormat = new Intl.NumberFormat('en-US')

function formatInteger(n: number) {
    return integerFormat.format(n)
}

function microblocksLabel(n: number) {
    if (n === 0) return 'No microblock'
    return `${n} microblock${n > 1 ? 's' : ''}`
}

function onRowClick(event: MouseEvent, block: FeedBlock) {
    if (isPlainRowClick(event)) {
        navigation.blockByHeight(block.height)
    }
}
</script>

<style scoped>
.feed-card {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-card);
    min-width: 0;
}

.feed-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    border-bottom: 1px solid var(--line);
}

.feed-head h2 {
    font-size: 15px;
    margin: 0;
}

.head-link {
    font-size: 13px;
    font-weight: 500;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
}

.head-link .pi {
    font-size: 0.7rem;
}

.chain {
    margin: 0;
    padding: 8px 20px 4px;
    position: relative;
}

.blk {
    position: relative;
    display: grid;
    grid-template-columns: 44px 130px minmax(0, 1fr) auto;
    align-items: center;
    gap: 16px;
    padding: 10px 0 14px;
    cursor: pointer;
}

/* dashed chain link between blocks (inspired by the faucet) */
.blk::before {
    content: '';
    position: absolute;
    left: 21px;
    top: 54px;
    bottom: -10px;
    width: 2px;
    background: repeating-linear-gradient(180deg, var(--accent-line) 0 4px, transparent 4px 8px);
}

.blk.no-mb::before {
    background: repeating-linear-gradient(180deg, var(--line-strong) 0 4px, transparent 4px 8px);
}

.blk:last-child::before {
    display: none;
}

.cube {
    position: relative;
    width: 44px;
    height: 44px;
    border-radius: 11px;
    display: grid;
    place-items: center;
    border: 1px solid var(--accent-line);
    background: linear-gradient(145deg, var(--accent-soft), transparent);
    color: var(--accent);
    transition: border-color 0.3s ease, background-color 0.3s ease, color 0.3s ease;
}

.cube svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.cube .count {
    position: absolute;
    top: -7px;
    right: -7px;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--brand-green);
    color: #fff;
    font: 700 10px/14px var(--font-sans);
    text-align: center;
    border: 2px solid var(--surface);
}

.blk.no-mb .cube {
    border: 1px dashed var(--line-strong);
    background: var(--surface-muted);
    color: var(--fg-3);
}

.col-height {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.height {
    font-weight: 600;
    font-size: 15px;
    color: var(--fg);
}

.height:hover {
    color: var(--accent);
}

.time {
    font-size: 12px;
    color: var(--fg-3);
    white-space: nowrap;
}

.col-who {
    min-width: 0;
}

.who {
    font-size: 13px;
    color: var(--fg-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.who a {
    color: var(--fg);
    font-weight: 500;
}

.who a:hover {
    color: var(--accent);
}

.txs {
    font-size: 12px;
    color: var(--fg-3);
    margin-top: 2px;
}

.txs.some {
    color: var(--accent);
    font-weight: 600;
}

.col-fees {
    text-align: right;
    white-space: nowrap;
}

.fees {
    font-weight: 600;
}

.no-fees {
    color: var(--fg-3);
}

/* a new block slides in at the top; the oldest one leaves without animation */
.blk-enter-active {
    animation: blk-in 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.blk-leave-active {
    display: none;
}

@keyframes blk-in {
    from { opacity: 0; transform: translateY(-8px); }
    to { opacity: 1; transform: none; }
}

@media (max-width: 767px) {
    .feed-head {
        padding: 14px 16px;
    }

    .chain {
        padding: 6px 16px 2px;
    }

    .blk {
        grid-template-columns: 40px minmax(0, 1fr) auto;
        grid-template-rows: auto auto;
        gap: 2px 12px;
        padding: 10px 0 12px;
    }

    .cube {
        grid-row: 1 / 3;
        width: 40px;
        height: 40px;
    }

    .blk::before {
        left: 19px;
        top: 52px;
    }

    .col-height {
        flex-direction: row;
        align-items: baseline;
        gap: 8px;
    }

    .col-who {
        grid-column: 2 / 4;
        grid-row: 2;
    }

    .col-fees {
        grid-column: 3;
        grid-row: 1;
    }

    .who {
        font-size: 12px;
    }

    .txs {
        display: none;
    }
}
</style>
