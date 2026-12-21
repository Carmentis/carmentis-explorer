export interface MenuItem {
    label: string
    icon: string
    /** internal route */
    path?: string
    /** external URL, opened in a new tab */
    external?: string
}

export const MENU_ITEMS: MenuItem[] = [
    { label: 'Overview', icon: 'pi pi-home', path: '/' },
    { label: 'Statistics', icon: 'pi pi-chart-bar', path: '/stats' },
    { label: 'Nodes', icon: 'pi pi-server', path: '/nodes' },
    { label: 'Organizations', icon: 'pi pi-building', path: '/organizations' },
    { label: 'Applications', icon: 'pi pi-th-large', path: '/applications' },
    { label: 'Accounts', icon: 'pi pi-user', path: '/accounts' },
    { label: 'Account history', icon: 'pi pi-history', path: '/account-history' },
    { label: 'Virtual blockchains', icon: 'pi pi-link', path: '/vb' },
]

export const EXTERNAL_MENU_ITEMS: MenuItem[] = [
    { label: 'Proof checker', icon: 'pi pi-verified', external: import.meta.env.VITE_PROOFCHECKER_URL },
].filter((item) => !!item.external)

/**
 * Tells whether the menu entry 'path' is the section of the current route.
 * Blocks have no menu entry; microblocks belong to the virtual blockchains section.
 */
export function isActiveSection(currentPath: string, path: string): boolean {
    if (path === '/') {
        return currentPath === '/'
    }
    return currentPath === path || currentPath.startsWith(path + '/')
}
