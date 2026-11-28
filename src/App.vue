<script setup lang="ts">
import Layout from './components/layout/Layout.vue'
import { onMounted, onBeforeUnmount } from 'vue'
import { useConfigurationStore } from '@/stores/configuration'

const config = useConfigurationStore()

onMounted(() => {
    config.startExchangeRatePolling()
})

onBeforeUnmount(() => {
    config.stopExchangeRatePolling()
})
</script>

<template>
  <Layout>
    <router-view />
  </Layout>
</template>
