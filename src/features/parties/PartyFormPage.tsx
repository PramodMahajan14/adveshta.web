import type { ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, MapPin, Plus, Store, Trash2, Truck, User } from 'lucide-react'
import { useFieldArray, useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/layout/PageHeader'
import { Field } from '@/components/forms/Field'
import { Checkbox, Input, Radio } from '@/components/forms/controls'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'
import { useParty, useSaveParty, type Party, type PartyInput } from './api'
import { blankAddress, blankContact, partySchema } from './schema'

export function PartyFormPage() {
  const { id } = useParams()
  const [query] = useSearchParams()
  const navigate = useNavigate()
  const { data: party, isLoading } = useParty(id)

  if (id && isLoading) return <Skeleton className="h-64 w-full" />
  if (id && !party) {
    return (
      <Card className="p-8 text-center">
        <p className="m-0 mb-4 text-fg-muted">This party could not be loaded.</p>
        <Button variant="secondary" onClick={() => navigate('/parties')}>Back to list</Button>
      </Card>
    )
  }
  return <PartyFormView key={id ?? 'new'} party={party} supplier={query.get('type') === 'supplier'} />
}

function PartyFormView({ party, supplier }: { party?: Party; supplier: boolean }) {
  const navigate = useNavigate()
  const { register, control, handleSubmit, setValue, formState: { errors, isSubmitted } } = useForm<PartyInput>({
    resolver: zodResolver(partySchema),
    defaultValues: {
      name: party?.name ?? '', isCustomer: party?.isCustomer ?? !supplier, isSupplier: party?.isSupplier ?? supplier,
      phone: party?.phone ?? '', email: party?.email ?? '', gstin: party?.gstin ?? '',
      addresses: party?.addresses ?? [], contacts: party?.contacts ?? [],
    },
  })
  const addresses = useFieldArray({ control, name: 'addresses' })
  const contacts = useFieldArray({ control, name: 'contacts' })
  const isCustomer = useWatch({ control, name: 'isCustomer' })
  const isSupplier = useWatch({ control, name: 'isSupplier' })
  const current = useWatch({ control, name: 'addresses' })
  const save = useSaveParty(party?.id, (id) => navigate(`/parties/${id}`, { replace: true }))
  const main = Math.max(0, current.findIndex((a) => a.isDefault))
  const makeMain = (index: number) => addresses.fields.forEach((_, i) => setValue(`addresses.${i}.isDefault`, i === index))
  const title = party ? `Edit ${party.name}` : 'New party'

  return (
    <>
      <PageHeader breadcrumb={[{ label: 'Home', to: '/dashboard' }, { label: 'Parties', to: '/parties' }, { label: party ? 'Edit' : 'New' }]}
        title={title} subtitle="Someone you sell to, buy from, or both." />

      <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title="Basic details" subtitle="Only the name is required." />
            <div className="grid gap-x-4 px-5 py-5 sm:grid-cols-2">
              <Field label="Name" required error={errors.name?.message}><Input {...register('name')} autoFocus={!party} placeholder="Shop or person" /></Field>
              <Field label="Mobile number" error={errors.phone?.message}><Input {...register('phone')} type="tel" placeholder="98765 43210" /></Field>
              <Field label="Email" error={errors.email?.message} className="mb-0 max-sm:mb-4"><Input {...register('email')} type="email" placeholder="name@example.com" /></Field>
              <Field label="GSTIN" error={errors.gstin?.message} className="mb-0"><Input {...register('gstin')} maxLength={15} placeholder="Optional, 15 characters" className="uppercase placeholder:normal-case" /></Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="Addresses" subtitle="Shop, godown or billing address."
              actions={<AddButton onClick={() => addresses.append(blankAddress)}>Add address</AddButton>} />
            {!addresses.fields.length && <Empty icon={<MapPin />}>No address added yet.</Empty>}
            {addresses.fields.map((f, i) => (
              <Item key={f.id} title={`Address ${i + 1}`} removeLabel="Remove address" onRemove={() => addresses.remove(i)}
                extra={
                  <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-fg-muted">
                    <Radio name="main-address" checked={main === i} onChange={() => makeMain(i)} />Main address
                  </label>
                }>
                <div className="grid gap-x-4 sm:grid-cols-6">
                  <Field label="Label" className="sm:col-span-2"><Input {...register(`addresses.${i}.label`)} placeholder="Shop" /></Field>
                  <Field label="Address" required error={errors.addresses?.[i]?.line1?.message} className="sm:col-span-4"><Input {...register(`addresses.${i}.line1`)} placeholder="Street and area" /></Field>
                  <Field label="City" className="mb-0 max-sm:mb-4 sm:col-span-2"><Input {...register(`addresses.${i}.city`)} /></Field>
                  <Field label="State" className="mb-0 max-sm:mb-4 sm:col-span-2"><Input {...register(`addresses.${i}.state`)} /></Field>
                  <Field label="Pincode" error={errors.addresses?.[i]?.pincode?.message} className="mb-0 sm:col-span-2"><Input {...register(`addresses.${i}.pincode`)} inputMode="numeric" maxLength={6} /></Field>
                </div>
              </Item>
            ))}
          </Card>

          <Card>
            <CardHeader title="Contact people" subtitle="Others you deal with at this business."
              actions={<AddButton onClick={() => contacts.append(blankContact)}>Add contact</AddButton>} />
            {!contacts.fields.length && <Empty icon={<User />}>No contact person added yet.</Empty>}
            {contacts.fields.map((f, i) => (
              <Item key={f.id} title={`Contact ${i + 1}`} removeLabel="Remove contact" onRemove={() => contacts.remove(i)}>
                <div className="grid gap-x-4 sm:grid-cols-2">
                  <Field label="Name" required error={errors.contacts?.[i]?.name?.message}><Input {...register(`contacts.${i}.name`)} /></Field>
                  <Field label="Role"><Input {...register(`contacts.${i}.designation`)} placeholder="Owner, Accounts" /></Field>
                  <Field label="Mobile number" error={errors.contacts?.[i]?.phone?.message} className="mb-0 max-sm:mb-4"><Input {...register(`contacts.${i}.phone`)} type="tel" /></Field>
                  <Field label="Email" error={errors.contacts?.[i]?.email?.message} className="mb-0"><Input {...register(`contacts.${i}.email`)} type="email" /></Field>
                </div>
              </Item>
            ))}
          </Card>
        </div>

        <Card className="xl:sticky xl:top-4">
          <CardHeader title="Party type" subtitle="You can choose both." />
          <div className="flex flex-col gap-2.5 px-5 py-5">
            <TypeCard icon={<Store />} label="Customer" text="Buys from you" checked={isCustomer} input={register('isCustomer')} />
            <TypeCard icon={<Truck />} label="Supplier" text="You buy from them" checked={isSupplier} input={register('isSupplier')} />
            {errors.isCustomer && <p className="m-0 text-[12px] text-danger">{errors.isCustomer.message}</p>}
          </div>
          <div className="flex flex-col gap-2 border-t border-line px-5 py-4">
            {isSubmitted && Object.keys(errors).length > 0 && <p role="alert" className="m-0 text-[12.5px] text-danger">Please correct the marked fields.</p>}
            <Button type="submit" className="w-full" leftIcon={<Check />} loading={save.isPending}>{party ? 'Save changes' : 'Create party'}</Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => navigate(party ? `/parties/${party.id}` : '/parties')} disabled={save.isPending}>Cancel</Button>
          </div>
        </Card>
      </form>
    </>
  )
}

