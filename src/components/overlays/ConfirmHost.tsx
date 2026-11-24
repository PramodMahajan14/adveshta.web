import { useState } from 'react'
import { ConfirmDialog } from '@/components/feedback/ConfirmDialog'
import { useConfirmStore } from '@/store/useConfirmStore'

/** Renders the single global confirm dialog. Mount once in AppLayout. */
export function ConfirmHost() {
  const { config, isOpen, closeConfirm } = useConfirmStore()
  const [busy, setBusy] = useState(false)

  if (!config) return null

  const handleConfirm = async () => {
    setBusy(true)
    try {
      await config.onConfirm()
      closeConfirm()
    } catch {
      /* keep open on failure */
    } finally {
      setBusy(false)
    }
  }

  const handleClose = () => {
    config.onCancel?.()
    closeConfirm()
  }

  return (
    <ConfirmDialog
      open={isOpen}
      onClose={handleClose}
      onConfirm={handleConfirm}
      title={config.title}
      message={config.message}
      confirmLabel={config.confirmLabel}
      tone={config.tone}
      loading={busy}
    />
  )
}
