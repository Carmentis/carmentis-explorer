<template>
    <Drawer v-model:visible="visible" position="right" class="mobile-menu" :showCloseIcon="false" :blockScroll="true">
        <template #container="{ closeCallback }">
            <div class="menu-head">
                <span class="menu-title">Menu</span>
                <button type="button" class="icon-button" aria-label="Close menu" @click="closeCallback">
                    <i class="pi pi-times" aria-hidden="true"></i>
                </button>
            </div>

            <nav class="menu-nav" aria-label="Main">
                <RouterLink
                    v-for="item in MENU_ITEMS"
                    :key="item.path"
                    :to="item.path!"
                    class="menu-item"
                    :class="{ active: isActiveSection(route.path, item.path!) }"
                    :aria-current="isActiveSection(route.path, item.path!) ? 'page' : undefined"
                    @click="closeCallback"
                >
                    <i :class="item.icon" aria-hidden="true"></i>
                    {{ item.label }}
                </RouterLink>
                <a
                    v-for="item in EXTERNAL_MENU_ITEMS"
                    :key="item.external"
                    :href="item.external"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="menu-item external"
                >
                    <i :class="item.icon" aria-hidden="true"></i>
                    {{ item.label }}
                    <i class="pi pi-external-link ext" aria-hidden="true"></i>
                </a>
            </nav>

            <div class="menu-settings">
                <div class="setting">
                    <span>CMTS price</span>
                    <strong class="num" :title="priceTooltip">{{ price }}</strong>
                </div>
                <div class="setting">
                    <span>Currency</span>
                    <SegmentedControl v-model="selectedCurrency" :options="CURRENCIES" label="Display currency" />
                </div>
                <div class="setting">
                    <span>Theme</span>
                    <SegmentedControl v-model="preferences.theme" :options="THEMES" label="Theme" />
                </div>
                <div v-if="network" class="network">{{ network }}</div>
            </div>
        </template>
    </Drawer>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import Drawer from 'primevue/drawer'
import SegmentedControl from '@/components/utils/SegmentedControl.vue'
import { MENU_ITEMS, EXTERNAL_MENU_ITEMS, isActiveSection } from '@/router/menu'
import { usePreferencesStore, type ThemeMode } from '@/stores/preferences'
import { useCmtsPrice } from '@/composables/useCmtsPrice'

defineProps<{ network: string }>()
const visible = defineModel<boolean>('visible', { required: true })

const route = useRoute()
const preferences = usePreferencesStore()
const { price, tooltip: priceTooltip, selectedCurrency } = useCmtsPrice()

const CURRENCIES: { label: string, value: 'EUR' | 'USD' }[] = [
    { label: 'EUR', value: 'EUR' },
    { label: 'USD', value: 'USD' },
]

const THEMES: { label: string, value: ThemeMode }[] = [
    { label: 'Light', value: 'light' },
    { label: 'Dark', value: 'dark' },
    { label: 'System', value: 'system' },
]
</script>

<style>
/* not scoped: the drawer is teleported to <body> */
.mobile-menu.p-drawer {
    width: min(86vw, 340px);
    display: flex;
    flex-direction: column;
    background: var(--surface);
    border-left: 1px solid var(--line);
}
</style>

<style scoped>
.menu-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 56px;
    padding: 0 12px 0 20px;
    border-bottom: 1px solid var(--line);
}

.menu-title {
    font-weight: 600;
    font-size: 15px;
}

.icon-button {
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--fg-2);
    cursor: pointer;
}

.menu-nav {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    overflow-y: auto;
}

.menu-item {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 46px;
    padding: 0 12px;
    border-radius: 10px;
    color: var(--fg-2);
    font-weight: 500;
    font-size: 15px;
}

.menu-item:hover {
    background: var(--surface-muted);
    color: var(--fg);
    text-decoration: none;
}

.menu-item .pi {
    font-size: 1rem;
    width: 18px;
    text-align: center;
}

.menu-item.active {
    background: var(--accent-soft);
    color: var(--accent);
    font-weight: 600;
}

.menu-item.external {
    color: var(--fg-3);
}

.menu-item .ext {
    margin-left: auto;
    font-size: 0.75rem;
}

.menu-settings {
    margin-top: auto;
    border-top: 1px solid var(--line);
    padding: 14px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.setting {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--fg-2);
}

.network {
    font: 500 11px var(--font-mono);
    color: var(--fg-3);
    word-break: break-all;
}
</style>