function Empty({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <p className="m-0 flex items-center gap-2 px-5 py-5 text-[12.6px] text-fg-subtle [&_svg]:size-4">{icon}{children}</p>
}

function TypeCard({ icon, label, text, checked, input }: { icon: ReactNode; label: string; text: string; checked: boolean; input: UseFormRegisterReturn }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-3 rounded-md border p-3.5',
      checked ? 'border-brand-400 bg-brand-50' : 'border-line-strong hover:bg-sunken')}>
      <Checkbox {...input} />
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-md [&_svg]:size-[18px]', checked ? 'bg-surface text-brand-700' : 'bg-sunken text-fg-muted')}>{icon}</span>
      <span className="flex-1">
        <span className="block text-[13.5px] font-semibold">{label}</span>
        <span className="block text-[12px] text-fg-muted">{text}</span>
      </span>
    </label>
  )
}

function Item({ title, extra, removeLabel, onRemove, children }: { title: string; extra?: ReactNode; removeLabel: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="border-b border-line px-5 py-5 last:border-0">
      <div className="mb-3 flex items-center gap-3">
        <h3 className="m-0 flex-1 text-[12px] font-bold uppercase tracking-[.05em] text-fg-subtle">{title}</h3>
        {extra}
        <IconButton type="button" size="sm" icon={<Trash2 className="size-4" />} aria-label={removeLabel} title={removeLabel} onClick={onRemove} className="text-danger" />
      </div>
      {children}
    </div>
  )
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <Button type="button" variant="secondary" size="sm" leftIcon={<Plus />} onClick={onClick}>{children}</Button>
}
