import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useConfigurationStore } from '@/stores/configuration'

/**
 * CMTS price in the selected currency, formatted (e.g. '€0.125'), and its tooltip.
 */
export function useCmtsPrice() {
    const config = useConfigurationStore()
    const { selectedCurrency, eurToUsdRate, exchangeRateTimestamp } = storeToRefs(config)

    const price = computed(() => {
        const useUsd = selectedCurrency.value === 'USD'
        if (useUsd && eurToUsdRate.value === null) return '…'

        const value = useUsd ? config.cmtsPrice * eurToUsdRate.value! : config.cmtsPrice
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: selectedCurrency.value,
            currencyDisplay: 'narrowSymbol',
            minimumFractionDigits: 3,
            maximumFractionDigits: 3,
        }).format(value)
    })

    const tooltip = computed(() => {
        if (eurToUsdRate.value === null || exchangeRateTimestamp.value === null) return ''
        const time = new Date(exchangeRateTimestamp.value * 1000).toLocaleTimeString('en-US')
        return `1 EUR = ${eurToUsdRate.value} USD (${time})`
    })

    return { price, tooltip, selectedCurrency }
}
