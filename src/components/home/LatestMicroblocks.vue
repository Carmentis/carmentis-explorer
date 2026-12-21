<template>
    <section class="mb-card" aria-labelledby="latest-microblocks-title">
        <header class="mb-head">
            <h2 id="latest-microblocks-title">Latest microblocks</h2>
            <RouterLink :to="routes.virtualBlockchains()" class="head-link">
                All virtual blockchains <i class="pi pi-arrow-right" aria-hidden="true"></i>
            </RouterLink>
        </header>

        <ul v-if="loading" class="mbs" aria-busy="true">
            <li v-for="i in 7" :key="i" class="mb">
                <Skeleton width="60%" height="1rem" />
                <Skeleton width="80%" height="0.75rem" class="mt-2" />
            </li>
        </ul>

        <p v-else-if="microblocks.length === 0" class="empty">No microblock yet.</p>

        <TransitionGroup v-else name="mb" tag="ul" class="mbs">
            <li v-for="mb in microblocks" :key="mb.hash" class="mb" @click="onRowClick($event, mb)">
                <div class="line1">
                    <span class="type-badge" :class="vbTypeInfo(mb.type).badge">{{ vbTypeInfo(mb.type).label }}</span>
                    <RouterLink :to="routes.microblock(mb.hash)" class="hash mono" :title="mb.hash">
                        {{ shortenHash(mb.hash, 6, 4) }}
                    </RouterLink>
                </div>
                <div class="gas num">{{ formatInteger(mb.gas) }} <small>gas</small></div>
                <div class="line2">
                    #{{ mb.height }} in
                    <RouterLink :to="routes.virtualBlockchain(mb.virtualBlockchainId)" class="mono" :title="mb.virtualBlockchainId">
                        {{ shortenHash(mb.virtualBlockchainId, 4, 4) }}
                    </RouterLink>
                    · block
                    <RouterLink :to="routes.blockByHeight(mb.blockHeight)" class="num">{{ formatInteger(mb.blockHeight) }}</RouterLink>
                </div>
                <div class="time" :title="mb.time ? formatDate(mb.time) : ''">{{ mb.time ? getTimeAgo(mb.time, now) : '' }}</div>
            </li>
        </TransitionGroup>
    </section>
</template>

<script setup lang="ts">
import Skeleton from 'primevue/skeleton'
import { shortenHash } from '@/utils/shortenHash'
import { vbTypeInfo } from '@/utils/vbTypes'
import { formatDate, getTimeAgo } from '@/utils/formatTime'
import { routes, useNavigation, isPlainRowClick } from '@/router/navigation'

export interface FeedMicroblock {
    hash: string
    type: number
    height: number
    virtualBlockchainId: string
    blockHeight: number
    gas: number
    /** time of the block, when known */
    time: Date | null
}

defineProps<{ microblocks: FeedMicroblock[], loading: boolean, now: Date }>()

const navigation = useNavigation()
const integerFormat = new Intl.NumberFormat('en-US')

function formatInteger(n: number) {
    return integerFormat.format(n)
}

function onRowClick(event: MouseEvent, mb: FeedMicroblock) {
    if (isPlainRowClick(event)) {
        navigation.microblock(mb.hash)
    }
}
</script>

<style scoped>
.mb-card {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-card);
    box-shadow: var(--shadow-card);
    min-width: 0;
    overflow: hidden;
}

.mb-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    border-bottom: 1px solid var(--line);
}

.mb-head h2 {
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

.mbs {
    margin: 0;
    padding: 0;
}

.mb {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    padding: 12px 20px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background-color 0.15s ease;
}

.mb:hover {
    background: var(--surface-muted);
}

.mb:last-child {
    border-bottom: 0;
}

.line1 {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
}

.hash {
    font-size: 13px;
    font-weight: 500;
    word-break: normal;
}

.line2 {
    font-size: 12px;
    color: var(--fg-3);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.line2 a {
    color: var(--fg-2);
}

.line2 .mono {
    font-size: 11.5px;
}

.gas {
    text-align: right;
    font-weight: 600;
    font-size: 13px;
    white-space: nowrap;
}

.gas small {
    font-weight: 500;
    color: var(--fg-3);
}

.time {
    text-align: right;
    font-size: 12px;
    color: var(--fg-3);
    white-space: nowrap;
}

.mb-enter-active {
    animation: mb-in 0.4s ease;
}

.mb-leave-active {
    display: none;
}

@keyframes mb-in {
    from { opacity: 0; background: var(--accent-soft); }
    to { opacity: 1; }
}

@media (max-width: 767px) {
    .mb-head {
        padding: 14px 16px;
    }

    .mb {
        padding: 12px 16px;
    }
}
</style>
