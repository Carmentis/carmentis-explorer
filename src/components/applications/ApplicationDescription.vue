<template>
    <div class="page">
        <PageHeader
            :title="application?.name || 'Application'"
            :hash="appHash"
            :crumbs="[{ label: 'Applications', to: routes.applications() }, { label: shortenHash(appHash, 6, 4), mono: true }]"
        >
            <template #badge><span class="type-badge t-application">Application</span></template>
            <template #actions>
                <RouterLink :to="routes.virtualBlockchain(appHash)" class="link-button">
                    <i class="pi pi-link" aria-hidden="true"></i>Virtual blockchain
                </RouterLink>
            </template>
        </PageHeader>

        <div v-if="loading" class="loading">
            <div class="spinner"></div>
            <p>Loading application details...</p>
        </div>

        <div v-if="application && !loading" class="details-card">
            <div class="cards-grid">
                <div class="detail-section">
                    <h3>Name</h3>
                    <p>{{ application.name }}</p>
                </div>
                <div class="detail-section">
                    <h3>Description</h3>
                    <p>{{ application.description ?? 'No description provided' }}</p>
                </div>
                <div class="detail-section">
                    <h3>Website</h3>
                    <p v-if="!application.website">{{ 'No website provided' }}</p>
                    <a v-else :href="application.website" target="_blank" rel="noopener noreferrer">{{ application.website }} <i class="pi pi-external-link ext-icon" aria-hidden="true"></i></a>
                </div>
                <div class="detail-section">
                    <h3>Owner</h3>
                    <RouterLink :to="routes.organization(application.orgId)" class="entity-link">{{ application.orgName }}</RouterLink>
                </div>
            </div>
        </div>

        <p v-else-if="!loading" class="empty">Application not found.</p>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import * as api from "@/indexer-sdk/indexer-api";
import { routes } from '@/router/navigation'
import PageHeader from '@/components/utils/PageHeader.vue'
import { shortenHash } from '@/utils/shortenHash'

const route = useRoute()
const appHash = route.params.applicationId as string
const loading = ref(true)
const application = ref<{
    hash: string
    name: string
    description: string
    orgId: string
    orgName: string
    website: string
} | null>(null)

onMounted(async () => {
    try {
        const apps = await api.appControllerGetApplications({ vb_id: appHash });
        const app = apps.data.items[0];
        const orgs = await api.appControllerGetOrganizations({ vb_id: app.organizationId });
        const org = orgs.data.items[0];

        application.value = {
            hash: appHash,
            name: app.name,
            description: app.description,
            orgId: app.organizationId,
            orgName: org.name,
            website: org.website,
        }
    } catch (error) {
        console.error('Error fetching application:', error)
    } finally {
        loading.value = false
    }
})
</script>
