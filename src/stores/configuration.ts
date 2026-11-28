import { defineStore } from "pinia"
import * as api from "@/indexer-sdk/indexer-api";

export const useConfigurationStore = defineStore("configuration", {
    state: () => ({
        cmtsPrice: 0.015,
        selectedCurrency: 'EUR' as 'EUR' | 'USD',
        eurToUsdRate: null as number | null,
        exchangeRateTimestamp: null as number | null,
        exchangeRateTimer: null as ReturnType<typeof setTimeout> | null,
    }),

    actions: {
        async fetchExchangeRate() {
            try {
                const response = await api.appControllerGetExchangeRate({ target_currency: 'USD' });
                this.eurToUsdRate = response.data.exchangeRate;
                this.exchangeRateTimestamp = response.data.retrievedAtInSeconds;
            } catch (error) {
                console.error('Unable to fetch exchange rate:', error);
            }
        },

        startExchangeRatePolling() {
            if (this.exchangeRateTimer !== null) return;

            const poll = async () => {
                await this.fetchExchangeRate();
                this.exchangeRateTimer = setTimeout(poll, 1 * 60 * 1000);
            };

            poll();
        },

        stopExchangeRatePolling() {
            if (this.exchangeRateTimer !== null) {
                clearTimeout(this.exchangeRateTimer);
                this.exchangeRateTimer = null;
            }
        },
    },
})
