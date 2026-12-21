<template>
    <div class="kpi">
        <div class="kpi-label">{{ label }}</div>
        <div class="kpi-value num">
            <Skeleton v-if="loading" width="60%" height="1.6rem" />
            <slot v-else />
        </div>
        <div v-if="$slots.hint && !loading" class="kpi-hint num"><slot name="hint" /></div>
        <slot name="extra" />
    </div>
</template>

<script setup lang="ts">
import Skeleton from 'primevue/skeleton'

defineProps<{ label: string, loading?: boolean }>()
</script>

<style scoped>
.kpi {
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 14px;
    padding: 14px 16px;
    box-shadow: var(--shadow-card);
}

.kpi-label {
    font-size: 12px;
    color: var(--fg-3);
    font-weight: 500;
}

.kpi-value {
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin-top: 4px;
    min-height: 1.6rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.kpi-value :deep(small) {
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-3);
    letter-spacing: 0;
}

.kpi-hint {
    font-size: 12px;
    color: var(--fg-3);
    margin-top: 2px;
}

@media (max-width: 767px) {
    .kpi {
        padding: 12px 14px;
        border-radius: 12px;
    }

    .kpi-value {
        font-size: 19px;
    }
}
</style>
