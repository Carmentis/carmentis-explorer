<template>
    <Dialog
        v-model:visible="visible"
        modal
        dismissableMask
        :showHeader="false"
        position="top"
        :draggable="false"
        class="search-dialog"
        :style="{ width: '40rem' }"
        :breakpoints="{ '767px': '100vw' }"
        @show="onShow"
        @hide="search.reset()"
    >
        <div class="search-bar">
            <i class="pi pi-search" aria-hidden="true"></i>
            <input
                ref="input"
                v-model="search.query.value"
                type="search"
                class="search-input"
                placeholder="Hash, block height, name, public key…"
                aria-label="Search the blockchain"
                autocomplete="off"
                spellcheck="false"
                @input="onInput"
                @keydown.down.prevent="move(1)"
                @keydown.up.prevent="move(-1)"
                @keydown.enter.prevent="openActive"
            />
            <i v-if="search.searching.value" class="pi pi-spin pi-spinner searching" aria-label="Searching"></i>
            <button type="button" class="close" @click="visible = false">
                <span class="close-mobile">Cancel</span>
                <kbd class="close-desktop">Esc</kbd>
            </button>
        </div>

        <div class="search-body">
            <p v-if="!search.query.value.trim()" class="search-hint">
                Search for accounts, applications, organizations, nodes, virtual blockchains, microblocks,
                or blocks by height.
            </p>

            <p v-else-if="search.error.value && !search.searching.value" class="search-hint">
                {{ search.error.value }}
            </p>

            <template v-if="search.results.value.length > 0">
                <div class="results-title">
                    {{ search.results.value.length }} {{ search.results.value.length > 1 ? 'results' : 'result' }}
                </div>
                <ul class="results" role="listbox">
                    <li v-for="(result, index) in search.results.value" :key="result.type + result.id">
                        <RouterLink
                            :to="result.route"
                            class="result"
                            :class="{ active: index === activeIndex }"
                            role="option"
                            :aria-selected="index === activeIndex"
                            @click="visible = false"
                            @mouseenter="activeIndex = index"
                        >
                            <span class="type-badge" :class="result.badge">{{ result.type }}</span>
                            <span class="result-info">
                                <span class="result-value">{{ result.matchedFieldValue }}</span>
                                <span class="result-field">
                                    {{ result.matchedFieldName }} · <span class="mono">{{ shortenHash(result.id, 8, 6) }}</span>
                                </span>
                            </span>
                            <i class="pi pi-chevron-right" aria-hidden="true"></i>
                        </RouterLink>
                    </li>
                </ul>
            </template>
        </div>
    </Dialog>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import Dialog from 'primevue/dialog'
import { useSearch } from '@/composables/useSearch'
import { shortenHash } from '@/utils/shortenHash'

const visible = defineModel<boolean>('visible', { required: true })

const router = useRouter()
const search = useSearch()
const input = ref<HTMLInputElement | null>(null)
const activeIndex = ref(0)

watch(search.results, () => {
    activeIndex.value = 0
})

function onShow() {
    nextTick(() => input.value?.focus())
}

function onInput() {
    search.onInput()
}

function move(step: number) {
    const count = search.results.value.length
    if (count === 0) return
    activeIndex.value = (activeIndex.value + step + count) % count
}

function openActive() {
    const result = search.results.value[activeIndex.value]
    if (result) {
        visible.value = false
        router.push(result.route)
    }
}
</script>

<style>
/* not scoped: the dialog is teleported to <body>; the mask class beats PrimeVue's .p-dialog-top .p-dialog */
.p-dialog-mask .search-dialog.p-dialog {
    margin-top: 10vh;
    overflow: hidden;
    border: 1px solid var(--line);
    box-shadow: var(--shadow-pop);
}

.search-dialog .p-dialog-content {
    padding: 0;
}

@media (max-width: 767px) {
    .p-dialog-mask:has(.search-dialog) {
        padding: 0;
    }

    .p-dialog-mask .search-dialog.p-dialog {
        margin: 0;
        width: 100vw !important;
        max-width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        border-radius: 0;
        border: 0;
    }
}
</style>

<style scoped>
.search-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 56px;
    padding: 0 16px;
    border-bottom: 1px solid var(--line);
    color: var(--fg-3);
}

.search-input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    font: 500 16px var(--font-sans);
    color: var(--fg);
}

.search-input::-webkit-search-cancel-button {
    display: none;
}

.search-input::placeholder {
    color: var(--fg-3);
}

.searching {
    color: var(--accent);
}

.close {
    border: 0;
    background: none;
    cursor: pointer;
    padding: 4px;
}

kbd {
    font: 500 11px/1 var(--font-mono);
    padding: 4px 6px;
    border-radius: 6px;
    border: 1px solid var(--line-strong);
    background: var(--surface-muted);
    color: var(--fg-3);
}

.close-mobile {
    display: none;
    color: var(--accent);
    font: 600 14px var(--font-sans);
}

.search-body {
    max-height: 60vh;
    overflow-y: auto;
}

.search-hint {
    margin: 0;
    padding: 20px 16px;
    color: var(--fg-3);
    font-size: 13px;
}

.results-title {
    padding: 12px 16px 4px;
    font-size: 12px;
    font-weight: 500;
    color: var(--fg-3);
}

.results {
    margin: 0;
    padding: 4px 8px 8px;
}

.result {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 52px;
    padding: 8px 10px;
    border-radius: 10px;
    color: var(--fg-3);
}

.result:hover,
.result.active {
    background: var(--surface-muted);
    text-decoration: none;
    color: var(--fg-3);
}

.result-info {
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.result-value {
    color: var(--fg);
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.result-field {
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.result-field .mono {
    font-size: 11px;
}

.result .pi-chevron-right {
    font-size: 12px;
}

@media (max-width: 767px) {
    .close-mobile {
        display: inline;
    }

    .close-desktop {
        display: none;
    }

    .search-body {
        max-height: none;
    }

    .result {
        min-height: 56px;
    }
}
</style>
