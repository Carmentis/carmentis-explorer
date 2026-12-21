import { VirtualBlockchainType } from '@cmts-dev/carmentis-sdk-core'

interface VbTypeInfo {
    label: string
    /** CSS class of the .type-badge */
    badge: string
}

const VB_TYPES: Record<number, VbTypeInfo> = {
    [VirtualBlockchainType.PROTOCOL_VIRTUAL_BLOCKCHAIN]: { label: 'Protocol', badge: '' },
    [VirtualBlockchainType.ACCOUNT_VIRTUAL_BLOCKCHAIN]: { label: 'Account', badge: 't-account' },
    [VirtualBlockchainType.NODE_VIRTUAL_BLOCKCHAIN]: { label: 'Validator node', badge: 't-node' },
    [VirtualBlockchainType.ORGANIZATION_VIRTUAL_BLOCKCHAIN]: { label: 'Organization', badge: 't-organization' },
    [VirtualBlockchainType.APPLICATION_VIRTUAL_BLOCKCHAIN]: { label: 'Application', badge: 't-application' },
    [VirtualBlockchainType.APP_LEDGER_VIRTUAL_BLOCKCHAIN]: { label: 'App. ledger', badge: 't-ledger' },
}

export function vbTypeInfo(type: number): VbTypeInfo {
    return VB_TYPES[type] ?? { label: `Type ${type}`, badge: '' }
}
