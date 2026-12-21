<template>
    <header class="page-head">
        <nav v-if="crumbs?.length" class="crumbs" aria-label="Breadcrumb">
            <template v-for="(crumb, index) in crumbs" :key="index">
                <RouterLink v-if="crumb.to" :to="crumb.to" :class="{ mono: crumb.mono }">{{ crumb.label }}</RouterLink>
                <span v-else :class="{ mono: crumb.mono }" aria-current="page">{{ crumb.label }}</span>
                <i v-if="index < crumbs.length - 1" class="pi pi-chevron-right" aria-hidden="true"></i>
            </template>
        </nav>

        <div class="head-row">
            <div class="head-main">
                <div class="title-row">
                    <h1>{{ title }}</h1>
                    <slot name="badge" />
                </div>
                <div v-if="hash" class="hash-line">
                    <span class="mono">{{ hash }}</span>
                    <CopyButton :value="hash" />
                </div>
                <p v-else-if="subtitle" class="subtitle">{{ subtitle }}</p>
            </div>
            <div v-if="$slots.actions" class="head-actions">
                <slot name="actions" />
            </div>
        </div>
    </header>
</template>

<script setup lang="ts">
import CopyButton from './CopyButton.vue'

export interface Crumb {
    label: string
    to?: string
    mono?: boolean
}

defineProps<{
    title: string
    /** identifier displayed under the title, with a copy button */
    hash?: string
    subtitle?: string
    crumbs?: Crumb[]
}>()
</script>

<style scoped>
.page-head {
    margin-bottom: 20px;
}

.head-row {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px 20px;
}

.head-main {
    min-width: 0;
    flex: 1 1 420px;
}

.title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
}

.title-row h1 {
    margin: 0;
}

.hash-line {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 8px;
    color: var(--fg-2);
}

.hash-line .mono {
    font-size: 12.5px;
    min-width: 0;
}

.subtitle {
    margin: 4px 0 0;
    color: var(--fg-3);
}

.head-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}

.crumbs .mono {
    font-size: 12px;
    word-break: normal;
}

@media (max-width: 767px) {
    .head-main {
        flex-basis: 100%;
    }
}
</style>
