import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Controller, useFieldArray, useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowLeftRight, Check, ChevronDown, Circle, Copy, Factory, Package, Plus, Ruler, Settings2, ShieldAlert, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Skeleton } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import { PageHeader } from '@/components/layout/PageHeader'
import { Field } from '@/components/forms/Field'
import { Input } from '@/components/forms/controls'
import { toast } from 'sonner'
import { itemsApi, useAttributeOptions, useHazardousOptions, useItemOptions, useManufacturerOptions, useUnitOptions, variantsApi } from './api'
import type { VariantInput } from './api'
import { SelectCtl } from './formKit'
import { homeInventoryCrumbs, settingsCrumbs } from './MasterGrid'
import { itemVariantSchema } from './schemas'
import { openManageAttribute, openManageItemMaster, openManageManufacturer } from './windows'

const blankManufacturer = { manufacturerId: '', model: '', isActive: true, isDiscontinued: false, primaryToSecondaryUnitRate: 0, attributes: [] as { itemAttributeId: string; value: string }[] }
const blank: VariantInput = { itemId: '', name: '', primaryUnitId: '', secondaryUnitId: '', hazardousTypeId: '', hsnCode: '', isTaxable: true, sellingPrice: '', manufacturers: [blankManufacturer] }

/** Numbered section card; `id` is the scroll target for the checklist. */
function Section({ id, step, icon, title, hint, children }: { id: string; step: number; icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <Card id={id} className="scroll-mt-4 p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-[12.5px] font-bold text-brand-600">{step}</span>
        <div className="min-w-0">
          <h4 className="m-0 flex items-center gap-1.5 text-[14px] font-semibold [&>svg]:size-4 [&>svg]:text-fg-subtle">{icon}{title}</h4>
          <p className="m-0 text-[11.5px] text-fg-subtle">{hint}</p>
        </div>
      </div>
      {children}
    </Card>
  )
}

