<template>
    <!-- Carmentis logo: the navy parts turn white in dark mode (--logo-navy) -->
    <svg :width="size * 22 / 34" :height="size" viewBox="0 0 22 34" aria-hidden="true" focusable="false">
        <path d="M9.85 16.84 4.24 22.45.97 19.19a3.4 3.4 0 0 1 0-4.7l3.27-3.26 5.61 5.61Z" fill="var(--logo-navy)" />
        <path d="m15.46 22.45-5.61 5.61 5.61 5.62 5.62-5.62-5.62-5.61Z" fill="var(--logo-navy)" />
        <path d="M18.73 14.49a3.4 3.4 0 0 1 0 4.7l-3.26 3.26-5.62 5.61-5.61-5.61 5.61-5.61-5.61-5.61 5.61-5.62 5.62 5.62 3.26 3.26Z" fill="var(--brand-green)" />
        <path d="M15.47 0 9.85 5.61l5.62 5.61 5.61-5.61L15.47 0Z" fill="var(--logo-navy)" />
    </svg>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 30 })
</script>
