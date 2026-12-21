<template>
    <div class="segmented" role="radiogroup" :aria-label="label">
        <button
            v-for="option in options"
            :key="option.value"
            type="button"
            role="radio"
            :aria-checked="modelValue === option.value"
            :class="{ on: modelValue === option.value }"
            @click="emit('update:modelValue', option.value)"
        >
            {{ option.label }}
        </button>
    </div>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
    modelValue: T
    options: { label: string, value: T }[]
    label: string
}>()

const emit = defineEmits<{ 'update:modelValue': [value: T] }>()
</script>

<style scoped>
.segmented {
    display: inline-flex;
    padding: 2px;
    border-radius: 9px;
    background: var(--surface-muted);
    border: 1px solid var(--line);
}

.segmented button {
    border: 0;
    background: none;
    font: 600 12px/1 var(--font-sans);
    color: var(--fg-3);
    padding: 7px 10px;
    border-radius: 7px;
    cursor: pointer;
    transition: color 0.15s ease, background-color 0.15s ease;
}

.segmented button:hover {
    color: var(--fg);
}

.segmented button.on {
    background: var(--surface);
    color: var(--fg);
    box-shadow: var(--shadow-card);
}
</style>
