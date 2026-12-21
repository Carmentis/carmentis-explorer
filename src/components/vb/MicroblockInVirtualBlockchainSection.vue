<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import {
    SectionLabel,
    SectionType,
    type Section,
    Microblock,
    CryptoEncoderFactory,
    Utils,
} from '@cmts-dev/carmentis-sdk-core'

const props = defineProps<{ serializedMb: Uint8Array; section: Section; sectionIndex: number }>()
const mb = Microblock.loadFromSerializedMicroblock(props.serializedMb)
const sections = mb.getAllSections()
const stringifiedSection = prettyStringify(sections[props.sectionIndex])

const showVerifyDialog = ref(false)
const publicKeyInput = ref('')
const verifying = ref(false)
const verificationResult = ref<{ success: boolean; message: string } | null>(null)

// compute the current signature index if applicable
const currentSignatureIndex = ref<number>(0)
for (const section of mb.getAllSections()) {
    if (section.type === SectionType.SIGNATURE) {
        currentSignatureIndex.value++
    }
}

function prettyStringify(section: Section): string {
    return JSON.stringify(section, prettify, 2)

    function prettify(key: string, value: any) {
        if (value instanceof Uint8Array) {
            return `(${value.length} bytes) ${Utils.binaryToHexa(value)}`
        }
        return value
    }
}

function verifySignature() {
    showVerifyDialog.value = true
    publicKeyInput.value = ''
    verificationResult.value = null
}

async function performVerification() {
    if (!publicKeyInput.value.trim()) {
        verificationResult.value = {
            success: false,
            message: 'Please enter a public key',
        }
        return
    }

    verifying.value = true
    verificationResult.value = null

    try {
        const encoder = CryptoEncoderFactory.defaultStringSignatureEncoder()
        const publicKey = await encoder.decodePublicKey(publicKeyInput.value.trim())
        const isValid = await mb.verify(publicKey, {
            includeGas: mb.getNumberOfSections() === props.sectionIndex + 1,
            verifiedSignatureIndex: currentSignatureIndex.value,
        })

        verificationResult.value = {
            success: isValid,
            message: isValid ? 'Signature is valid' : 'Signature verification failure.',
        }
    } catch (error) {
        console.error('Verification error:', error)
        verificationResult.value = {
            success: false,
            message: 'Invalid public key format or verification failed',
        }
    } finally {
        verifying.value = false
    }
}

function closeVerifyDialog() {
    showVerifyDialog.value = false
    publicKeyInput.value = ''
    verificationResult.value = null
}
</script>

<template>
    <div class="flex flex-row flex-wrap items-center justify-between gap-2 mb-2">
        <h5 class="section-title">
            <span class="section-index num">{{ String(sectionIndex).padStart(2, '0') }}</span>
            {{ SectionLabel.getSectionLabelFromSection(section) }}
        </h5>
        <Button
            v-if="section.type === SectionType.SIGNATURE"
            label="Verify signature"
            icon="pi pi-shield"
            severity="secondary"
            outlined
            size="small"
            @click="verifySignature"
        />
    </div>

    <pre class="section-content mono">{{ stringifiedSection }}</pre>

    <Dialog
        v-model:visible="showVerifyDialog"
        modal
        header="Verify microblock signature"
        :style="{ width: '40rem' }"
        :closable="true"
    >
        <template #header>
            <div class="flex items-center gap-2 text-lg font-semibold">
                <i class="pi pi-shield text-xl text-accent" aria-hidden="true"></i>
                <span>Verify microblock signature</span>
            </div>
        </template>

        <div class="flex flex-col gap-4">
            <p class="text-sm text-fg-3 m-0">
                Enter the public key to verify if this microblock was signed by the corresponding
                private key.
            </p>

            <div class="flex flex-col gap-2">
                <label for="publicKey" class="text-sm font-semibold text-fg"
                    >Public key</label
                >
                <InputText
                    id="publicKey"
                    v-model="publicKeyInput"
                    placeholder="Enter public key..."
                    class="w-full"
                    @keyup.enter="performVerification"
                    autofocus
                />
            </div>

            <Message
                v-if="verificationResult"
                :severity="verificationResult.success ? 'success' : 'error'"
                :closable="false"
            >
                {{ verificationResult.message }}
            </Message>
        </div>

        <template #footer>
            <div class="flex justify-end gap-2">
                <Button
                    label="Cancel"
                    severity="secondary"
                    @click="closeVerifyDialog"
                    :disabled="verifying"
                />
                <Button
                    label="Verify"
                    icon="pi pi-check"
                    @click="performVerification"
                    :loading="verifying"
                    :disabled="!publicKeyInput.trim()"
                />
            </div>
        </template>
    </Dialog>
</template>

<style scoped>
.section-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--fg);
    word-break: break-all;
}

.section-index {
    font: 500 0.75rem var(--font-mono);
    color: var(--fg-3);
}

.section-content {
    margin: 0;
    padding: 12px 14px;
    max-height: 420px;
    overflow: auto;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid var(--line);
    font-size: 0.75rem;
    line-height: 1.6;
    white-space: pre-wrap;
}
</style>
