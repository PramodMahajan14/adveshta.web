import { confirm } from '@/store/useConfirmStore'

/** Delete (soft) or restore, after asking. */
export function confirmStatus(
  party: { id: string; name: string; isActive: boolean },
  setStatus: (v: { id: string; isActive: boolean }) => Promise<unknown>,
) {
  const verb = party.isActive ? 'Delete' : 'Restore'
  confirm({
    title: `${verb} ${party.name}`,
    message: `Are you sure you want to ${verb.toLowerCase()} this party?`,
    confirmLabel: verb,
    tone: party.isActive ? 'danger' : 'success',
    onConfirm: async () => { await setStatus({ id: party.id, isActive: !party.isActive }).catch(() => undefined) },
  })
}
