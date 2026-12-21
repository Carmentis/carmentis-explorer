import { useRouter } from "vue-router"

/**
 * Paths of the explorer pages. Use them with <RouterLink :to="routes.x(id)"> so that links get a real
 * href (middle-click, open in a new tab, copy link address).
 */
export const routes = {
    home: () => `/`,
    stats: () => `/stats`,
    organizations: () => `/organizations`,
    organization: (id: string) => `/organizations/${id}`,
    nodes: () => `/nodes`,
    validators: () => `/nodes/validators`,
    node: (id: string) => `/nodes/${id}`,
    blockByHeight: (height: number) => `/block/height/${height}`,
    blockByHash: (hash: string) => `/block/hash/${hash}`,
    accounts: () => `/accounts`,
    account: (id: string) => `/accounts/${id}`,
    accountHistory: (id: string) => `/account-history/${id}`,
    accountHistoryHeight: (id: string, height: number) => `/account-history/${id}/${height}`,
    applications: () => `/applications`,
    application: (id: string) => `/applications/${id}`,
    virtualBlockchains: () => `/vb`,
    virtualBlockchain: (id: string) => `/vb/${id}`,
    microblock: (id: string) => `/vb/mb/${id}`,
    microblockSection: (id: string, index: number) => `/vb/mb/${id}/${index}`,
}

/**
 * Programmatic navigation, for the cases where a link cannot be used (e.g. a click anywhere on a table
 * row). The row should still contain a <RouterLink> to the same page.
 */
export function useNavigation() {
    const router = useRouter()

    const nav = {
        route: (route: string | object) => router.push(route),

        organization: (id: string) => nav.route(routes.organization(id)),
        node: (id: string) => nav.route(routes.node(id)),
        nodes: () => nav.route(routes.nodes()),
        validators: () => nav.route(routes.validators()),
        blockByHeight: (height: number) => nav.route(routes.blockByHeight(height)),
        blockByHash: (hash: string) => nav.route(routes.blockByHash(hash)),
        account: (id: string) => nav.route(routes.account(id)),
        accountHistory: (id: string) => nav.route(routes.accountHistory(id)),
        accountHistoryHeight: (id: string, height: number) => nav.route(routes.accountHistoryHeight(id, height)),
        application: (id: string) => nav.route(routes.application(id)),
        virtualBlockchain: (id: string) => nav.route(routes.virtualBlockchain(id)),
        microblock: (id: string) => nav.route(routes.microblock(id)),
        microblockSection: (id: string, index: number) => nav.route(routes.microblockSection(id, index)),
    }

    return nav
}

/**
 * Row click handler for tables whose rows contain links: ignores clicks on links and buttons (they handle
 * themselves) and text selection, so that users can still select a hash.
 */
export function isPlainRowClick(event: Event): boolean {
    const target = event.target as HTMLElement | null
    if (target?.closest('a, button, input, select, textarea, [role="button"]')) {
        return false
    }
    const selection = window.getSelection()
    return !selection || selection.isCollapsed
}
