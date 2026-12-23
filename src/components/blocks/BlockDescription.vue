<template>
    <div class="page">
        <PageHeader
            :title="hasHeight ? `Block #${blockHeight}` : 'Block'"
            :hash="block?.blockHash"
            :crumbs="[{ label: 'Overview', to: routes.home() }, { label: hasHeight ? `Block #${blockHeight}` : 'Block' }]"
        >
            <template v-if="hasHeight" #actions>
                <nav class="link-group" aria-label="Adjacent blocks">
                    <RouterLink v-if="blockHeight > 1" :to="routes.blockByHeight(blockHeight - 1)" class="link-button" title="Previous block">
                        <i class="pi pi-arrow-left" aria-hidden="true"></i>#{{ blockHeight - 1 }}
                    </RouterLink>
                    <RouterLink v-if="hasNextBlock" :to="routes.blockByHeight(blockHeight + 1)" class="link-button" title="Next block">
                        #{{ blockHeight + 1 }}<i class="pi pi-arrow-right" aria-hidden="true"></i>
                    </RouterLink>
                    <span v-else class="link-button disabled" aria-disabled="true">Next<i class="pi pi-arrow-right" aria-hidden="true"></i></span>
                </nav>
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading block details...</p>
        </div>

        <div v-if="block && !loading" class="details-container">
            <!-- Block Header -->
            <div class="details-card">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h4>Committed</h4>
                        <p class="num">{{ formatDate(block.committedAt) }}</p>
                    </div>
                    <div class="detail-section">
                        <h4 title="BFT time: commit time of the previous block, as set by CometBFT in the block header">Header time (BFT)</h4>
                        <p class="num">{{ formatDate(block.header.time) }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Microblocks</h4>
                        <p class="num">{{ block.txs.length }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Chain ID</h4>
                        <p>{{ block.header.chainId }}</p>
                    </div>
                    <div class="detail-section">
                        <h4>Proposer</h4>
                        <p v-if="proposer">
                            <RouterLink :to="routes.node(proposer.id)" class="entity-link">{{ proposer.moniker }}</RouterLink>
                        </p>
                        <p class="mono">{{ block.header.proposerAddress }}</p>
                    </div>
                </div>
            </div>

            <!-- Comet Hashes -->
            <CollapsibleCard :default-open="false">
                <template #title>CometBFT hashes</template>
                <div class="detail-section">
                    <h4>Last Commit Hash</h4>
                    <p class="mono">{{ block.header.lastCommitHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Data Hash</h4>
                    <p class="mono">{{ block.header.dataHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Validators Hash</h4>
                    <p class="mono">{{ block.header.validatorsHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Next Validators Hash</h4>
                    <p class="mono">{{ block.header.nextValidatorsHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Consensus Hash</h4>
                    <p class="mono">{{ block.header.consensusHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>App Hash</h4>
                    <p class="mono">{{ block.header.appHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Last Results Hash</h4>
                    <p class="mono">{{ block.header.lastResultsHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Evidence Hash</h4>
                    <p class="mono">{{ block.header.evidenceHash }}</p>
                </div>
            </CollapsibleCard>

            <!-- ABCI Hashes -->
            <CollapsibleCard :default-open="false">
                <template #title>ABCI hashes</template>
                <div class="detail-section">
                    <h4>Virtual Blockchain Radix Hash</h4>
                    <p class="mono">{{ block.abci.vbRadixHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Token Radix Hash</h4>
                    <p class="mono">{{ block.abci.tokenRadixHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>Storage Hash</h4>
                    <p class="mono">{{ block.abci.storageHash }}</p>
                </div>
                <div class="detail-section">
                    <h4>App Hash</h4>
                    <p class="mono">{{ block.abci.appHash }}</p>
                </div>
            </CollapsibleCard>

            <!-- Transactions -->
            <div class="details-card">
                <h3>Microblocks <span class="count">· {{ block.txs.length }}</span></h3>
                <div v-if="block.txs.length > 0" class="transactions-list">
                    <div v-for="(tx, index) in block.txs" :key="index" class="transaction-item">
                        <TransactionDescription :index="index" :tx="tx" />
                    </div>
                </div>
                <p v-else class="empty">No microblock in this block</p>
            </div>

            <CollapsibleCard v-if="block.signatures.length > 0" :default-open="false">
                <template #title>Signatures ({{ block.signatures.length }})</template>
            <div class="signatures-list">
                <div
                    v-for="(sig, index) in block.signatures"
                    :key="index"
                    class="signature-item"
                >
                    <h5>Signature {{ index + 1 }}</h5>
                    <p class="mono"><strong>Type:</strong> {{ sig.blockIdFlag }}</p>
                    <p v-if="sig.blockIdFlag === 2" class="mono"><strong>Validator:</strong> {{ sig.validatorAddress }}</p>
                    <p v-if="sig.blockIdFlag === 2" class="mono">
                        <strong>Timestamp:</strong> {{ formatDate(sig.timestamp) }}
                    </p>
                    <p v-if="sig.blockIdFlag === 2" class="mono"><strong>Signature:</strong><AbbreviatedValue :value="sig.signature" /></p>
                </div>
            </div>
            </CollapsibleCard>
        </div>

        <p v-else-if="!loading" class="empty">Block not found.</p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import TransactionDescription from '@/components/blocks/TransactionDescription.vue'
import CollapsibleCard from '@/components/utils/CollapsibleCard.vue'
import { formatDate } from "@/utils/formatTime"
import { blockCommitTime } from '@/utils/blockTime'
import * as api from "@/indexer-sdk/indexer-api";
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import AbbreviatedValue from '@/components/utils/AbbreviatedValue.vue'

interface BlockData {
    blockHash: string
    committedAt: Date
    header: {
        version: {
            block: string
            app: string
        }
        chainId: string
        height: number
        time: Date
        lastCommitHash: string
        dataHash: string
        validatorsHash: string
        nextValidatorsHash: string
        consensusHash: string
        appHash: string
        lastResultsHash: string
        evidenceHash: string
        proposerAddress: string
    }
    abci: {
        vbRadixHash: string
        tokenRadixHash: string
        storageHash: string
        appHash: string
    }
    txs: string[]
    signatures: Array<{
        blockIdFlag: number
        validatorAddress: string
        timestamp: Date
        signature: string
    }>
}

const route = useRoute()
const loading = ref(true)
const block = ref<BlockData | null>(null)

// absent on /block/hash/:hash when the router could not resolve the hash
const blockHeight = parseInt(route.params.blockHeight as string)
const hasHeight = Number.isInteger(blockHeight)
const hasNextBlock = ref(false)
const proposer = ref<{ id: string, moniker: string } | null>(null)

async function loadProposer(address: string) {
    try {
        const nodes = await api.appControllerGetValidatorNodes({ address })
        const node = nodes.data.items[0]
        if (node) {
            proposer.value = { id: node.virtualBlockchainId, moniker: node.moniker }
        }
    } catch (error) {
        console.error('Error fetching proposer:', error)
    }
}

async function loadHasNextBlock() {
    try {
        const next = await api.appControllerGetBlocks({ height: blockHeight + 1 })
        hasNextBlock.value = next.data.items.length > 0
    } catch {
        hasNextBlock.value = false
    }
}

onMounted(async () => {
    try {
        if (!hasHeight) {
            return;
        }
        const height = blockHeight;
        loadHasNextBlock();
        const blockResponse = await api.appControllerGetBlocks({ height });
        if (blockResponse.data.items.length !== 1) {
            throw new Error('Block not found');
        }
        const requestedBlock = blockResponse.data.items[0];
        const microblocks = await api.appControllerGetMicroblocks({
            block_height: height,
            include_content: true,
        });
        const txs = microblocks.data.items.map((mb) => mb.content);

        block.value = {
            blockHash: requestedBlock.hash,
            committedAt: blockCommitTime(requestedBlock),
            header: {
                version: {
                    block: requestedBlock.blockVersion.toString(),
                    app: requestedBlock.appVersion.toString(),
                },
                chainId: requestedBlock.chainId,
                height: requestedBlock.height,
                time: new Date(requestedBlock.milliseconds),
                lastCommitHash: requestedBlock.lastCommitHash,
                dataHash: requestedBlock.dataHash,
                validatorsHash: requestedBlock.validatorsHash,
                nextValidatorsHash: requestedBlock.nextValidatorsHash,
                consensusHash: requestedBlock.consensusHash,
                appHash: requestedBlock.appHash,
                lastResultsHash: requestedBlock.lastResultsHash,
                evidenceHash: requestedBlock.evidenceHash,
                proposerAddress: requestedBlock.proposerAddress,
            },
            abci: {
                vbRadixHash: requestedBlock.appVbRadixHash,
                tokenRadixHash: requestedBlock.appTokenRadixHash,
                storageHash: requestedBlock.appStorageHash,
                appHash: requestedBlock.appHash,
            },
            txs,
            signatures: requestedBlock.signatures.map((sig) => ({
                blockIdFlag: sig.blockIdFlag,
                validatorAddress: sig.validatorAddress,
                timestamp: new Date(sig.milliseconds),
                signature: sig.signature,
            })),
        }
        loadProposer(requestedBlock.proposerAddress);
    } catch (error) {
        console.error('Error fetching block:', error)
    } finally {
        loading.value = false
    }
})
</script>

<style scoped>
.count {
    color: var(--fg-3);
    font-weight: 500;
}

.transactions-list,
.signatures-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.signatures-list {
    margin-top: 12px;
}

.transaction-item,
.signature-item {
    padding: 14px 16px;
    background: var(--surface-muted);
    border-radius: 12px;
    border: 1px solid var(--line);
}

.transaction-item :deep(h5),
.signature-item h5 {
    margin: 0 0 var(--spacing-sm) 0;
    font-size: var(--font-size-sm);
    font-weight: 600;
    color: var(--fg);
}

.transaction-item p,
.signature-item p {
    margin: var(--spacing-xs) 0;
    word-break: break-all;
}
</style>
