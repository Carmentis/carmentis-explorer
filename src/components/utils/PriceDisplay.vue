<template>
    <span>
        <template v-for="(part, i) in formatParts(amount)" :key="i">
            <span :class="{ decimals: part.type === 'fraction' }">{{ part.value }}</span>
        </template>
        CMTS

        <span v-if="showFiat" class="fiat-price">
            (<template v-for="(part, i) in formatParts(fiatAmount, selectedCurrency)" :key="i">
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

const MIN_FRACTION_DIGITS = 2
const MIN_SIGNIFICANT_FRACTION_DIGITS = 2
const MAX_FRACTION_DIGITS = 20
// The atomic unit is 0.00001 CMTS: CMTS amounts never have more decimals.
const CMTS_DECIMALS = 5

/**
 * Number of decimals to display for fiat amounts: at least MIN_FRACTION_DIGITS, and enough to
 * show MIN_SIGNIFICANT_FRACTION_DIGITS significant digits for amounts below 1.
 * e.g. 123.456 -> 2 (123.46), 0.5 -> 2 (0.50), 0.0001605765 -> 5 (0.00016)
 */
function fractionDigitsFor(value: number): number {
    const abs = Math.abs(value)
    if (abs === 0 || abs >= 1 || !Number.isFinite(abs)) {
        return MIN_FRACTION_DIGITS
    }
    // position (1-based) of the first significant decimal
    const firstSignificant = -Math.floor(Math.log10(abs))
    let digits = firstSignificant + MIN_SIGNIFICANT_FRACTION_DIGITS - 1
    // rounding may carry over to the previous decimal (e.g. 0.0999 -> 0.100):
    // in that case one decimal less is enough (0.10)
    if (Number(abs.toFixed(digits)) >= 10 ** (1 - firstSignificant)) {
        digits--
    }
    return Math.min(Math.max(digits, MIN_FRACTION_DIGITS), MAX_FRACTION_DIGITS)
}

const fiatAmount = computed(() => {
    const eurAmount = props.amount * config.cmtsPrice

    return selectedCurrency.value === 'USD'
        ? eurAmount * eurToUsdRate.value
        : eurAmount
})

/**
 * Formats an amount in en-US.
 * - Without currency (CMTS): full precision, i.e. up to CMTS_DECIMALS decimals,
 *   with at least MIN_FRACTION_DIGITS (e.g. 123.00, 123.45678, 0.00001).
 * - With currency (fiat): rounded by fractionDigitsFor(), with the currency
 *   symbol (e.g. $0.00016, €123.46).
 */
function formatParts(value: number, currency?: string) {
    if (!currency) {
        return new Intl.NumberFormat('en-US', {
            minimumFractionDigits: MIN_FRACTION_DIGITS,
            maximumFractionDigits: CMTS_DECIMALS,
        }).formatToParts(value)
    }
    const fractionDigits = fractionDigitsFor(value)
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).formatToParts(value)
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
