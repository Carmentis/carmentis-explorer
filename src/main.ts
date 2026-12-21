import 'reflect-metadata'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import { CarmentisPreset } from '@/theme/carmentisPreset'
import { usePreferencesStore } from '@/stores/preferences'
import { setApiBaseUrl } from '@/indexer-sdk/http-client/http-client'

import App from './App.vue'
import router from './router'
import './assets/styles/main.css'
import 'primeicons/primeicons.css'

setApiBaseUrl(import.meta.env.VITE_INDEXER_URL)

const app = createApp(App)

app.use(createPinia())
// applies the persisted light/dark theme
usePreferencesStore()
app.use(router)
app.use(PrimeVue, {
    theme: {
        preset: CarmentisPreset,
        options: {
            darkModeSelector: '.dark',
        },
    },
})

app.mount('#app')
