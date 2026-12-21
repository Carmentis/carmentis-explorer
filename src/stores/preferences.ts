import { defineStore } from "pinia"
import { computed, ref, watchEffect } from "vue"
import { useStorage, usePreferredDark } from "@vueuse/core"

export type ThemeMode = "light" | "dark" | "system"

// Must match the key read by the inline script of index.html (applied before the first paint).
export const THEME_STORAGE_KEY = "carmentis-explorer-theme"

export const usePreferencesStore = defineStore("preferences", () => {
    const pageSize = ref(10)

    const theme = useStorage<ThemeMode>(THEME_STORAGE_KEY, "system")
    const prefersDark = usePreferredDark()
    const isDark = computed(() => theme.value === "dark" || (theme.value === "system" && prefersDark.value))

    watchEffect(() => {
        document.documentElement.classList.toggle("dark", isDark.value)
    })

    function toggleTheme() {
        theme.value = isDark.value ? "light" : "dark"
    }

    return { pageSize, theme, isDark, toggleTheme }
})
