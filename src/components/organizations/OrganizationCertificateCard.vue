<template>
    <div class="details-card cert">
        <div class="cert__header">
            <div class="cert__title">
                <span class="pi" :class="isKeyAttestation ? 'pi-key' : 'pi-id-card'" aria-hidden="true" />
                <h3>{{ isKeyAttestation ? 'Key attestation' : 'Certificate' }}</h3>
                <Tag v-if="!isKeyAttestation" value="Legacy format" severity="secondary" />
            </div>
            <Tag :value="status.label" :severity="status.severity" :icon="status.icon" />
        </div>

        <p class="cert__origin">
            Published in
            <a
                class="cursor-pointer"
                @click.stop="navigation.microblockSection(certificate.microblockHash, certificate.sectionIndex)"
            >
                microblock #{{ certificate.microblockHeight }}, section {{ certificate.sectionIndex }}
            </a>
        </p>

        <p v-if="certificate.error" class="cert__error">
            <span class="pi pi-exclamation-triangle" aria-hidden="true" />
            This certificate could not be decoded: {{ certificate.error }}
        </p>

        <template v-else>
            <div v-if="isKeyAttestation" class="cert__fields">
                <div class="detail-section">
                    <h3>Attested key</h3>
                    <AbbreviatedValue :value="certificate.attestedKey!" :head="40" :tail="6" />
                </div>
                <div class="detail-section">
                    <h3>Validity</h3>
                    <p>{{ validityLabel }}</p>
                </div>
                <div v-if="certificate.issuedOn" class="detail-section">
                    <h3>Issued on</h3>
                    <p>{{ formatDate(certificate.issuedOn) }}</p>
                </div>
            </div>

            <div class="detail-section">
                <h3>Certificate chain</h3>
                <p v-if="certificate.chain.length === 0" class="cert__muted">No certificate chain provided.</p>
                <ol v-else class="chain">
                    <li v-for="(entry, ndx) in certificate.chain" :key="ndx" class="chain__item">
                        <div class="chain__head">
                            <span class="chain__name" :title="entry.subject">{{ entry.subjectName }}</span>
                            <Tag :value="roleOf(ndx, entry)" severity="secondary" class="chain__tag" />
                            <Tag
                                v-if="periodStatus(entry.notBefore, entry.notAfter) !== 'valid'"
                                :value="periodLabel(periodStatus(entry.notBefore, entry.notAfter))"
                                severity="warn"
                                class="chain__tag"
                            />
                        </div>
                        <p class="chain__line">
                            <span v-if="!entry.selfSigned">Issued by <span :title="entry.issuer">{{ entry.issuerName }}</span> · </span>
                            Valid {{ formatDateOnly(entry.notBefore) }} – {{ formatDateOnly(entry.notAfter) }}
                        </p>
                        <details class="chain__details">
                            <summary>Details</summary>
                            <dl>
                                <dt>Subject</dt>
                                <dd class="font-mono">{{ entry.subject }}</dd>
                                <dt>Issuer</dt>
                                <dd class="font-mono">{{ entry.issuer }}</dd>
                                <dt>Serial number</dt>
                                <dd><AbbreviatedValue :value="entry.serialNumber" /></dd>
                            </dl>
                        </details>
                    </li>
                </ol>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Tag from 'primevue/tag'
import AbbreviatedValue from '@/components/utils/AbbreviatedValue.vue'
import { useNavigation } from '@/router/navigation'
import { formatDate, formatDateOnly } from '@/utils/formatTime'
import type { OrganizationCertificateView, X509ChainEntry } from '@/utils/organizationCertificates'

const props = defineProps<{ certificate: OrganizationCertificateView }>()

const navigation = useNavigation()

const isKeyAttestation = computed(() => props.certificate.kind === 'key-attestation')

type PeriodStatus = 'valid' | 'expired' | 'not-yet-valid'

function periodStatus(notBefore?: Date | null, notAfter?: Date | null): PeriodStatus {
    const now = Date.now()
    if (notBefore && now < notBefore.getTime()) return 'not-yet-valid'
    if (notAfter && now > notAfter.getTime()) return 'expired'
    return 'valid'
}

