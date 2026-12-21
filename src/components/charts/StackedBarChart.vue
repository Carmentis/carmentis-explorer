<script setup lang="ts">
import { computed } from 'vue'
import { usePreferencesStore } from '@/stores/preferences'
import { Bar } from 'vue-chartjs'
import { type StackedBarChartData, chartFrameColors } from './ChartData'

import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const preferences = usePreferencesStore()

const props = defineProps<{
    chartData: StackedBarChartData
}>()

const data = {
    labels: props.chartData.labels,
    datasets: props.chartData.datasets.map((dataset) => ({
        ...dataset,
        stack: 'main',
    })),
}

const options = computed(() => {
    const frame = chartFrameColors(preferences.isDark)
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'bottom' as const,
                labels: {
                    color: frame.text,
                },
            },
        },
        scales: {
            x: {
                stacked: true,
                grid: {
                    display: false,
                },
                ticks: {
                    color: frame.text,
                },
            },
            y: {
                stacked: true,
                beginAtZero: true,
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
    <Bar :key="String(preferences.isDark)" :data="data" :options="options" />
</template>
