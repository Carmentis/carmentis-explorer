export interface LineChartData {
    label: string,
    labels: string[]
    data: number[]
    beginAtZero?: boolean
    titleX?: string
    titleY?: string
};

export interface StackedBarChartData {
    labels: string[]
    datasets: {
        label: string
        data: number[]
        backgroundColor: string
    }[]
}

/** Brand colors for chart series (readable on light and dark backgrounds) */
export const CHART_COLORS = {
    primary: '#06b57b',
    secondary: '#7dd8b5',
    tertiary: '#6d6ae0',
    quaternary: '#f2a93b',
    quinary: '#b48ef0',
}

/** Colors of the chart frame (ticks, grid, legend) for the current theme */
export function chartFrameColors(isDark: boolean) {
    return isDark
        ? { text: '#8e8bb5', grid: '#231f4d' }
        : { text: '#6b6990', grid: '#eceef5' }
}
