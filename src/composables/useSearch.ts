import { ref } from 'vue'
import * as api from '@/indexer-sdk/indexer-api'
import { AppControllerSearchType } from '@/indexer-sdk/model/appControllerSearchType'
import { routes } from '@/router/navigation'

export interface SearchResult {
    type: string
    /** CSS class of the type badge */
    badge: string
    id: string
    route: string
    matchedFieldName: string
    matchedFieldValue: string
}

const RESULT_TYPES: Record<string, { type: string, badge: string, route: (id: string) => string }> = {
    [AppControllerSearchType.account]: { type: 'Account', badge: 't-account', route: routes.account },
    [AppControllerSearchType.application]: { type: 'Application', badge: 't-application', route: routes.application },
    [AppControllerSearchType.block]: { type: 'Block', badge: '', route: (id) => routes.blockByHeight(Number(id)) },
    [AppControllerSearchType.microblock]: { type: 'Microblock', badge: '', route: routes.microblock },
    [AppControllerSearchType.node]: { type: 'Node', badge: 't-node', route: routes.node },
    [AppControllerSearchType.organization]: { type: 'Organization', badge: 't-organization', route: routes.organization },
    [AppControllerSearchType.vb]: { type: 'Virtual blockchain', badge: '', route: routes.virtualBlockchain },
}

const DEBOUNCE_MS = 300

/**
 * Debounced search on the indexer: call onInput() whenever the query changes.
 */
export function useSearch() {
    const query = ref('')
    const searching = ref(false)
    const error = ref('')
    const results = ref<SearchResult[]>([])
    let timer: ReturnType<typeof setTimeout> | null = null
    // only the answer to the latest request is displayed
    let requestId = 0

    function cancelPending() {
        if (timer) {
            clearTimeout(timer)
            timer = null
        }
    }

    function reset() {
        cancelPending()
        requestId++
        query.value = ''
        error.value = ''
        results.value = []
        searching.value = false
    }

    function onInput() {
        cancelPending()
        if (!query.value.trim()) {
            requestId++
            results.value = []
            error.value = ''
            searching.value = false
            return
        }
        timer = setTimeout(perform, DEBOUNCE_MS)
    }

    async function perform() {
        const q = query.value.trim()
        if (!q) return

        const id = ++requestId
        searching.value = true
        error.value = ''

        try {
            const response = await api.appControllerSearch({ q, type: 'all' })
            if (id !== requestId) return

            results.value = response.data.items.flatMap((item) => {
                const def = RESULT_TYPES[item.type]
                if (!def) return []
                return [{
                    type: def.type,
                    badge: def.badge,
                    id: item.id,
                    route: def.route(item.id),
                    matchedFieldName: item.matchedFieldName,
                    matchedFieldValue: item.matchedFieldValue,
                }]
            })
            if (results.value.length === 0) {
                error.value = 'No results found'
            }
        } catch {
            if (id !== requestId) return
            results.value = []
            error.value = 'Search is unavailable, please try again'
        } finally {
            if (id === requestId) {
                searching.value = false
            }
        }
    }

    return { query, searching, error, results, onInput, reset }
}
