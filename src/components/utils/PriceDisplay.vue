<template>
    <span>
        <template v-for="(part, i) in formatParts(tokenFormatter, amount)" :key="i">
            <span :class="{ decimals: part.type === 'fraction' }">{{ part.value }}</span>
        </template>
        CMTS

        <span v-if="showFiat" class="fiat-price">
            (<template v-for="(part, i) in formatParts(fiatFormatter, fiatAmount)" :key="i">
                <span :class="{ decimals: part.type === 'fraction' }">{{ part.value }}</span>
            </template>)
        </span>
    </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useConfigurationStore } from '@/stores/configuration'

const props = withDefaults(defineProps<{
    amount: number
    showFiat?: boolean
}>(), {
    showFiat: true,
})

const config = useConfigurationStore()
const { selectedCurrency, eurToUsdRate } = storeToRefs(config)

const tokenFormatter = computed(() => new Intl.NumberFormat('en-US', {
    minimumSignificantDigits: 3,
}))

const fiatFormatter = computed(() => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: selectedCurrency.value,
    currencyDisplay: 'narrowSymbol',
    minimumSignificantDigits: 3,
}))

const fiatAmount = computed(() => {
    const eurAmount = props.amount * config.cmtsPrice

    return selectedCurrency.value === 'USD'
        ? eurAmount * eurToUsdRate.value
        : eurAmount
})

function formatParts(formatter: Intl.NumberFormat, value: number) {
    return formatter.formatToParts(value)
}
</script>

<style scoped>
.fiat-price {
    color: var(--color-text-secondary);
    font-size: 0.9em;
}
.decimals {
    font-size: 0.85em;
}
</style>
