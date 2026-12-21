<template>
    <div class="page">
        <PageHeader
            :title="operation ? operation.type : 'Operation'"
            :crumbs="[
                { label: 'Account history', to: '/account-history' },
                { label: shortenHash(accountId, 6, 4), to: routes.accountHistory(accountId), mono: true },
                { label: 'Operation' },
            ]"
        >
            <template v-if="operation" #badge>
                <span class="type-badge" :class="operation.incoming ? 't-account' : 't-node'">{{ operation.incoming ? 'Incoming' : 'Outgoing' }}</span>
            </template>
        </PageHeader>
        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading operation details...</p>
        </div>

        <div v-if="operation && !loading" class="details-card">
            <div class="cards-grid">
                <div class="detail-section">
                    <h3>Account</h3>
                    <p class="mono"><RouterLink :to="routes.account(operation.accountId)" class="entity-link">{{ operation.accountId }}</RouterLink></p>
                </div>
                <div class="detail-section">
                    <h3>Linked account</h3>
                    <p class="mono">
                        <RouterLink v-if="operation.linkedAccountId" :to="routes.account(operation.linkedAccountId)" class="entity-link">{{ operation.linkedAccountId }}</RouterLink>
                        <span v-else>-</span>
                    </p>
                </div>
                <div class="detail-section">
                    <h3>Time</h3>
                    <p class="num">{{ formatDate(operation.timestamp) }}</p>
                </div>
                <div class="detail-section">
                    <h3>Amount</h3>
                    <PriceDisplay :amount="operation.amount" />
                </div>
                <div class="detail-section">
                    <h3>Public reference</h3>
                    <p>{{ operation.publicReference || '-' }}</p>
                </div>
            </div>
        </div>

        <p v-else-if="!loading" class="empty">Operation not found.</p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import * as api from "@/indexer-sdk/indexer-api";
import { formatDate } from '@/utils/formatTime'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"
import PageHeader from '@/components/utils/PageHeader.vue'
import { routes } from '@/router/navigation'
import { shortenHash } from '@/utils/shortenHash'
import { CMTSToken, BK_NAMES, BK_PLUS } from '@cmts-dev/carmentis-sdk-core'

const route = useRoute()
const accountId = route.params.accountId as string
const height = parseInt(route.params.height as string, 10)
const loading = ref(true)
const operation = ref<{
    accountId: string
    linkedAccountId: string
    timestamp: Date
    incoming: boolean
    type: string
    amount: number
    publicReference: string
} | null>(null)

onMounted(async () => {
    try {
        const entries = await api.appControllerGetAccountHistory({
            account_id: accountId,
            height,
        });
        const entry = entries.data.items[0];

        operation.value = {
            accountId,
            linkedAccountId: entry.linkedAccountId,
            timestamp: new Date(entry.timestamp * 1000),
            incoming: !!(entry.type & BK_PLUS),
            type: BK_NAMES[entry.type],
            amount: CMTSToken.createAtomic(entry.amount).getAmountAsCMTS(),
            publicReference: entry.publicReference,
        }
    } catch (error) {
        console.error('Error fetching history:', error)
    } finally {
        loading.value = false
    }
})
</script>
