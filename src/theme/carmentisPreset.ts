import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/**
 * Aura with the Carmentis brand colors (logo: navy #0A043C and green #06B57B).
 * - primary: emerald, like carmentis-desk. The light primary is emerald-700 so that white
 *   labels reach WCAG AA; the dark primary is emerald-400 with dark labels.
 * - surfaces: neutral greys tinted with the logo navy; the dark scheme is navy based.
 */
export const CarmentisPreset = definePreset(Aura, {
    semantic: {
        primary: {
            50: '{emerald.50}',
            100: '{emerald.100}',
            200: '{emerald.200}',
            300: '{emerald.300}',
            400: '{emerald.400}',
            500: '{emerald.500}',
            600: '{emerald.600}',
            700: '{emerald.700}',
            800: '{emerald.800}',
            900: '{emerald.900}',
            950: '{emerald.950}',
        },
        colorScheme: {
            light: {
                surface: {
                    0: '#ffffff',
                    50: '#f6f7fb',
                    100: '#f1f2f8',
                    200: '#e4e5ef',
                    300: '#d3d4e3',
                    400: '#a9a7c2',
                    500: '#77759a',
                    600: '#5c5980',
                    700: '#4a4770',
                    800: '#2a2659',
                    900: '#16123f',
                    950: '#0a043c',
                },
                primary: {
                    color: '{emerald.700}',
                    contrastColor: '#ffffff',
                    hoverColor: '{emerald.800}',
                    activeColor: '{emerald.900}',
                },
                text: {
                    color: '#0a043c',
                    hoverColor: '#0a043c',
                    mutedColor: '#5c5980',
                    hoverMutedColor: '#4a4770',
                },
            },
            dark: {
                surface: {
                    0: '#ffffff',
                    50: '#eeedfb',
                    100: '#d9d7ee',
                    200: '#b2afd3',
                    300: '#8f8cb9',
                    400: '#7e7ba6',
                    500: '#5a5689',
                    600: '#3a356d',
                    700: '#312c63',
                    800: '#231f4d',
                    900: '#0f0c2e',
                    950: '#07051e',
                },
                primary: {
                    color: '{emerald.400}',
                    contrastColor: '#052e1f',
                    hoverColor: '{emerald.300}',
                    activeColor: '{emerald.200}',
                },
                text: {
                    color: '#eeedfb',
                    hoverColor: '#ffffff',
                    mutedColor: '#9d9ac2',
                    hoverMutedColor: '#b2afd3',
                },
            },
        },
    },
})
