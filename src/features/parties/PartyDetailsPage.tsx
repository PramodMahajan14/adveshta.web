import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, MapPin, Pencil, RotateCcw, Trash2, User } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { useParty, usePartyStatus } from './api'
import { confirmStatus } from './confirmStatus'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[.04em] text-fg-subtle">{label}</dt>
      <dd className="m-0 break-words text-[13px]">{children || '—'}</dd>
    </div>
  )
}

export function PartyDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: party, isLoading } = useParty(id)
  const { mutateAsync: setStatus } = usePartyStatus()

  if (isLoading) return <Skeleton className="h-48 w-full" />
  if (!party) {
    return (
      <Card className="p-8 text-center">
        <p className="m-0 mb-4 text-fg-muted">This party could not be loaded.</p>
        <Button variant="secondary" onClick={() => navigate('/parties')}>Back to list</Button>
      </Card>
    )
  }

  const toggle = () => confirmStatus(party, setStatus)

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: 'Parties', to: '/parties' }, { label: party.name }]} />
      <button type="button" onClick={() => navigate('/parties')} className="mb-3 inline-flex items-center gap-1.5 text-[12.6px] font-semibold text-fg-muted hover:text-fg"><ArrowLeft className="size-4" />Parties</button>

      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1 basis-[220px]">
            <h1 className="m-0 text-[22px] font-bold leading-tight">{party.name}</h1>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {party.isCustomer && <Badge tone="success">Customer</Badge>}
              {party.isSupplier && <Badge tone="neutral">Supplier</Badge>}
              {!party.isActive && <Badge tone="danger">Deleted</Badge>}
            </div>
          </div>
          {party.isActive && <Button variant="secondary" leftIcon={<Pencil />} onClick={() => navigate(`/parties/${party.id}/edit`)}>Edit</Button>}
          <Button variant="secondary" leftIcon={party.isActive ? <Trash2 /> : <RotateCcw />} onClick={toggle}>{party.isActive ? 'Delete' : 'Restore'}</Button>
        </div>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 sm:grid-cols-3">
          <Fact label="Phone">{party.phone}</Fact>
          <Fact label="Email">{party.email}</Fact>
          <Fact label="GSTIN">{party.gstin}</Fact>
        </dl>
      </Card>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="m-0 mb-2 text-[13px] font-bold">Addresses</h2>
          {!party.addresses.length && <p className="m-0 text-[12.6px] text-fg-subtle">No address added.</p>}
          {party.addresses.map((a, i) => (
            <div key={i} className="flex gap-2.5 border-t border-line py-2.5 text-[12.8px] first-of-type:border-0">
              <MapPin className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
              <div>
                <div className="font-semibold">{a.label || 'Address'} {a.isDefault && <Badge tone="neutral">Main</Badge>}</div>
                <div className="text-fg-muted">{[a.line1, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</div>
              </div>
            </div>
          ))}
        </Card>
        <Card className="p-4">
          <h2 className="m-0 mb-2 text-[13px] font-bold">Contact people</h2>
          {!party.contacts.length && <p className="m-0 text-[12.6px] text-fg-subtle">No contact added.</p>}
          {party.contacts.map((c, i) => (
            <div key={i} className="flex gap-2.5 border-t border-line py-2.5 text-[12.8px] first-of-type:border-0">
              <User className="mt-0.5 size-4 shrink-0 text-fg-subtle" />
              <div>
                <div className="font-semibold">{c.name} {c.designation && <span className="font-normal text-fg-subtle">· {c.designation}</span>}</div>
                <div className="text-fg-muted">{[c.phone, c.email].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </>
  )
}
