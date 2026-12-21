<template>
    <div v-if="!serviceStatus.isAvailable" class="overlay" role="alertdialog" aria-modal="true">
        <div class="panel">
            <template v-if="serviceStatus.isMaintenance">
                <h1><i class="pi pi-wrench" aria-hidden="true"></i>Explorer maintenance</h1>
                <p>
                    The explorer is temporarily unavailable while its database is being rebuilt from the blockchain.
                    This maintenance is expected and service will resume automatically once reindexing is complete.
                </p>
                <div class="progress" role="progressbar" :aria-valuenow="progress" aria-valuemin="0" aria-valuemax="100">
                    <span :style="{ width: progress + '%' }"></span>
                </div>
                <p class="progress-label num">Estimated progress: {{ progress }} %</p>
            </template>
            <template v-else>
                <h1><i class="pi pi-exclamation-circle" aria-hidden="true"></i>Service unavailable</h1>
                <p>The explorer is temporarily unavailable. Service should resume shortly.</p>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useServiceStatusStore } from '@/stores/serviceStatus'

const serviceStatus = useServiceStatusStore()
const progress = computed(() => Math.round(serviceStatus.reindexingProgress * 100))
</script>

<style scoped>
.overlay {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    background: color-mix(in srgb, var(--page) 88%, transparent);
    backdrop-filter: blur(2px);
}

.panel {
    max-width: 32rem;
    padding: 28px;
    border-radius: var(--radius-card);
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: var(--shadow-pop);
}

h1 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.25rem;
    margin: 0 0 12px;
}

h1 .pi {
    font-size: 1.25rem;
    color: var(--accent);
}

p {
    margin: 0 0 12px;
}

.progress {
    height: 6px;
    border-radius: 999px;
    background: var(--surface-muted);
    overflow: hidden;
    margin: 16px 0 8px;
}

.progress span {
    display: block;
    height: 100%;
    background: var(--brand-green);
    transition: width 0.3s ease;
}

.progress-label {
    color: var(--fg-3);
    font-size: 13px;
    margin: 0;
}
</style>
