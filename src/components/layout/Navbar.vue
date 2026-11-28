<template>
    <Toolbar class="navbar">
        <template #start>
            <div class="navbar-brand">
                <Button icon="pi pi-bars" text @click="toggleSidebar" aria-label="Toggle menu" class="menu-toggle" />
                <router-link to="/" class="logo">
                    <img src="/carmentis-logo-color.png" alt="Carmentis" class="logo-img" />
                    <span>Carmentis Explorer</span>
                </router-link>
            </div>
        </template>
        <template #end>
            <div class="currency-selector">
                <Select
                    v-model="selectedCurrency"
                    :options="currencies"
                    optionLabel="label"
                    optionValue="value"
                    size="small"
                    aria-label="Display currency"
                    :autoZIndex="true"
                    appendTo="self"
                />
            </div>
            <div class="navbar-info mr-2" :title="`1 EUR = ${eurToUsdRate} USD (${new Date(exchangeRateTimestamp * 1000).toLocaleTimeString('en-US')})`">
                <Tag :value="cmtsPrice" severity="secondary" class="api-url" />
            </div>
            <div class="navbar-info">
                <Tag :value="connection" severity="secondary" class="api-url" />
            </div>
        </template>
    </Toolbar>
</template>

<script setup lang="ts">
import { onMounted, ref, inject, computed } from 'vue'
import Toolbar from 'primevue/toolbar'
import Button from 'primevue/button'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import { getApiBaseUrl } from '@/indexer-sdk/http-client/http-client'
import * as api from "@/indexer-sdk/indexer-api";
import { useConfigurationStore } from '@/stores/configuration'
import { storeToRefs } from 'pinia'

const config = useConfigurationStore()
const { selectedCurrency, eurToUsdRate, exchangeRateTimestamp } = storeToRefs(config)
const currencies = [
    { label: 'EUR', value: 'EUR' },
    { label: 'USD', value: 'USD' },
]

const connection = ref("")
const toggleSidebar = inject<() => void>('toggleSidebar')

const cmtsPrice = computed(() => {
    const eurPrice = config.cmtsPrice;
    const useUsd = selectedCurrency.value === 'USD';

    if (useUsd && eurToUsdRate.value === null) return 'CMTS Price: …';

    const price = useUsd ? eurPrice * eurToUsdRate.value : eurPrice;

    return `CMTS Price: ${new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: selectedCurrency.value,
        currencyDisplay: 'narrowSymbol',
        minimumFractionDigits: 3,
        maximumFractionDigits: 3,
    }).format(price)}`
})

onMounted(async () => {
    const apiUrl = getApiBaseUrl();
    const chainInfo = await api.appControllerGetChain();
    connection.value = chainInfo.data.network + " @ " + apiUrl;
});
</script>

<style scoped>
.navbar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 100;
}

.navbar-brand {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);
}

.logo {
    font-size: var(--font-size-xl);
    font-weight: 600;
    color: var(--color-text-primary);
    text-decoration: none;
    transition: color var(--transition-base);
}

.logo:hover {
    color: var(--color-accent);
}

.navbar-info {
    display: flex;
    align-items: center;
    cursor: default;
}

.menu-toggle {
    display: none;
}

/* Mobile Styles */
@media (max-width: 768px) {
    .menu-toggle {
        display: inline-flex;
    }

    .logo {
        font-size: var(--font-size-lg);
    }

    .navbar-info {
        display: none;
    }
  }

/* Tablet Styles */
@media (min-width: 769px) and (max-width: 1024px) {
    .menu-toggle {
        display: inline-flex;
    }
}

.currency-selector {
    display: flex;
    align-items: center;
    margin-right: 0.75rem;
}

.currency-selector :deep(.p-select) {
    min-width: 4.5rem;
    min-height: 1.75rem;
    background: transparent;
}

.currency-selector :deep(.p-select-label) {
    padding: 0.2rem 0.4rem;
    font-size: 0.8rem;
}

.currency-selector :deep(.p-select-dropdown) {
    width: 1.5rem;
}
</style>