function periodLabel(status: PeriodStatus) {
    return status === 'expired' ? 'Expired' : 'Not yet valid'
}

function roleOf(ndx: number, entry: X509ChainEntry) {
    const count = props.certificate.chain.length
    if (count === 1) return entry.selfSigned ? 'Self-signed' : 'Certificate'
    if (ndx === 0) return 'Leaf'
    if (ndx === count - 1) return entry.selfSigned ? 'Root' : 'Top of chain'
    return 'Intermediate'
}

const validityLabel = computed(() => {
    const { notBefore, expiresOn } = props.certificate
    if (notBefore && expiresOn) return `${formatDateOnly(notBefore)} – ${formatDateOnly(expiresOn)}`
    if (expiresOn) return `Until ${formatDateOnly(expiresOn)}`
    if (notBefore) return `From ${formatDateOnly(notBefore)}, no expiration`
    return 'No expiration'
})

type Severity = 'success' | 'warn' | 'danger' | 'secondary'

const status = computed<{ label: string; severity: Severity; icon: string }>(() => {
    const cert = props.certificate
    if (cert.error) {
        return { label: 'Unreadable', severity: 'danger', icon: 'pi pi-times-circle' }
    }
    if (cert.signatureValid === false) {
        return { label: 'Invalid signature', severity: 'danger', icon: 'pi pi-times-circle' }
    }
    // the attestation itself for the current format, the leaf certificate for the legacy one
    const period = isKeyAttestation.value
        ? periodStatus(cert.notBefore, cert.expiresOn)
        : periodStatus(cert.chain[0]?.notBefore, cert.chain[0]?.notAfter)
    if (period !== 'valid') {
        return { label: periodLabel(period), severity: 'warn', icon: 'pi pi-clock' }
    }
    if (cert.signatureValid === true) {
        return { label: 'Valid signature', severity: 'success', icon: 'pi pi-check-circle' }
    }
    return { label: 'Signature not verified', severity: 'secondary', icon: 'pi pi-info-circle' }
})
</script>

<style scoped>
.cert {
    gap: var(--spacing-md);
}

.cert__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--spacing-sm);
}

.cert__title {
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    color: var(--color-text-primary);
}

.cert__title h3 {
    margin: 0;
    font-size: var(--font-size-lg);
}

.cert__origin,
.cert__muted {
    margin: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-tertiary);
}

.cert__error {
    margin: 0;
    color: var(--color-error);
}

.cert__fields {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
    gap: var(--spacing-lg);
}

.cert__fields .detail-section:first-child {
    grid-column: 1 / -1;
}

/* Chain drawn as a vertical line linking each certificate to its issuer */
.chain {
    list-style: none;
    margin: 0;
    padding: 0;
}

.chain__item {
    position: relative;
    padding: 0 0 var(--spacing-md) var(--spacing-lg);
}

.chain__item::before {
    content: '';
    position: absolute;
    left: 0.25rem;
    top: 0.45rem;
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--color-accent);
}

.chain__item:not(:last-child)::after {
    content: '';
    position: absolute;
    left: calc(0.5rem - 1px);
    top: 1.1rem;
    bottom: 0;
    width: 2px;
    background: var(--color-border-light);
}

.chain__item:last-child {
    padding-bottom: 0;
}

.chain__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--spacing-sm);
}

.chain__name {
    font-weight: 600;
    color: var(--color-text-primary);
}

.chain__tag {
    font-size: var(--font-size-xs);
}

.chain__line {
    margin: var(--spacing-xs) 0 0;
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
}

.chain__details {
    margin-top: var(--spacing-xs);
    font-size: var(--font-size-sm);
}

.chain__details summary {
    cursor: pointer;
    color: var(--color-accent);
    width: fit-content;
}

.chain__details dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: var(--spacing-xs) var(--spacing-md);
    margin: var(--spacing-sm) 0 0;
}

.chain__details dt {
    color: var(--color-text-tertiary);
}

.chain__details dd {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
    color: var(--color-text-secondary);
}
</style>
