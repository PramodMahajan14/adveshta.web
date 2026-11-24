import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

export type ConfirmTone = 'danger' | 'warning' | 'success'

export interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: ReactNode
  message?: ReactNode
  confirmLabel?: string
  tone?: ConfirmTone
  loading?: boolean
}

const TONE: Record<ConfirmTone, { icon: ReactNode; badge: string; button: 'danger' | 'primary'; label: string }> = {
  danger: { icon: <Trash2 />, badge: 'bg-danger-soft text-danger', button: 'danger', label: 'Delete' },
  warning: { icon: <AlertTriangle />, badge: 'bg-warning-soft text-warning', button: 'primary', label: 'Confirm' },
  success: { icon: <CheckCircle2 />, badge: 'bg-success-soft text-success', button: 'primary', label: 'Confirm' },
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  tone = 'danger',
  loading,
}: ConfirmDialogProps) {
  const t = TONE[tone]
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant={t.button} onClick={onConfirm} loading={loading}>
            {confirmLabel ?? t.label}
          </Button>
        </>
      }
    >
      <div className="text-center pt-3">
        <div
          className={
            'mx-auto mb-4 size-12 rounded-full flex items-center justify-center [&_svg]:size-[22px] ' + t.badge
          }
        >
          {t.icon}
        </div>
        <h3 className="m-0 mb-2 text-[15px] font-bold">{title}</h3>
        {message && <p className="m-0 text-[12.8px] text-fg-muted leading-normal">{message}</p>}
      </div>
    </Modal>
  )
}
