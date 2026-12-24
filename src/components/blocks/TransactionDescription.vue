<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Microblock, Base64 } from '@cmts-dev/carmentis-sdk-core'
import SelectButton from 'primevue/selectbutton'
import { minWidth } from '@/utils/minWidth'
import { routes } from '@/router/navigation'

const value = ref('Info')
const options = ref(['Info', 'Raw data'])
const props = defineProps(['index', 'tx'])

const tx = props.tx
const hash = ref<string>('')
const size = ref<number>(0)
onMounted(async () => {
    const serializedData = Base64.decodeBinary(tx);
    const mb = Microblock.loadFromSerializedMicroblock(serializedData);
    hash.value = mb.getHash().encode();
    size.value = serializedData.length;
})
</script>
<template>
    <div class="tx-head">
        <h5 class="tx-title"><span class="tx-index num">#{{ index + 1 }}</span> Microblock</h5>
        <div class="tx-actions">
            <SelectButton v-model="value" :options="options" :allow-empty="false" size="small" aria-label="Display" />
            <RouterLink v-if="hash" :to="routes.microblock(hash)" class="link-button">
                <span>Open<template v-if="minWidth(700)"> microblock</template></span><i class="pi pi-arrow-right" aria-hidden="true"></i>
            </RouterLink>
        </div>
    </div>
    <p v-if="value === 'Raw data'" class="mono raw">{{ tx }}</p>
    <div v-else class="tx-info">
        <div class="detail-section">
            <h4>Hash</h4>
            <p class="mono">{{ hash }}</p>
        </div>
        <div class="detail-section">
            <h4>Size</h4>
            <p class="num">{{ size }} bytes</p>
        </div>
    </div>
</template>

<style scoped>
.tx-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 12px;
}

.tx-title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
}

.tx-index {
    font: 500 0.75rem var(--font-mono);
    color: var(--fg-3);
}

.tx-actions {
    display: flex;
    align-items: center;
    gap: 8px;
}

.tx-info {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px 24px;
}

.raw {
    margin: 0;
    font-size: 0.75rem;
    max-height: 240px;
    overflow: auto;
}
</style>
