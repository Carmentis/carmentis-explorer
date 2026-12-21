<script setup lang="ts">
import { computed } from 'vue'
import { CMTSToken } from '@cmts-dev/carmentis-sdk-core'

const props = defineProps({
    atomics: Number,
    decimals: {
        type: Number,
        default: 4,
    },
    unit: {
        type: String,
        default: "CMTS",
    },
})

const parts = computed(() => {
    const amountInCMTS = CMTSToken.createAtomic(props.atomics).getAmountAsCMTS();
    const [integer, decimal] = amountInCMTS.toFixed(props.decimals).split('.')
    return { integer, decimal }
})
</script>

<template>
    <span>
        {{ parts.integer }}.<span class="decimals">{{ parts.decimal }}</span>
        <span v-if="unit" class="unit">{{ unit }}</span>
    </span>
</template>

<style scoped>
/* sizes relative to the surrounding text, so the amount scales in big KPI values as in small hints */
.decimals {
    font-size: 0.75em;
}

.unit {
    margin-left: 0.25rem;
    font-size: max(0.6em, 0.7rem);
    font-weight: 500;
    color: var(--fg-3);
}
</style>
