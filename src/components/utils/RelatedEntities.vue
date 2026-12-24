<template>
    <section class="panel">
        <h2 class="panel-head">
            {{ title }} <span class="title-count">({{ items.length }}{{ hasMore ? '+' : '' }})</span>
        </h2>
        <ul class="related-list">
            <li v-for="item in items" :key="item.to" class="related-item">
                <div class="related-main">
                    <RouterLink :to="item.to" class="related-title">{{ item.title || '(unnamed)' }}</RouterLink>
                    <span v-if="item.subtitle" class="related-subtitle">{{ item.subtitle }}</span>
                </div>
                <span class="related-id mono" :title="item.id">{{ shortenHash(item.id, 6, 4) }}</span>
            </li>
        </ul>
        <p v-if="hasMore" class="related-more">Only the first {{ items.length }} are shown.</p>
    </section>
</template>

<script setup lang="ts">
import { shortenHash } from '@/utils/shortenHash'

export interface RelatedEntity {
    /** route of the entity page */
    to: string
    id: string
    title: string
    subtitle?: string
}

defineProps<{ title: string, items: RelatedEntity[], hasMore?: boolean }>()
</script>

<style scoped>
.related-list {
    margin: 0;
    padding: 0;
    list-style: none;
}

.related-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 12px 20px;
}

.related-item + .related-item {
    border-top: 1px solid var(--line);
}

.related-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.related-title {
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.related-subtitle {
    font-size: 0.8125rem;
    color: var(--fg-3);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.related-id {
    flex: none;
    font-size: 0.75rem;
    color: var(--fg-3);
}

.related-more {
    margin: 0;
    padding: 10px 20px;
    border-top: 1px solid var(--line);
    font-size: 0.8125rem;
    color: var(--fg-3);
}

@media (max-width: 480px) {
    .related-id {
        display: none;
    }
}
</style>
