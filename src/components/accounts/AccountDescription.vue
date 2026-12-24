<template>
    <div class="page">
        <PageHeader title="Account" :hash="accountHash" :crumbs="[{ label: 'Accounts', to: routes.accounts() }, { label: shortenHash(accountHash, 6, 4), mono: true }]">
            <template v-if="accountObject" #badge>
                <span class="type-badge t-account">{{ accountObject.type }}</span>
            </template>
            <template #actions>
                <RouterLink :to="routes.accountHistory(accountHash)" class="link-button">
                    <i class="pi pi-history" aria-hidden="true"></i>History
                </RouterLink>
                <RouterLink v-if="!accountObject?.isSpecial" :to="routes.virtualBlockchain(accountHash)" class="link-button">
                    <i class="pi pi-link" aria-hidden="true"></i>Virtual blockchain
                </RouterLink>
                <Button icon="pi pi-verified" label="Get proof" size="small" @click="showProof()" />
            </template>
        </PageHeader>
        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading account details...</p>
        </div>

        <div v-if="accountObject && !loading">
            <div class="details-card mb-5">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h3>Public Key</h3>
                        <p v-if="accountObject.isSpecial">(none)</p>
                        <p v-else class="mono"><AbbreviatedValue :value="accountObject.pk" /></p>
                    </div>
                    <div class="detail-section">
                        <h3>Balance</h3>
                        <PriceDisplay :amount="accountObject.balance" />
                    </div>
                    <div class="detail-section">
                        <h3>Spendable</h3>
                        <PriceDisplay :amount="accountObject.spendable" />
                    </div>
                    <div class="detail-section">
                        <h3>Locked in Staking</h3>
                        <PriceDisplay :amount="accountObject.staked" />
                    </div>
                    <div class="detail-section">
                        <h3>Locked in Vesting</h3>
                        <PriceDisplay :amount="accountObject.vested" />
                    </div>
                    <div class="detail-section">
                        <h3>Locked in Escrows</h3>
                        <PriceDisplay :amount="accountObject.escrowed" />
                    </div>
                </div>
            </div>

            <RelatedEntities
                v-if="organizations.items.length > 0"
                title="Organizations"
                :items="organizations.items"
                :has-more="organizations.hasMore"
                class="mb-5"
            />

            <section class="panel">
                <h2 class="panel-head">
                    Balance evolution <span class="panel-hint">last {{ stats.balanceChart.data.length }} operation{{ stats.balanceChart.data.length === 1 ? '' : 's' }}</span>
                </h2>
                <div class="panel-body h-80">
                    <LineChart :chart-data="stats.balanceChart" />
                </div>
            </section>
        </div>

        <p v-else-if="!loading" class="empty">Account not found.</p>

        <ProofDialog
            v-model:open="showProofDialog"
            :hash="accountHash"
            :type="`account`"
            :title="`Account Proof`"
            :identifierName="`Account ID`"
            :description="`The account proof cryptographically demonstrates that the current state of this account is consistent with the Carmentis blockchain state. The resulting state hash is automatically verified against multiple nodes.`"
        />
</div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import LineChart from '@/components/charts/LineChart.vue'
import { type LineChartData } from '@/components/charts/ChartData'
import { useRoute } from 'vue-router'
import Button from 'primevue/button'
import ProofDialog from '@/components/proofs/ProofDialog.vue'
import * as api from "@/indexer-sdk/indexer-api";
import {
    CMTSToken,
    Utils,
    Economics,
    ACCOUNT_NAMES,
    ACCOUNT_STANDARD,
} from '@cmts-dev/carmentis-sdk-core'
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { shortenHash } from '@/utils/shortenHash'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"
import AbbreviatedValue from '../utils/AbbreviatedValue.vue'
import RelatedEntities, { type RelatedEntity } from '@/components/utils/RelatedEntities.vue'

const route = useRoute()
const accountHash = route.params.accountId as string
const loading = ref(true)
const accountObject = ref<{
    hash: string;
    type: string;
    pk: string;
    balance: number;
    spendable: number;
    staked: number;
    vested: number;
    escrowed: number;
    isSpecial: boolean;
} | null>(null)
const stats = ref<{ balanceChart: LineChartData } | null>(null)
const showProofDialog = ref<boolean>(false)
const organizations = ref<{ items: RelatedEntity[], hasMore: boolean }>({ items: [], hasMore: false })
const MAX_ORGANIZATIONS = 50

/** Organizations owned by the account; a failure only hides the list */
async function loadOrganizations() {
    try {
        const response = await api.appControllerGetOrganizations({ account_id: accountHash, limit: MAX_ORGANIZATIONS })
        organizations.value = {
            items: response.data.items.map((org) => ({
                to: routes.organization(org.virtualBlockchainId),
                id: org.virtualBlockchainId,
                title: org.name,
                subtitle: [org.city, org.countryCode?.toUpperCase()].filter(Boolean).join(', '),
            })),
            hasMore: response.data.hasMore,
        }
    } catch (error) {
        console.error('Error fetching organizations:', error)
    }
}

function showProof() {
    showProofDialog.value = true
}

onMounted(async () => {
    loadOrganizations()
    try {
        const accounts = await api.appControllerGetAccounts({ id: accountHash });
        const account = accounts.data.items[0];
        const balance = CMTSToken.createAtomic(account.balance);
        const spendable = CMTSToken.createAtomic(account.spendable);
        const staked = CMTSToken.createAtomic(account.lockedInStaking);
        const vested = CMTSToken.createAtomic(account.lockedInVesting);
        const escrowed = CMTSToken.createAtomic(account.lockedInEscrows);
        const accountType = Economics.getAccountTypeFromIdentifier(Utils.binaryFromHexa(account.id));

        accountObject.value = {
            hash: accountHash,
            type: ACCOUNT_NAMES[accountType],
            isSpecial: accountType !== ACCOUNT_STANDARD,
            pk: account.publicKey,
            balance: balance.getAmountAsCMTS(),
            spendable: spendable.getAmountAsCMTS(),
            staked: staked.getAmountAsCMTS(),
            vested: vested.getAmountAsCMTS(),
            escrowed: escrowed.getAmountAsCMTS(),
        }
        const balanceChart = {
            label: "balance",
            labels: [],
            data: [],
            beginAtZero: false,
            titleX: "operation number",
            titleY: "CMTS",
        };
        // we query the indexer in descending order to get the last 50 operations ...
        const fetchedHistory = await api.appControllerGetAccountHistory({
            account_id: accountHash,
            sort: 'height',
            order: 'DESC',
            limit: 50,
        })
        // ... but we reverse the fetched entries to display them in chronological order
        const entries = fetchedHistory.data.items.reverse();
        for (const entry of entries) {
            const balance = CMTSToken.createAtomic(entry.newBalance);
            balanceChart.labels.push(entry.height);
            balanceChart.data.push(balance.getAmountAsCMTS());
        }
        stats.value = { balanceChart };
    } catch (error) {
        console.error('Error fetching account:', error)
    } finally {
        loading.value = false
    }
})
</script>
