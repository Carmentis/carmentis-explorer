<script setup lang="ts">
import { computed } from 'vue';
import CopyButton from '@/components/utils/CopyButton.vue';

const props = withDefaults(
    defineProps<{
        value: string;
        head?: number;
        tail?: number;
    }>(),
    { head: 32, tail: 4 },
);

// Abbreviate only if it actually makes the string shorter ('⋯' costs one character)
const abbreviated = computed(() => props.value.length > props.head + props.tail + 1);

const display = computed(() => {
    const { value, head, tail } = props;
    // Not slice(-tail): slice(-0) would return the whole string
    return abbreviated.value
        ? `${value.slice(0, head)}⋯${value.slice(value.length - tail)}`
        : value;
});
</script>

<template>
    <span class="copyable">
        <span class="copyable__value" :title="abbreviated ? value : undefined">{{ display }}</span>
        <CopyButton :value="value" :label="abbreviated ? 'Copy full value' : 'Copy'" />
    </span>
</template>

<style scoped>
/* Every inheritable text property is set explicitly: nothing leaks from the container */
.copyable {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    max-width: 100%;
    vertical-align: middle;
    font-size: 0.875rem;
    font-weight: 400;
    font-style: normal;
    line-height: 1.25rem;
    letter-spacing: normal;
    word-spacing: normal;
    text-transform: none;
    text-indent: 0;
    text-align: left;
    white-space: nowrap;
}

.copyable__value {
    min-width: 0;
    padding: 0.375rem 0.5rem;
    border-radius: 6px;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-variant-ligatures: none;
    font-feature-settings: "zero";
    color: var(--fg);
    background: var(--surface-muted);
    border: 1px solid var(--line);
    /* Only matters if head/tail are large */
    white-space: normal;
    overflow-wrap: anywhere;
}
</style>
