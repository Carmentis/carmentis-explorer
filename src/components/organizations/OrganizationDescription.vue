<template>
    <div class="page">
        <PageHeader
            :title="organization?.name || 'Organization'"
            :hash="orgHash"
            :crumbs="[{ label: 'Organizations', to: routes.organizations() }, { label: shortenHash(orgHash, 6, 4), mono: true }]"
        >
            <template #badge><span class="type-badge t-organization">Organization</span></template>
            <template #actions>
                <RouterLink :to="routes.virtualBlockchain(orgHash)" class="link-button">
                    <i class="pi pi-link" aria-hidden="true"></i>Virtual blockchain
                </RouterLink>
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading organization details...</p>
        </div>

        <div v-if="organization !== null && !loading">
            <div class="details-card">
                <div class="cards-grid">
                    <div class="detail-section">
                        <h3>Name</h3>
                        <p>{{ organization.name }}</p>
                    </div>
                    <div class="detail-section">
                        <h3>Localisation</h3>
                        <p>{{ organization.localisation }}</p>
                    </div>
                    <div class="detail-section">
                        <h3>Website</h3>
                        <p v-if="!organization.website">{{ 'No website provided' }}</p>
                        <a v-else :href="organization.website" target="_blank" rel="noopener noreferrer">{{ organization.website }} <i class="pi pi-external-link ext-icon" aria-hidden="true"></i></a>
                    </div>
                    <div class="detail-section">
                        <h3>Account</h3>
                        <p class="mono">
                            <RouterLink :to="routes.account(organization.accountId)" class="entity-link">{{ organization.accountId }}</RouterLink>
                        </p>
                    </div>
                </div>
            </div>
            <section v-if="certificates.length > 0" class="mt-6">
                <h3 class="certificates-title">Certificates ({{ certificates.length }})</h3>
                <div class="certificates-list">
                    <OrganizationCertificateCard
                        v-for="cert in certificates"
                        :key="`${cert.microblockHash}:${cert.sectionIndex}`"
                        :certificate="cert"
                    />
                </div>
            </section>
        </div>

        <p v-else-if="!loading" class="empty">Organization not found.</p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import * as api from "@/indexer-sdk/indexer-api"
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { shortenHash } from '@/utils/shortenHash'
import OrganizationCertificateCard from "./OrganizationCertificateCard.vue"
import {
    decodeOrganizationCertificate,
    type OrganizationCertificateView,
} from "@/utils/organizationCertificates"


const route = useRoute()
const orgHash = route.params.organizationId as string
const loading = ref(true)

const organization = ref<{
    hash: string
    name: string
    localisation: string
    website: string
    accountId: string
} | null>(null)

const certificates = ref<OrganizationCertificateView[]>([])

onMounted(async () => {
    try {
        const orgs = await api.appControllerGetOrganizations({ vb_id: orgHash });
        const org = orgs.data.items[0];
        const localisation = `${org.city} (${org.countryCode.toUpperCase()})`
        const website = org.website
        const accountId = org.accountId;
        const certs = await api.appControllerGetOrganizationCertificates({ vb_id: orgHash });

        certificates.value = await Promise.all(
            (certs?.data?.items ?? []).map(decodeOrganizationCertificate)
        );

        organization.value = {
            hash: orgHash,
            name: org.name,
            localisation,
            website,
            accountId,
        }
    } catch (error) {
        console.error('Error fetching organization:', error)
    } finally {
        loading.value = false
    }
})
</script>

<style scoped>
.certificates-title {
    margin-bottom: var(--spacing-md);
}

.certificates-list {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-md);
}
</style>
