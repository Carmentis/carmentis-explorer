<template>
    <div class="page">
        <PageHeader title="Statistics" subtitle="Blockchain metrics and historical trends" />

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading statistics...</p>
        </div>

        <template v-else>
            <h2 class="group-title">Activity</h2>
            <div class="kpi-grid">
                <KpiTile label="Blocks"><NumberDisplay :value="stats.blockCount" /></KpiTile>
                <KpiTile label="Virtual blockchains"><NumberDisplay :value="stats.vbCount" /></KpiTile>
                <KpiTile label="Virtual blockchains (24h)"><NumberDisplay :value="stats.vbCount24h" /></KpiTile>
                <KpiTile label="Microblocks"><NumberDisplay :value="stats.mbCount" /></KpiTile>
                <KpiTile label="Microblocks (24h)"><NumberDisplay :value="stats.mbCount24h" /></KpiTile>
            </div>

            <h2 class="group-title">Virtual blockchains by type</h2>
            <div class="kpi-grid">
                <KpiTile label="Accounts">
                    <RouterLink :to="routes.accounts()" class="kpi-link"><NumberDisplay :value="stats.vbTypeCount[VirtualBlockchainType.ACCOUNT_VIRTUAL_BLOCKCHAIN]" /></RouterLink>
                </KpiTile>
                <KpiTile label="Organizations">
                    <RouterLink :to="routes.organizations()" class="kpi-link"><NumberDisplay :value="stats.vbTypeCount[VirtualBlockchainType.ORGANIZATION_VIRTUAL_BLOCKCHAIN]" /></RouterLink>
                </KpiTile>
                <KpiTile label="Nodes">
                    <RouterLink :to="routes.nodes()" class="kpi-link"><NumberDisplay :value="stats.vbTypeCount[VirtualBlockchainType.NODE_VIRTUAL_BLOCKCHAIN]" /></RouterLink>
                </KpiTile>
                <KpiTile label="Applications">
                    <RouterLink :to="routes.applications()" class="kpi-link"><NumberDisplay :value="stats.vbTypeCount[VirtualBlockchainType.APPLICATION_VIRTUAL_BLOCKCHAIN]" /></RouterLink>
                </KpiTile>
                <KpiTile label="Application ledgers">
                    <NumberDisplay :value="stats.vbTypeCount[VirtualBlockchainType.APP_LEDGER_VIRTUAL_BLOCKCHAIN]" />
                </KpiTile>
            </div>

            <div class="charts">
                <section class="panel">
                    <h2 class="panel-head">Microblocks per hour</h2>
                    <div class="panel-body h-80">
                        <LineChart :chartData="stats.mbChart" />
                    </div>
                </section>
                <section class="panel">
                    <h2 class="panel-head">Virtual blockchains per day</h2>
                    <div class="panel-body h-80">
                        <LineChart :chartData="stats.vbChart" />
                    </div>
                </section>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import PageHeader from '@/components/utils/PageHeader.vue'
import KpiTile from '@/components/home/KpiTile.vue'
import { routes } from '@/router/navigation'
import { ref, onMounted } from 'vue'
import LineChart from '@/components/charts/LineChart.vue'
import { type LineChartData } from '@/components/charts/ChartData'
import { VirtualBlockchainType } from '@cmts-dev/carmentis-sdk-core'
import { formatHour, formatDay } from '@/utils/formatTime'
import NumberDisplay from '@/components/utils/NumberDisplay.vue'
import * as api from "@/indexer-sdk/indexer-api";

const loading = ref(true)
const stats = ref<{
    blockCount: number
    mbCount: number
    mbCount24h: number
    vbCount: number
    vbCount24h: number
    vbTypeCount: number[]
    mbChart: LineChartData
    vbChart: LineChartData
} | null>(null)

onMounted(async () => {
    try {
        const chain = await api.appControllerGetChain();
        const blockCount = chain.data.height;
        const res = await api.appControllerGetMicroblockStats();
        const fetchedStats = res.data.stats;
        const mbCount = fetchedStats.reduce((total, s) => total + s.count, 0);
        const vbCount = fetchedStats.reduce((total, s) => s.isGenesis ? total + s.count : total, 0);
        const vbTypeCount = [];

        for (const s of fetchedStats) {
            if (s.isGenesis) {
                vbTypeCount[s.vbType] = s.count;
            }
        }

        const ts24hoursAgo = Date.now() - 24 * 60 * 60 * 1000;
        const res24h = await api.appControllerGetMicroblockStats({ timestamp_gte: ts24hoursAgo });
        const fetchedStats24h = res24h.data.stats;
        const mbCount24h = fetchedStats24h.reduce((total, s) => total + s.count, 0);
        const vbCount24h = fetchedStats24h.reduce((total, s) => s.isGenesis ? total + s.count : total, 0);

        const now = new Date;
        const mbChart = { label: "microblocks", labels: [], data: [] };

        for (let n = 24; n-- > 1;) {
            const hour = Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate(),
                now.getUTCHours() - n,
            );
            const res = await api.appControllerGetMicroblockStats({
                timestamp_gte: hour,
                timestamp_lte: hour,
            });
            const mbCount = res.data.stats.reduce((total, s) => total + s.count, 0);
            mbChart.labels.push(formatHour(new Date(hour)));
            mbChart.data.push(mbCount);
        }

        const vbChart = { label: "virtual blockchains", labels: [], data: [] };

        for (let n = 7; n--;) {
            const day = Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate() - n,
            );
            const res = await api.appControllerGetMicroblockStats({
                timestamp_gte: day,
                timestamp_lte: day + 23 * 60 * 60 * 1000,
            });
            const vbCount = res.data.stats.reduce((total, s) => s.isGenesis ? total + s.count : total, 0);
            vbChart.labels.push(formatDay(new Date(day)));
            vbChart.data.push(vbCount);
        }

        stats.value = {
            blockCount,
            mbCount,
            mbCount24h,
            vbCount,
            vbCount24h,
            vbTypeCount,
            mbChart,
            vbChart,
        };
    } catch (error) {
        console.error('Error fetching stats:', error)
    } finally {
        loading.value = false
    }
})
</script>
<style scoped>
.group-title {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--fg-3);
    margin: 0 0 10px;
}

.kpi-grid {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 24px;
}

.kpi-link {
    color: inherit;
}

.kpi-link:hover {
    color: var(--accent);
}

.charts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
}

@media (max-width: 1100px) {
    .kpi-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .charts {
        grid-template-columns: minmax(0, 1fr);
    }
}

@media (max-width: 767px) {
    .kpi-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
    }
}
</style>
