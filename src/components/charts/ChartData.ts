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
