<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { VB_NAME, VirtualBlockchainType } from '@cmts-dev/carmentis-sdk-core'
import * as api from "@/indexer-sdk/indexer-api";
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { shortenHash } from '@/utils/shortenHash'
import { vbTypeInfo } from '@/utils/vbTypes'

interface MicroblockData {
    hash: string
    height: number
}

interface VirtualBlockchainData {
    identifier: string
    height: number
    type: number
    creationTimestamp: number
    modificationTimestamp: number
    expirationTimestamp: number
    microblockData: MicroblockData[]
}

const route = useRoute()
const vbId = ref(route.params.vbId as string)
const vbData = ref<VirtualBlockchainData | null>(null)
const loading = ref(true)

// page of the entity that owns this virtual blockchain
const entityRoute = computed(() => {
    const id = vbId.value
    switch (vbData.value?.type) {
        case VirtualBlockchainType.ACCOUNT_VIRTUAL_BLOCKCHAIN:
            return { to: routes.account(id), label: 'Account', icon: 'pi pi-user' }
        case VirtualBlockchainType.ORGANIZATION_VIRTUAL_BLOCKCHAIN:
            return { to: routes.organization(id), label: 'Organization', icon: 'pi pi-building' }
        case VirtualBlockchainType.NODE_VIRTUAL_BLOCKCHAIN:
            return { to: routes.node(id), label: 'Node', icon: 'pi pi-server' }
        case VirtualBlockchainType.APPLICATION_VIRTUAL_BLOCKCHAIN:
            return { to: routes.application(id), label: 'Application', icon: 'pi pi-th-large' }
        default:
            return null
    }
})

const formatDate = (timestampInSeconds: number): string => {
    const date = new Date(timestampInSeconds * 1000)
    return date.toLocaleDateString('en-US')
}

const getDaysRemaining = (dayNumber: number): number | null => {
    if (dayNumber === 0) return null
    const expirationDate = new Date(dayNumber * 1000)
    const now = new Date()
    const diffTime = expirationDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
}

onMounted(async () => {
    try {
        const vbs = await api.appControllerGetVirtualBlockchains({
            vb_id: vbId.value as string
        });
        if (vbs.data.items.length === 0) {
            throw new Error("virtual blockchain not found");
        }
        const vb = vbs.data.items[0];
        const microblocks = await api.appControllerGetMicroblocks({
            vb_id: vb.virtualBlockchainId,
            sort: "height",
            order: "DESC",
        });
        const microblockData: MicroblockData[] = microblocks.data.items.map((mb) => ({
            hash: mb.hash,
            height: mb.height,
        }));
        vbData.value = {
            identifier: vb.virtualBlockchainId,
            height: vb.height,
            type: vb.type,
            creationTimestamp: vb.creationTimestamp,
            modificationTimestamp: vb.modificationTimestamp,
            expirationTimestamp: vb.expirationTimestamp,
            microblockData,
        }
    } catch (error) {
        console.error('Error loading virtual blockchain:', error)
    } finally {
        loading.value = false
    }
})
</script>

<template>
    <div class="page">
        <PageHeader
            title="Virtual blockchain"
            :hash="vbId"
            :crumbs="[{ label: 'Virtual blockchains', to: routes.virtualBlockchains() }, { label: shortenHash(vbId, 6, 4), mono: true }]"
        >
            <template v-if="vbData" #badge>
                <span class="type-badge" :class="vbTypeInfo(vbData.type).badge">{{ vbTypeInfo(vbData.type).label }}</span>
            </template>
            <template v-if="vbData && entityRoute" #actions>
                <RouterLink :to="entityRoute.to" class="link-button">
                    <i :class="entityRoute.icon" aria-hidden="true"></i>{{ entityRoute.label }}
                </RouterLink>
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading virtual blockchain...</p>
        </div>

        <div v-if="vbData && !loading" class="details-container">
            <div class="details-card">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h4>Height</h4>
                        <p class="num">{{ vbData.height }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Type</h4>
                        <p>{{ VB_NAME[vbData.type] }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Creation</h4>
                        <p class="num">{{ formatDate(vbData.creationTimestamp) }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Last modification</h4>
                        <p class="num">{{ formatDate(vbData.modificationTimestamp) }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Expiration</h4>
                        <p class="num">
                            {{ vbData.expirationTimestamp !== 0
                                ? formatDate(vbData.expirationTimestamp)
                                : 'No expiration' }}
                        </p>
                        <p v-if="getDaysRemaining(vbData.expirationTimestamp) !== null" class="days-remaining">
                            {{ getDaysRemaining(vbData.expirationTimestamp)! > 0
                                ? `${getDaysRemaining(vbData.expirationTimestamp)} days remaining`
                                : 'Expired' }}
                        </p>
                    </div>
                </div>
            </div>

            <section class="details-card list-card">
                <h3>Microblocks <span class="count">· {{ vbData.height }}</span></h3>
                <ul v-if="vbData.microblockData.length > 0" class="microblocks-list">
                    <li v-for="({ hash, height }) in vbData.microblockData" :key="height">
                        <RouterLink :to="routes.microblock(hash)" class="microblock-item">
                            <span class="mb-height num">#{{ height }}</span>
                            <span class="mono mb-hash">{{ hash }}</span>
                            <i class="pi pi-chevron-right" aria-hidden="true"></i>
                        </RouterLink>
                    </li>
                </ul>
                <p v-else class="empty">No microblocks in this virtual blockchain</p>
            </section>
        </div>

        <p v-else-if="!loading" class="empty">Virtual blockchain not found.</p>
    </div>
</template>

<style scoped>
.count {
    color: var(--fg-3);
    font-weight: 500;
}

.list-card {
    padding-bottom: 8px;
}

.microblocks-list {
    margin: 0 -20px;
    border-top: 1px solid var(--line);
}

.microblock-item {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding: 12px 20px;
    border-bottom: 1px solid var(--line);
    color: var(--fg-2);
    transition: background-color 0.15s ease;
}

li:last-child .microblock-item {
    border-bottom: 0;
}

.microblock-item:hover {
    background: var(--surface-muted);
    text-decoration: none;
    color: var(--fg-2);
}

.mb-height {
    font-weight: 600;
    color: var(--fg);
}

.mb-hash {
    color: var(--accent);
    font-size: 0.75rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    word-break: normal;
}

.microblock-item .pi {
    font-size: 0.75rem;
    color: var(--fg-3);
}

.days-remaining {
    margin-top: var(--spacing-xs);
    color: var(--fg-3);
}

@media (max-width: 767px) {
    .microblocks-list {
        margin: 0 -16px;
    }

    .microblock-item {
        grid-template-columns: 48px minmax(0, 1fr) auto;
        padding: 12px 16px;
    }
}
</style>
