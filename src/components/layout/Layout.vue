<template>
    <div class="layout">
        <a href="#main-content" class="skip-link">Skip to content</a>
        <AppHeader />
        <main id="main-content" class="main-content" tabindex="-1">
            <router-view :key="$route.fullPath" />
        </main>
        <footer class="app-footer">
            <span>Carmentis Explorer</span>
            <span class="indexer mono" :title="'Indexer: ' + apiUrl">{{ apiUrl }}</span>
        </footer>
        <ServiceUnavailable />
    </div>
</template>

<script setup lang="ts">
import AppHeader from './AppHeader.vue'
import ServiceUnavailable from './ServiceUnavailable.vue'
import { getApiBaseUrl } from '@/indexer-sdk/http-client/http-client'

const apiUrl = getApiBaseUrl()
</script>

<style scoped>
.layout {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: var(--page);
}

.main-content {
    flex: 1;
    width: 100%;
    max-width: var(--content-width);
    margin: 0 auto;
    padding: 28px 32px 48px;
    outline: none;
}

.app-footer {
    width: 100%;
    max-width: var(--content-width);
    margin: 0 auto;
    padding: 20px 32px 28px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px 16px;
    border-top: 1px solid var(--line);
    font-size: 12px;
    color: var(--fg-3);
}

.indexer {
    font-size: 11px;
}

.skip-link {
    position: absolute;
    left: 8px;
    top: -48px;
    z-index: 100;
    padding: 8px 12px;
    border-radius: 8px;
    background: var(--surface);
    border: 1px solid var(--line-strong);
}

.skip-link:focus {
    top: 8px;
}

@media (max-width: 1100px) {
    .main-content {
        padding: 24px 20px 40px;
    }

    .app-footer {
        padding: 16px 20px 24px;
    }
}

@media (max-width: 767px) {
    .main-content {
        padding: 16px 16px 32px;
    }

    .app-footer {
        padding: 16px;
    }
}
</style>
