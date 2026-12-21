<template>
    <header class="app-header">
        <div class="bar main-bar">
            <RouterLink to="/" class="brand" aria-label="Carmentis Explorer: home">
                <BrandLogo :size="30" />
                <span class="brand-name">Carmentis <b>Explorer</b></span>
            </RouterLink>
            <span v-if="networkName" class="network-badge" :title="apiUrl">{{ networkName }}</span>

            <button type="button" class="search-trigger" aria-label="Search" @click="searchOpen = true">
                <i class="pi pi-search" aria-hidden="true"></i>
                <span class="search-placeholder">Search by hash, block height, name or public key</span>
                <kbd>{{ shortcutLabel }}</kbd>
            </button>

            <div class="tools">
                <span class="price" :title="priceTooltip">CMTS <strong class="num">{{ price }}</strong></span>
                <SegmentedControl
                    v-model="selectedCurrency"
                    :options="CURRENCIES"
                    label="Display currency"
                    class="currency"
                />
                <button
                    type="button"
                    class="icon-button theme-toggle"
                    :aria-label="preferences.isDark ? 'Switch to light theme' : 'Switch to dark theme'"
                    :title="preferences.isDark ? 'Light theme' : 'Dark theme'"
                    @click="preferences.toggleTheme()"
                >
                    <i :class="preferences.isDark ? 'pi pi-sun' : 'pi pi-moon'" aria-hidden="true"></i>
                </button>
                <button type="button" class="icon-button mobile-only" aria-label="Search" @click="searchOpen = true">
                    <i class="pi pi-search" aria-hidden="true"></i>
                </button>
                <button
                    type="button"
                    class="icon-button mobile-only"
                    aria-label="Open menu"
                    :aria-expanded="menuOpen"
                    @click="menuOpen = true"
                >
                    <i class="pi pi-bars" aria-hidden="true"></i>
                </button>
            </div>
        </div>

        <nav class="tabs" aria-label="Main">
            <div ref="tabsBar" class="bar tabs-bar">
                <RouterLink
                    v-for="item in MENU_ITEMS"
                    :key="item.path"
                    :to="item.path!"
                    class="tab"
                    :class="{ active: isActiveSection(route.path, item.path!) }"
                    :aria-current="isActiveSection(route.path, item.path!) ? 'page' : undefined"
                >
                    {{ item.label }}
                </RouterLink>
                <span class="spacer"></span>
                <a
                    v-for="item in EXTERNAL_MENU_ITEMS"
                    :key="item.external"
                    :href="item.external"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="tab external"
                >
                    {{ item.label }} <i class="pi pi-external-link" aria-hidden="true"></i>
                </a>
            </div>
        </nav>
    </header>

    <SearchDialog v-model:visible="searchOpen" />
    <MobileMenu v-model:visible="menuOpen" :network="networkLabel" />
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { onKeyStroke } from '@vueuse/core'
import BrandLogo from './BrandLogo.vue'
import SearchDialog from './SearchDialog.vue'
import MobileMenu from './MobileMenu.vue'
import SegmentedControl from '@/components/utils/SegmentedControl.vue'
import { MENU_ITEMS, EXTERNAL_MENU_ITEMS, isActiveSection } from '@/router/menu'
import { usePreferencesStore } from '@/stores/preferences'
import { useCmtsPrice } from '@/composables/useCmtsPrice'
import { getApiBaseUrl } from '@/indexer-sdk/http-client/http-client'
import * as api from '@/indexer-sdk/indexer-api'

const CURRENCIES: { label: string, value: 'EUR' | 'USD' }[] = [
    { label: 'EUR', value: 'EUR' },
    { label: 'USD', value: 'USD' },
]

const route = useRoute()
const preferences = usePreferencesStore()
const { price, tooltip: priceTooltip, selectedCurrency } = useCmtsPrice()

const searchOpen = ref(false)
const menuOpen = ref(false)
const networkName = ref('')
const apiUrl = getApiBaseUrl()
const networkLabel = computed(() => (networkName.value ? `${networkName.value} @ ${apiUrl}` : apiUrl))

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const shortcutLabel = isMac ? '⌘ K' : 'Ctrl K'

function isTyping(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    return !!target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

onKeyStroke((event) => {
    const ctrlK = event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)
    const slash = event.key === '/' && !isTyping(event)
    if (ctrlK || slash) {
        event.preventDefault()
        searchOpen.value = true
    }
})

// keeps the active tab visible when the tab bar scrolls horizontally (tablets)
const tabsBar = ref<HTMLElement | null>(null)
watch(
    () => route.path,
    async () => {
        await nextTick()
        tabsBar.value?.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    },
)

