<template>
    <button
        type="button"
        class="copy-button"
        :class="{ copied }"
        :aria-label="copied ? 'Copied' : label"
        :title="copied ? 'Copied' : label"
        @click.stop="copy"
    >
        <i :class="copied ? 'pi pi-check' : 'pi pi-copy'" aria-hidden="true"></i>
    </button>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = withDefaults(defineProps<{ value: string, label?: string }>(), { label: 'Copy to clipboard' })

const copied = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

async function copy() {
    try {
        await navigator.clipboard.writeText(props.value)
        copied.value = true
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => (copied.value = false), 1500)
    } catch (error) {
        console.error('Unable to copy:', error)
    }
}
</script>

<style scoped>
.copy-button {
    flex: none;
    width: 26px;
    height: 26px;
    display: inline-grid;
    place-items: center;
    border-radius: 7px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--fg-3);
    cursor: pointer;
    vertical-align: middle;
    transition: color 0.15s ease, border-color 0.15s ease;
}

.copy-button .pi {
    font-size: 0.75rem;
}

.copy-button:hover {
    color: var(--fg);
    border-color: var(--line-strong);
}

.copy-button.copied {
    color: var(--accent);
    border-color: var(--accent-line);
}
</style>
