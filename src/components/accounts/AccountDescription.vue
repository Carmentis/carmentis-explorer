<template>
    <div class="page">
        <h2>Account Details</h2>
        <Button
            class="mr-3 mb-3 h-8"
            icon="pi pi-chart-line"
            label="See account history"
            @click="navigation.accountHistory(accountHash)"
        />
        <Button
            class="mr-3 mb-3 h-8"
            icon="pi pi-link"
            :disabled="accountObject?.isSpecial"
            label="Explore Virtual Blockchain"
            @click="navigation.virtualBlockchain(accountHash)"
        />
        <Button
            class="mr-3 mb-3 h-8"
            icon="pi pi-check-circle"
            label="Account Proof"
            @click="showProof()"
        />
        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading account details...</p>
        </div>

        <div v-if="accountObject && !loading">
            <div class="details-card mb-8">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h3>Hash</h3>
                        <p class="font-mono">{{ accountObject.hash }}</p>
                    </div>
                    <div class="detail-section">
                        <h3>Type</h3>
                        {{ accountObject.type }}
                    </div>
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

            <div class="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div class="px-6 py-3 bg-gray-50 border-b border-gray-200 font-bold">
                    Balance Evolution {{ `(last ${stats.balanceChart.data.length} operation${stats.balanceChart.data.length === 1 ? "" : "s"})` }}
                </div>
                <div class="p-6 h-96">
                    <LineChart :chart-data="stats.balanceChart" />
                </div>
            </div>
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
import { useNavigation } from '@/router/navigation'
import PriceDisplay from "@/components/utils/PriceDisplay.vue"
import AbbreviatedValue from '../utils/AbbreviatedValue.vue'

const navigation = useNavigation();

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

function showProof() {
    showProofDialog.value = true
}

onMounted(async () => {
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
