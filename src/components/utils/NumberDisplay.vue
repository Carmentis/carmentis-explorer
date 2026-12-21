<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps({
    value: Number,
})

// forced to en-US so numbers look the same whatever the browser language
const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

const parts = computed(() => {
    const formatted = NUMBER_FORMAT.format(props.value ?? 0)
    return { formatted }
})
</script>

<template>
    <span>
        {{ parts.formatted }}
    </span>
</template>