onMounted(async () => {
    try {
        const chainInfo = await api.appControllerGetChain()
        networkName.value = chainInfo.data.network
    } catch {
        networkName.value = ''
    }
})
</script>

<style scoped>
.app-header {
    position: sticky;
    top: 0;
    z-index: 40;
    background: var(--surface);
    border-bottom: 1px solid var(--line);
}

.bar {
    max-width: var(--content-width);
    margin: 0 auto;
    padding: 0 32px;
    display: flex;
    align-items: center;
}

.main-bar {
    height: var(--header-height);
    gap: 16px;
}

.brand {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--fg);
    font-weight: 600;
    font-size: 16px;
    letter-spacing: -0.01em;
    white-space: nowrap;
}

.brand:hover {
    color: var(--fg);
    text-decoration: none;
}

.brand b {
    font-weight: 700;
}

.network-badge {
    font: 600 11px/1 var(--font-mono);
    letter-spacing: 0.06em;
    text-transform: uppercase;
    padding: 4px 8px;
    border-radius: 999px;
    color: var(--accent);
    background: var(--accent-soft);
    border: 1px solid var(--accent-line);
    white-space: nowrap;
    cursor: default;
}

.search-trigger {
    flex: 1;
    min-width: 0;
    max-width: 560px;
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 40px;
    padding: 0 12px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-control);
    background: var(--surface-muted);
    color: var(--fg-3);
    font: inherit;
    cursor: text;
    transition: border-color 0.15s ease;
}

.search-trigger:hover {
    border-color: var(--accent-line);
}

.search-placeholder {
    flex: 1;
    text-align: left;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

kbd {
    font: 500 11px/1 var(--font-mono);
    padding: 4px 6px;
    border-radius: 6px;
    border: 1px solid var(--line-strong);
    background: var(--surface);
    color: var(--fg-3);
    white-space: nowrap;
}

.tools {
    display: flex;
    align-items: center;
    gap: 8px;
}

.price {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    border: 1px solid var(--line);
    font-size: 13px;
    color: var(--fg-2);
    white-space: nowrap;
    cursor: default;
}

.icon-button {
    width: 34px;
    height: 34px;
    display: grid;
    place-items: center;
    border-radius: 9px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--fg-2);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
}

.icon-button:hover {
    background: var(--surface-muted);
    color: var(--fg);
}

.mobile-only {
    display: none;
}

/* ---------- tabs ---------- */
.tabs {
    border-top: 1px solid var(--line);
}

.tabs-bar {
    height: var(--tabs-height);
    gap: 4px;
}

.tab {
    position: relative;
    display: flex;
    align-items: center;
    gap: 6px;
    height: var(--tabs-height);
    padding: 0 12px;
    color: var(--fg-2);
    font-weight: 500;
    white-space: nowrap;
}

.tab:hover {
    color: var(--fg);
    text-decoration: none;
}

.tab.active {
    color: var(--fg);
    font-weight: 600;
}

.tab.active::after {
    content: '';
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: -1px;
    height: 2px;
    border-radius: 2px;
    background: var(--brand-green);
}

.tab.external {
    color: var(--fg-3);
}

.tab.external .pi {
    font-size: 0.7rem;
}

.spacer {
    flex: 1;
}

/* ---------- tablet: tabs scroll horizontally ---------- */
@media (max-width: 1100px) {
    .bar {
        padding: 0 20px;
    }

    .price {
        display: none;
    }

    .tabs-bar {
        overflow-x: auto;
        scrollbar-width: none;
        mask-image: linear-gradient(90deg, #000 calc(100% - 40px), transparent);
    }

    .tabs-bar::-webkit-scrollbar {
        display: none;
    }
}

/* ---------- phone: compact header, menu sheet, full-screen search ---------- */
@media (max-width: 767px) {
    .bar {
        padding: 0 12px 0 16px;
    }

    .main-bar {
        height: 56px;
        gap: 10px;
    }

    .brand-name {
        font-size: 15px;
    }

    .search-trigger,
    .currency,
    .theme-toggle,
    .tabs {
        display: none;
    }

    .tools {
        margin-left: auto;
    }

    .mobile-only {
        display: grid;
    }

    .icon-button {
        width: 40px;
        height: 40px;
        border-radius: 10px;
    }
}

/* the network is shown at the bottom of the menu sheet instead */
@media (max-width: 479px) {
    .network-badge {
        display: none;
    }
}
</style>
