<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import Button from 'primevue/button';

const props = withDefaults(
    defineProps<{
        value: string;
        head?: number;
        tail?: number;
    }>(),
    { head: 32, tail: 4 },
);

const FEEDBACK_MS = 2000;

// Abbreviate only if it actually makes the string shorter ('⋯' costs one character)
const abbreviated = computed(() => props.value.length > props.head + props.tail + 1);

const display = computed(() => {
    const { value, head, tail } = props;
    // Not slice(-tail): slice(-0) would return the whole string
    return abbreviated.value
        ? `${value.slice(0, head)}⋯${value.slice(value.length - tail)}`
        : value;
});

const status = ref<'copied' | 'failed'>('copied');
const open = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const idleLabel = computed(() => (abbreviated.value ? 'Copy full value' : 'Copy'));

// 'status' is kept while closing, so the text does not change during the animation
const feedbackLabel = computed(() =>
    status.value === 'failed' ? 'Copy failed' : 'Value copied to the clipboard',
);

const icon = computed(() => {
    if (!open.value) return 'pi-clipboard';
    return status.value === 'failed' ? 'pi-times' : 'pi-check';
});

const severity = computed(() => {
    if (!open.value) return 'secondary';
    return status.value === 'failed' ? 'danger' : 'success';
});

function reset() {
    clearTimeout(timer);
    open.value = false;
}

async function copy() {
    clearTimeout(timer);
    try {
        // Requires a secure context (https, localhost or a desktop webview)
        await navigator.clipboard.writeText(props.value);
        status.value = 'copied';
    } catch {
        status.value = 'failed';
    }
    open.value = true;
    clearTimeout(timer);
    timer = setTimeout(reset, FEEDBACK_MS);
}

// The instance may be reused for another value (v-for, pagination...)
watch(() => props.value, reset);
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
    <span class="copyable">
        <span class="copyable__value">{{ display }}</span>
        <!-- The slot reserves the icon-only width: expanding the button moves nothing around -->
        <span class="copyable__slot">
            <Button
                type="button"
                class="copyable__btn"
                :class="{ 'copyable__btn--open': open }"
                :severity="severity"
                :outlined="!open"
                :aria-label="idleLabel"
                :title="idleLabel"
                @click.stop="copy"
            >
                <span class="pi copyable__icon" :class="icon" aria-hidden="true" />
                <span class="copyable__reveal" aria-hidden="true">
                    <span class="copyable__clip">
                        <span class="copyable__text">{{ feedbackLabel }}</span>
                    </span>
                </span>
            </Button>
        </span>
        <span class="copyable__sr" aria-live="polite">{{ open ? feedbackLabel : '' }}</span>
    </span>
</template>

<style scoped>
/* Every inheritable text property is set explicitly: nothing leaks from the container */
.copyable {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    max-width: 100%;
    vertical-align: middle;
    font-size: 0.875rem;
    font-weight: 400;
    font-style: normal;
    line-height: 1.25rem;
    letter-spacing: normal;
    word-spacing: normal;
    text-transform: none;
    text-indent: 0;
    text-align: left;
    white-space: nowrap;
}

.copyable__value {
    min-width: 0;
    padding: 0.375rem 0.5rem;
    border-radius: 6px;
    font-family: var(--font-mono);
    font-size: 0.8125rem;
    font-variant-ligatures: none;
    font-feature-settings: "zero";
    color: var(--fg);
    background: var(--surface-muted);
    border: 1px solid var(--line);
    /* Only matters if head/tail are large */
    white-space: normal;
    overflow-wrap: anywhere;
}

.copyable__slot {
    position: relative;
    flex-shrink: 0;
    width: 1.75rem;
    height: 1.75rem;
}

/* Two classes to win over PrimeVue's own .p-button rules */
.copyable .copyable__btn {
    position: absolute;
    top: 0;
    left: 0;
    justify-content: flex-start;
    width: max-content;
    min-width: 1.75rem;
    height: 1.75rem;
    padding: 0 calc(0.5rem - 1px); /* 1px border on each side */
    gap: 0;
    font-family: var(--font-sans);
    font-size: inherit;
    font-weight: 500;
    line-height: inherit;
}

/* Drawn above the neighbouring content while expanded or closing */
.copyable .copyable__btn--open,
.copyable .copyable__btn:hover {
    z-index: 10;
}

.copyable__icon {
    flex-shrink: 0;
    width: 1rem;
    font-size: 0.8125rem;
}

/* 0fr -> 1fr animates to the natural width of the text */
.copyable__reveal {
    display: grid;
    grid-template-columns: 0fr;
    transition: grid-template-columns 0.25s ease;
}

.copyable__btn--open .copyable__reveal {
    grid-template-columns: 1fr;
}

.copyable__clip {
    min-width: 0;
    overflow: hidden;
}

.copyable__text {
    display: block;
    padding-left: 0.5rem;
    white-space: nowrap;
}

/* Visible to screen readers only */
.copyable__sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
    .copyable__reveal {
        transition: none;
    }
}
</style>