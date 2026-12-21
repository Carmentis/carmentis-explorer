/** Display of a node status (see ValidatorNodeDtoStatus); className is a global .status-* class */
export const NODE_STATUS: Record<string, { icon: string, label: string, className: string }> = {
    OK: { icon: 'pi pi-check-circle', label: 'OK', className: 'status-ok' },
    SYNC: { icon: 'pi pi-sync', label: 'Syncing', className: 'status-warn' },
    DOWN: { icon: 'pi pi-times-circle', label: 'Unreachable', className: 'status-error' },
    BAD: { icon: 'pi pi-question-circle', label: 'Invalid', className: 'status-error' },
    UNKNOWN: { icon: 'pi pi-clock', label: '(pending)', className: 'status-muted' },
}