/** /products/variants/new · /products/variants/:id/edit: a full page, not a window. `?item=<id>` pre-binds (and hides) the item. */
export function VariantFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const fromItemId = new URLSearchParams(useLocation().search).get('item') ?? ''
  const back = fromItemId ? `/products/items/${fromItemId}` : '/settings/variants'

  const { data: record, isLoading: loadingRecord } = variantsApi.useDetail(id)
  const { data: parentItem } = itemsApi.useDetail(fromItemId || undefined)
  const { data: itemOptions = [], isLoading: loadingItems } = useItemOptions()
  const { data: unitOptions = [], isLoading: loadingUnits } = useUnitOptions()
  const { data: hazardousOptions = [], isLoading: loadingHazardous } = useHazardousOptions()

  const form = useForm<VariantInput>({ resolver: zodResolver(itemVariantSchema), defaultValues: blank })
  const { register, handleSubmit, reset, setValue, control, formState: { errors, isDirty } } = form
  const v = useWatch({ control }) as VariantInput

  useEffect(() => {
    if (record) {
      reset({
        itemId: record.item?.id ?? '', name: record.name ?? '',
        primaryUnitId: record.primaryUnit?.id ?? '', secondaryUnitId: record.secondaryUnit?.id ?? '', hazardousTypeId: record.hazardousType?.id ?? '',
        hsnCode: record.hsnCode ?? '', isTaxable: record.isTaxable !== false, sellingPrice: record.sellingPrice?.toString() ?? '',
        manufacturers: record.manufacturers?.length
          ? record.manufacturers.map((m) => {
              const attrs = (m.attributes ?? []).map((a) => ({ itemAttributeId: a.itemAttributeId ?? a.itemAttribute?.id ?? '', value: a.value ?? '' }))
              return { manufacturerId: m.manufacturerId ?? m.manufacturer?.id ?? '', model: m.model ?? '', isActive: m.isActive !== false, isDiscontinued: !!m.isDiscontinued, primaryToSecondaryUnitRate: Number(m.primaryToSecondaryUnitRate ?? 0), attributes: attrs }
            })
          : [blankManufacturer],
      })
    } else {
      reset({ ...blank, itemId: parentItem?.id ?? fromItemId })
    }
  }, [record, parentItem, fromItemId, reset])

  const done = () => navigate(back)
  const create = variantsApi.useCreate(done)
  const update = variantsApi.useUpdate(done)
  const saving = create.isPending || update.isPending

  const onSubmit = (values: VariantInput) => {
    const cleaned = values.manufacturers.map((m) => ({
      ...m,
      // empty attribute rows are dropped instead of blocking the save
      attributes: m.attributes.filter((a) => a.itemAttributeId),
      primaryToSecondaryUnitRate: values.secondaryUnitId ? m.primaryToSecondaryUnitRate : 0,
    }))
    // The API expects null, not '', for "no unit" and "not hazardous".
    const payload = {
      ...values,
      secondaryUnitId: values.secondaryUnitId || null,
      hazardousTypeId: values.hazardousTypeId || null,
      sellingPrice: values.sellingPrice ? Number(values.sellingPrice) : null,
      manufacturers: cleaned,
    } as unknown as VariantInput
    if (id) update.mutate({ id, payload })
    else create.mutate(payload)
  }

  // Count + jump to the first problem so a long form never "silently" refuses to save.
  const onInvalid = () => {
    toast.error('Some fields need attention.')
    requestAnimationFrame(() => document.querySelector('.text-danger')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }
  const errorCount = JSON.stringify(errors).match(/"message"/g)?.length ?? 0

  /* ── live summary + checklist ── */
  const label = (opts: { value: string; label: string }[], val?: string) => opts.find((o) => o.value === val)?.label
  const itemName = label(itemOptions, v.itemId) ?? parentItem?.name ?? record?.item?.name
  const categoryName = id ? record?.itemCategory?.name : parentItem?.itemCategory?.name
  // The item is fixed when editing, or when the form was opened from that item.
  const boundItem = id ? record?.item : fromItemId ? parentItem : undefined
  const primary = label(unitOptions, v.primaryUnitId)
  const secondary = label(unitOptions, v.secondaryUnitId)
  const mfgs = v.manufacturers ?? []
  const checklist = [
    { key: 'basics', label: 'Item & variant name', done: !!(v.itemId || fromItemId) && !!v.name?.trim() },
    { key: 'units', label: 'Units', done: !!v.primaryUnitId },
    { key: 'mfg', label: 'Manufacturer & model', done: mfgs.length > 0 && mfgs.every((m) => m.manufacturerId && m.model?.trim()) },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const isEdit = !!id

  const title = isEdit ? 'Edit Item Variant' : 'Create Item Variant'
  const crumbs = fromItemId
    ? homeInventoryCrumbs(title, [{ label: 'Items', to: '/products/items' }, { label: 'Item Details', to: back }])
    : [...settingsCrumbs('Item Variant').slice(0, -1), { label: 'Item Variant', to: back }, { label: title }]

  const swapUnits = () => {
    const a = v.primaryUnitId, b = v.secondaryUnitId
    if (!b) return
    setValue('primaryUnitId', b, { shouldDirty: true, shouldValidate: true })
    setValue('secondaryUnitId', a, { shouldDirty: true, shouldValidate: true })
  }

  return (
    <>
      <PageHeader breadcrumb={crumbs} />

      {isEdit && loadingRecord ? (
        <Card className="p-5 flex flex-col gap-3"><Skeleton className="h-9 w-full" /><Skeleton className="h-9 w-full" /><Skeleton className="h-24 w-full" /></Card>
      ) : (
        <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
          <div className="mb-4 flex items-center justify-between gap-3">
            <button type="button" onClick={done} className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-[12.6px] font-semibold hover:bg-sunken">
              <ArrowLeft className="size-4" />{fromItemId ? 'Back to Item Details' : 'Back to Grid'}
            </button>
            <div className="text-right">
              <h3 className="m-0 text-[16px] font-bold">{isEdit ? 'Edit Item Variant' : 'Create Item Variant'}</h3>
              <p className="m-0 text-[11.5px] text-fg-subtle">{isEdit ? 'Changes apply once you save.' : 'The variant code is generated automatically on save.'}</p>
            </div>
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
            <div className="flex min-w-0 flex-col gap-4">
              {/* 1 ─ Basics */}
              <Section id="sec-basics" step={1} icon={<Package />} title="Item & name" hint="Which item is this a version of, and what do you call it?">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                  {fromItemId || isEdit ? (
                    <div className="mb-4 sm:col-span-2 rounded-md bg-brand-50 px-3 py-2 text-[12.6px]">
                      {isEdit ? 'Variant of' : 'Adding a variant to'} <b className="text-brand-700">{boundItem?.name ?? '…'}</b>
                      {boundItem?.code && <span className="text-fg-muted"> · {boundItem.code}</span>}
                    </div>
                  ) : (
                    <div className="mb-4 sm:col-span-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[12.6px] font-semibold text-fg">Item Master<span className="text-danger"> *</span></label>
                        <IconButton type="button" size="sm" icon={<Plus className="size-3.5" />} aria-label="Add new item master" onClick={() => openManageItemMaster()} />
                      </div>
                      <SelectCtl control={control} name="itemId" options={itemOptions} placeholder="Search and select an item…" searchable loading={loadingItems} />
                      {categoryName && <div className="mt-1.5 text-[11.5px] text-fg-subtle">Category: <span className="text-fg">{categoryName}</span></div>}
                      {errors.itemId && <div className="text-[11.5px] text-danger mt-1.5">{errors.itemId.message}</div>}
                    </div>
                  )}
                  <Field label="Variant Name" required error={errors.name?.message} hint="e.g. 50 kg bag, 12 mm × 6 m">
                    <Input {...register('name')} placeholder="Enter variant name" />
                  </Field>
                  <Field label="Selling Price (₹)" error={errors.sellingPrice?.message} hint="Optional: per primary unit. Quantity is entered under Stock.">
                    <Input {...register('sellingPrice')} placeholder="180" inputMode="decimal" />
                  </Field>
                  <Field label="HSN Code" error={errors.hsnCode?.message} hint="Optional: used for tax lookup">
                    <Input {...register('hsnCode')} placeholder="3923" inputMode="numeric" />
                  </Field>
                </div>
              </Section>

              {/* 2 ─ Units & compliance */}
              <Section id="sec-units" step={2} icon={<Ruler />} title="Units & compliance" hint="How it is counted and how it must be handled">
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] sm:items-start gap-x-2">
                  <Field label="Primary Unit" required error={errors.primaryUnitId?.message}>
                    <SelectCtl control={control} name="primaryUnitId" options={unitOptions} placeholder="Select Primary Unit" searchable loading={loadingUnits} />
                  </Field>
                  <div className="hidden sm:block pt-[26px]">
                    <IconButton type="button" size="sm" icon={<ArrowLeftRight />} aria-label="Swap units" title="Swap primary and secondary" onClick={swapUnits} disabled={!v.secondaryUnitId} />
                  </div>
                  <Field label="Secondary Unit" error={errors.secondaryUnitId?.message} hint="Optional: for items stocked in one unit and issued in another">
                    <SelectCtl control={control} name="secondaryUnitId" options={unitOptions} placeholder="None" searchable clearable loading={loadingUnits} />
                  </Field>
                </div>

                <div className="mb-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[12.6px] font-semibold"><ShieldAlert className="size-3.5 text-fg-subtle" />Hazardous Type <span className="font-normal text-fg-subtle">(only if hazardous)</span></div>
                  {hazardousOptions.length > 0 && hazardousOptions.length <= 6 ? (
                    <Controller name="hazardousTypeId" control={control} render={({ field }) => (
                      <div role="radiogroup" aria-label="Hazardous type" className="flex flex-wrap gap-2">
                        {hazardousOptions.map((o) => {
                          const on = field.value === o.value
                          return (
                            <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => field.onChange(o.value)}
                              className={cn('inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.6px] font-medium transition-colors', on ? 'border-brand-400 bg-brand-50 text-brand-700' : 'border-line-strong bg-surface text-fg-muted hover:bg-sunken')}>
                              {on && <Check className="size-3.5" />}{o.label}
                            </button>
                          )
                        })}
                      </div>
                    )} />
                  ) : (
                    <SelectCtl control={control} name="hazardousTypeId" options={hazardousOptions} placeholder="Not hazardous" searchable clearable loading={loadingHazardous} />
                  )}
                  {errors.hazardousTypeId && <div className="text-[11.5px] text-danger mt-1.5">{errors.hazardousTypeId.message}</div>}
                </div>

                <div className="flex items-center justify-between gap-4 rounded-md border border-line px-3 py-2.5">
                  <div>
                    <div className="text-[12.6px] font-semibold">Taxable</div>
                    <div className="text-[11.5px] text-fg-subtle">Tax is applied to this variant on purchase and sale documents.</div>
                  </div>
                  <Controller name="isTaxable" control={control} render={({ field }) => <Switch checked={!!field.value} onChange={field.onChange} aria-label="Taxable" />} />
                </div>
              </Section>

              {/* 3 ─ Manufacturers */}
              <ManufacturersPanel form={form} primary={primary} secondary={secondary} hasSecondary={!!v.secondaryUnitId} />
            </div>

            {/* Live summary */}
            <aside className="lg:sticky lg:top-0 flex flex-col gap-4">
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[12.5px] font-semibold">Progress</span>
                  <span className="text-[11.5px] text-fg-subtle">{doneCount}/{checklist.length} complete</span>
                </div>
                <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {checklist.map((c, i) => (
                    <li key={c.key}>
                      <button type="button" onClick={() => document.getElementById(['sec-basics', 'sec-units', 'sec-mfg'][i])?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                        className="flex w-full items-center gap-2 rounded-sm px-1.5 py-1.5 text-left text-[12.6px] hover:bg-sunken">
                        {c.done ? <Check className="size-4 shrink-0 rounded-full bg-success p-0.5 text-white" /> : <Circle className="size-4 shrink-0 text-fg-subtle" />}
                        <span className={c.done ? 'text-fg-muted' : 'text-fg'}>{c.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-4">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-[.06em] text-fg-subtle">Preview</div>
                <div className="text-[14px] font-semibold leading-snug">{v.name?.trim() || <span className="text-fg-subtle">Untitled variant</span>}</div>
                <div className="mb-3 text-[12px] text-fg-muted">{itemName ?? 'No item selected'}</div>
                <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[12px]">
                  <dt className="text-fg-subtle">Unit</dt><dd className="m-0 text-right">{primary ?? '—'}{secondary ? ` → ${secondary}` : ''}</dd>
                  <dt className="text-fg-subtle">Hazard</dt><dd className="m-0 text-right">{label(hazardousOptions, v.hazardousTypeId) ?? '—'}</dd>
                  <dt className="text-fg-subtle">HSN</dt><dd className="m-0 text-right">{v.hsnCode || '—'}</dd>
                  <dt className="text-fg-subtle">Tax</dt><dd className="m-0 text-right">{v.isTaxable ? 'Taxable' : 'Non-taxable'}</dd>
                  <dt className="text-fg-subtle">Makers</dt><dd className="m-0 text-right">{mfgs.length}</dd>
                </dl>
              </Card>
            </aside>
          </div>

          {/* Sticky action bar */}
          <div className="sticky bottom-0 z-10 -mx-1 mt-4 flex items-center justify-between gap-3 rounded-md border border-line bg-surface/95 px-4 py-3 shadow-md backdrop-blur">
            <span className="text-[12px]">
              {errorCount > 0 ? <span className="font-semibold text-danger">{errorCount} field{errorCount > 1 ? 's' : ''} need attention</span>
                : isDirty ? <span className="text-warning font-semibold">Unsaved changes</span> : <span className="text-fg-subtle">No changes yet</span>}
            </span>
            <div className="flex gap-2.5">
              <Button type="button" variant="secondary" onClick={done} disabled={saving}>Cancel</Button>
              <Button type="submit" loading={saving}>{isEdit ? 'Save Changes' : 'Create Variant'}</Button>
            </div>
          </div>
        </form>
      )}
    </>
  )
}

function ManufacturersPanel({ form, primary, secondary, hasSecondary }: { form: UseFormReturn<VariantInput>; primary?: string; secondary?: string; hasSecondary: boolean }) {
  const { control, getValues, formState: { errors } } = form
  const { fields, append, remove } = useFieldArray({ control, name: 'manufacturers' })
  const { data: manufacturerOptions = [], isLoading: loadingM } = useManufacturerOptions()
  const { data: attributeOptions = [], isLoading: loadingA } = useAttributeOptions()
  const msg = typeof errors.manufacturers?.message === 'string' ? errors.manufacturers.message : (errors.manufacturers as { root?: { message?: string } } | undefined)?.root?.message

  const duplicate = (i: number) => {
    const src = getValues(`manufacturers.${i}`)
    append({ ...src, manufacturerId: '', attributes: src.attributes.map((a) => ({ ...a })) })
  }

  return (
    <Section id="sec-mfg" step={3} icon={<Factory />} title="Manufacturers & attributes" hint="Who makes it, which model, and its specs. Add one card per supplier model.">
      {msg && <div className="mb-3 rounded-md bg-danger-soft px-3 py-2 text-[12px] text-danger">{msg}</div>}
      <div className="mb-3 flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" className="text-brand-600" leftIcon={<Plus />} onClick={() => openManageManufacturer()}>New manufacturer</Button>
        <Button type="button" variant="ghost" size="sm" className="text-brand-600" leftIcon={<Plus />} onClick={() => openManageAttribute()}>New attribute</Button>
      </div>
      <div className="flex flex-col gap-3">
        {fields.map((f, i) => (
          <ManufacturerCard key={f.id} form={form} index={i} canRemove={fields.length > 1} onRemove={() => remove(i)} onDuplicate={() => duplicate(i)}
            manufacturerOptions={manufacturerOptions} attributeOptions={attributeOptions} loadingM={loadingM} loadingA={loadingA}
            hasSecondary={hasSecondary} primary={primary} secondary={secondary} />
        ))}
        <button type="button" onClick={() => append(blankManufacturer)} className="flex items-center justify-center gap-2 rounded-md border border-dashed border-line-strong p-3.5 text-[12.6px] font-semibold text-brand-600 hover:bg-brand-50">
          <Plus className="size-4" />Add another manufacturer
        </button>
      </div>
    </Section>
  )
}

function ManufacturerCard({ form, index: i, canRemove, onRemove, onDuplicate, manufacturerOptions, attributeOptions, loadingM, loadingA, hasSecondary, primary, secondary }: {
  form: UseFormReturn<VariantInput>; index: number; canRemove: boolean; onRemove: () => void; onDuplicate: () => void
  manufacturerOptions: { value: string; label: string }[]; attributeOptions: { value: string; label: string }[]
  loadingM: boolean; loadingA: boolean; hasSecondary: boolean; primary?: string; secondary?: string
}) {
  const { control, register, formState: { errors } } = form
  const [open, setOpen] = useState(true)
  const attrs = useFieldArray({ control, name: `manufacturers.${i}.attributes` })
  const m = useWatch({ control, name: `manufacturers.${i}` })
  const all = useWatch({ control, name: 'manufacturers' }) ?? []
  const e = errors.manufacturers?.[i]
  const hasError = !!e
  const dupMfg = !!m?.manufacturerId && all.some((x, j) => j !== i && x?.manufacturerId === m.manufacturerId)
  const attrDup = (e?.attributes as { root?: { message?: string } } | undefined)?.root?.message
  const mName = manufacturerOptions.find((o) => o.value === m?.manufacturerId)?.label
  const expanded = open || hasError

  return (
    <div className={cn('rounded-md border', hasError ? 'border-danger/50' : 'border-line')}>
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button type="button" onClick={() => setOpen(!expanded)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-expanded={expanded}>
          <ChevronDown className={cn('size-4 shrink-0 text-fg-subtle transition-transform', !expanded && '-rotate-90')} />
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-600">{i + 1}</span>
          <span className="min-w-0 truncate text-[13px] font-semibold">
            {mName ?? <span className="font-normal text-fg-subtle">Select manufacturer</span>}
            {m?.model && <span className="font-normal text-fg-muted"> · {m.model}</span>}
          </span>
          {!expanded && (m?.attributes?.filter((a) => a?.itemAttributeId).length ?? 0) > 0 && <Badge tone="neutral">{m.attributes.filter((a) => a?.itemAttributeId).length} attrs</Badge>}
          {m?.isDiscontinued && <Badge tone="warning">Discontinued</Badge>}
          {m && !m.isActive && <Badge tone="danger">Inactive</Badge>}
        </button>
        <IconButton type="button" size="sm" icon={<Copy className="size-4" />} aria-label="Duplicate manufacturer" title="Duplicate (copies model, rate and attributes)" onClick={onDuplicate} />
        {canRemove && <IconButton type="button" size="sm" icon={<Trash2 className="size-4" />} aria-label="Remove manufacturer" title="Remove" onClick={onRemove} className="text-danger hover:text-danger" />}
      </div>

      {expanded && (
        <div className="border-t border-line p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Field label="Manufacturer Name" required error={e?.manufacturerId?.message ?? (dupMfg ? 'Duplicate manufacturer selected' : undefined)}>
              <SelectCtl control={control} name={`manufacturers.${i}.manufacturerId`} options={manufacturerOptions} placeholder="Select Manufacturer…" searchable loading={loadingM} />
            </Field>
            <Field label="Model" required error={e?.model?.message}><Input {...register(`manufacturers.${i}.model`)} placeholder="e.g. Model X, V2" /></Field>
          </div>

          {hasSecondary && (
            <Field label="Unit conversion" error={e?.primaryToSecondaryUnitRate?.message}>
              <div className="flex items-center gap-2 text-[12.6px]">
                <span className="whitespace-nowrap rounded-sm bg-sunken px-2.5 py-2 font-medium">1 {primary ?? 'Primary'}</span>
                <span className="text-fg-subtle">=</span>
                <Input type="number" step="any" min={0} className="max-w-[130px]" {...register(`manufacturers.${i}.primaryToSecondaryUnitRate`, { valueAsNumber: true })} placeholder="e.g. 10.5" />
                <span className="whitespace-nowrap font-medium">{secondary ?? 'Secondary'}</span>
              </div>
            </Field>
          )}

          <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
            {([['isActive', 'Active'], ['isDiscontinued', 'Mark as Discontinued']] as const).map(([name, label]) => (
              <div key={name} className="flex items-center gap-2">
                <Controller name={`manufacturers.${i}.${name}`} control={control} render={({ field }) => <Switch checked={!!field.value} onChange={field.onChange} aria-label={label} />} />
                <span className="text-[12.6px] text-fg-muted">{label}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-line">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[12.6px] font-semibold"><Settings2 className="size-3.5" />Item Attributes <span className="font-normal text-fg-subtle">(optional)</span></span>
              <Button type="button" variant="ghost" size="sm" className="text-brand-600" leftIcon={<Plus />} onClick={() => attrs.append({ itemAttributeId: '', value: '' })}>Add attribute</Button>
            </div>
            {attrDup && <div className="mb-2 text-[11.5px] text-danger">{attrDup}</div>}
            {attrs.fields.length === 0 ? (
              <button type="button" onClick={() => attrs.append({ itemAttributeId: '', value: '' })} className="w-full rounded-md border border-dashed border-line py-3 text-center text-[12px] text-fg-subtle hover:bg-sunken">
                No attributes yet. Click to add one (colour, grade, size…)
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                {attrs.fields.map((a, j) => (
                  <div key={a.id} className="grid grid-cols-[1fr_1fr_auto] items-start gap-2">
                    <div>
                      <SelectCtl control={control} name={`manufacturers.${i}.attributes.${j}.itemAttributeId`} options={attributeOptions} placeholder="Select Attribute…" searchable loading={loadingA} />
                      {e?.attributes?.[j]?.itemAttributeId && <div className="text-[11.5px] text-danger mt-1">{e.attributes[j]?.itemAttributeId?.message}</div>}
                    </div>
                    <Input placeholder="Value" aria-label="Attribute value" {...register(`manufacturers.${i}.attributes.${j}.value`)} />
                    <IconButton type="button" size="sm" icon={<Trash2 className="size-4" />} aria-label="Remove attribute" onClick={() => attrs.remove(j)} className="mt-1 text-danger hover:text-danger" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
