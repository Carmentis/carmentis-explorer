<template>
    <div class="page">
        <PageHeader
            :title="microblock ? `Microblock #${microblock.header.height}` : 'Microblock'"
            :hash="mbHash"
            :crumbs="crumbs"
        >
            <template v-if="microblock" #badge>
                <span class="type-badge" :class="vbTypeInfo(microblock.vbType).badge">{{ vbTypeInfo(microblock.vbType).label }}</span>
            </template>
            <template #actions>
                <nav v-if="microblock && !loading" class="link-group" aria-label="Microblocks of this virtual blockchain">
                    <RouterLink
                        v-if="microblock.header.height > 1"
                        :to="routes.microblock(microblock.header.previousHash)"
                        class="link-button"
                        :title="`Previous microblock (#${microblock.header.height - 1})`"
                    >
                        <i class="pi pi-arrow-left" aria-hidden="true"></i>#{{ microblock.header.height - 1 }}
                    </RouterLink>
                    <span v-else class="link-button disabled" aria-disabled="true"><i class="pi pi-arrow-left" aria-hidden="true"></i>Previous</span>
                    <RouterLink
                        v-if="nextMicroblockHash"
                        :to="routes.microblock(nextMicroblockHash)"
                        class="link-button"
                        :title="`Next microblock (#${microblock.header.height + 1})`"
                    >
                        #{{ microblock.header.height + 1 }}<i class="pi pi-arrow-right" aria-hidden="true"></i>
                    </RouterLink>
                    <span v-else class="link-button disabled" aria-disabled="true">Next<i class="pi pi-arrow-right" aria-hidden="true"></i></span>
                </nav>
                <Button icon="pi pi-verified" label="Get proof" size="small" @click="showProof()" />
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading microblock details...</p>
        </div>

        <div v-if="microblock && !loading" class="details-container">
            <div class="details-card">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h4>Block</h4>
                        <p>
                            <RouterLink :to="routes.blockByHeight(microblock.blockHeight)" class="entity-link num">
                                {{ microblock.blockHeight }}
                            </RouterLink>
                        </p>
                    </div>
                    <div class="detail-section">
                        <h4>Virtual blockchain</h4>
                        <p class="mono">
                            <RouterLink :to="routes.virtualBlockchain(microblock.header.vbId)" class="entity-link">
                                {{ microblock.header.vbId }}
                            </RouterLink>
                        </p>
                    </div>
                    <div class="detail-section">
                        <h4>Height in virtual blockchain</h4>
                        <p class="num">{{ microblock.header.height }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Timestamp</h4>
                        <p class="num">{{ formatDate(microblock.header.timestamp) }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Size</h4>
                        <p class="num">{{ microblock.header.size }} bytes</p>
                    </div>
                    <div class="detail-section">
                        <h4>Gas price</h4>
                        <PriceDisplay :amount="microblock.header.gasPrice" />
                    </div>
                    <div class="detail-section">
                        <h4>Paid fees</h4>
                        <PriceDisplay :amount="microblock.header.paidFees" />
                    </div>
                    <div class="detail-section">
                        <h4>Signed by</h4>
                        <p class="mono">
                            <RouterLink :to="routes.account(microblock.header.signer)" class="entity-link">
                                {{ microblock.header.signer }}
                            </RouterLink>
                        </p>
                    </div>
                    <div class="detail-section">
                        <h4>Previous hash</h4>
                        <p class="mono">
                            <RouterLink
                                v-if="microblock.header.height > 1"
                                :to="routes.microblock(microblock.header.previousHash)"
                                class="entity-link"
                            >
                                {{ microblock.header.previousHash }}
                            </RouterLink>
                            <span v-else>{{ microblock.header.previousHash }}</span>
                        </p>
                    </div>
                    <div class="detail-section">
                        <h4>Signature</h4>
                        <p class="mono"><AbbreviatedValue :value="microblock.header.signature" /></p>
                    </div>
                </div>
            </div>

            <!-- Microblock Body -->
            <div class="details-card">
                <h3>Sections <span class="count">· {{ microblock.body.transactions.length }}</span></h3>
                <div>
                    <div v-if="microblock.body.transactions.length > 0" class="transactions-list">
                        <div
                            v-for="(tx, index) in microblock.body.transactions"
                            :key="index"
                            :id="`section-${index}`"
                            :class="['transaction-item', { 'active-section': index === sectionIndex }]"
                        >
                            <MicroblockInVirtualBlockchainSection
                                :serializedMb="microblock.serializedMb"
                                :section-index="index"
                                :section="JSON.parse(tx)"
                            />
                        </div>
                    </div>
                    <p v-else class="empty">No transactions in this microblock</p>
                </div>
            </div>
        </div>

        <p v-else-if="!loading" class="empty">Microblock not found.</p>

        <ProofDialog
            v-model:open="showProofDialog"
            :hash="mbHash"
            :type="`microblock`"
            :title="`Microblock Anchoring Proof`"
            :identifierName="`Microblock Hash`"
            :description="`The anchoring proof cryptographically demonstrates that this microblock and its content are included in the Carmentis blockchain state. The resulting state hash is automatically verified against multiple nodes.`"
        />
    </div>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { computed, ref, watch } from 'vue'
import { Base64, Microblock, Utils } from '@cmts-dev/carmentis-sdk-core'
import Button from 'primevue/button'
import MicroblockInVirtualBlockchainSection from '@/components/vb/MicroblockInVirtualBlockchainSection.vue'
import ProofDialog from '@/components/proofs/ProofDialog.vue'
import { formatDate } from "@/utils/formatTime"
import PriceDisplay from "@/components/utils/PriceDisplay.vue"
import * as api from "@/indexer-sdk/indexer-api";
import { routes } from '@/router/navigation'
import PageHeader, { type Crumb } from '@/components/utils/PageHeader.vue'
import AbbreviatedValue from '@/components/utils/AbbreviatedValue.vue'
import { shortenHash } from '@/utils/shortenHash'
import { vbTypeInfo } from '@/utils/vbTypes'

interface MicroblockData {
    serializedMb: Uint8Array
    blockHeight: number
    vbType: number
    header: {
        vbId: string
        size: number
        gasPrice: number
        paidFees: number
        hash: string
        previousHash: string
        height: number
        timestamp: Date
        signature: string
        signer: string
    }
    body: {
        transactions: string[]
    }
}
const route = useRoute()
const mbHash = ref(route.params.mbHash as string)
const sectionIndex = ref(parseInt((route.params?.sectionIndex ?? "") as string))
const loading = ref(true)
const showProofDialog = ref<boolean>(false)
const microblock = ref<MicroblockData | null>(null)
const nextMicroblockHash = ref<string | null>(null)

const crumbs = computed<Crumb[]>(() => {
    const items: Crumb[] = [{ label: 'Virtual blockchains', to: routes.virtualBlockchains() }]
    if (microblock.value) {
        items.push({
            label: shortenHash(microblock.value.header.vbId, 6, 4),
            to: routes.virtualBlockchain(microblock.value.header.vbId),
            mono: true,
        })
        items.push({ label: `Microblock #${microblock.value.header.height}` })
    }
    return items
})

function showProof() {
    showProofDialog.value = true
}

async function fetchNextMicroblockHash(vbId: string, height: number): Promise<string | null> {
    try {
        const next = await api.appControllerGetMicroblocks({
            vb_id: vbId,
            height: height + 1,
        });
        return next.data.items[0]?.hash ?? null;
    } catch (error) {
        console.error('Error fetching next microblock:', error)
        return null;
    }
}

// The component is reused by the router when navigating between microblocks
// (e.g. with the Previous/Next buttons), so we reload on every param change.
watch(
    () => [route.params.mbHash, route.params.sectionIndex],
    () => {
        mbHash.value = route.params.mbHash as string
        sectionIndex.value = parseInt((route.params?.sectionIndex ?? "") as string)
        loadMicroblock()
    },
    { immediate: true }
)

async function loadMicroblock() {
    loading.value = true
    microblock.value = null
    nextMicroblockHash.value = null
    try {
        const microblocks = await api.appControllerGetMicroblocks({
            hash: mbHash.value,
            include_content: true,
        });
        if (microblocks.data.items.length === 0) {
            throw new Error('Microblock not found');
        }
        const requestedMicroblock = microblocks.data.items[0];
        const serializedData = Base64.decodeBinary(requestedMicroblock.content);
        const mb = Microblock.loadFromSerializedMicroblock(serializedData);
        const gasPrice = mb.getGasPrice().getAmountAsCMTS()
        const paidFees = mb.getFees().getAmountAsCMTS()

        const signature = Utils.binaryToHexa(mb.getLastSignatureSection().signature)
        const signerAccount = mb.getFeesPayerAccount()

        microblock.value = {
            serializedMb: mb.serialize().microblockData,
            blockHeight: requestedMicroblock.blockHeight,
            vbType: requestedMicroblock.type,
            header: {
                vbId: requestedMicroblock.virtualBlockchainId,
                size: serializedData.length,
                gasPrice,
                paidFees,
                hash: mb.getHash().encode(),
                previousHash: mb.getPreviousHash().encode(),
                height: mb.getHeight(),
                timestamp: mb.getTimestampAsDate(),
                signature,
                signer: Utils.binaryToHexa(signerAccount),
            },
            body: {
                transactions: mb.getAllSections().map((tx) => JSON.stringify(tx)),
            },
        }
        nextMicroblockHash.value = await fetchNextMicroblockHash(
            requestedMicroblock.virtualBlockchainId,
            mb.getHeight()
        )
    } catch (error) {
        console.error('Error fetching microblock:', error)
    } finally {
        setTimeout(
            () => {
                const el = document.getElementById(`section-${sectionIndex.value}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth' })
                }
            },
            100
        );
        loading.value = false
    }
}
</script>

<style scoped>
.transaction-item.active-section {
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--accent-soft);
}

.count {
    color: var(--fg-3);
    font-weight: 500;
}

.transactions-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.transaction-item {
    padding: var(--spacing-md);
    background: var(--surface-muted);
    border-radius: 12px;
    border: 1px solid var(--line);
}

.transaction-item h5 {
    margin: 0 0 var(--spacing-sm) 0;
    font-size: var(--font-size-sm);
    font-weight: 600;
    color: var(--accent);
}

.transaction-item p {
    margin: var(--spacing-xs) 0;
    word-break: break-all;
}

</style>
