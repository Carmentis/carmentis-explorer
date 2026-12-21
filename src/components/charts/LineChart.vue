<script setup lang="ts">
import { computed } from 'vue'
import { usePreferencesStore } from '@/stores/preferences'
import { Line } from 'vue-chartjs'
import { type LineChartData, CHART_COLORS, chartFrameColors } from './ChartData'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const preferences = usePreferencesStore()

const props = defineProps<{
    chartData: LineChartData
}>()

const data = {
    labels: props.chartData.labels,
    datasets: [
        {
            label: props.chartData.label,
            data: props.chartData.data,
            borderColor: CHART_COLORS.primary,
            backgroundColor: 'rgba(6, 181, 123, 0.12)',
            pointBackgroundColor: CHART_COLORS.primary,
            fill: true,
            tension: 0.35,
            pointRadius: 2,
        },
    ],
}

const options = computed(() => {
    const frame = chartFrameColors(preferences.isDark)
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
        },
        scales: {
            x: {
                title: {
                    display: props.chartData?.titleX !== undefined,
                    text: props.chartData?.titleX ?? '',
                },
                grid: {
                    display: false,
                },
                ticks: {
                    color: frame.text,
                },
            },
            y: {
                title: {
                    display: props.chartData?.titleY !== undefined,
                    text: props.chartData?.titleY ?? '',
                },
                beginAtZero: props.chartData?.beginAtZero ?? true,
                grid: {
                    color: frame.grid,
                },
                ticks: {
                    color: frame.text,
                },
            },
        },
    }
})
</script>

<template>
    <Line :key="String(preferences.isDark)" :data="data" :options="options" />
</template>
