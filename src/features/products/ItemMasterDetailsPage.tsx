import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Boxes, ExternalLink, Factory, Package, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Input } from '@/components/forms/controls'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { IconButton } from '@/components/ui/IconButton'
import { Skeleton } from '@/components/ui/Skeleton'
import { Switch } from '@/components/ui/Switch'
import { cn } from '@/lib/cn'
import { formatMoney, formatQty } from '@/lib/format'
import { confirm } from '@/store/useConfirmStore'
import { itemsApi, variantsApi, type Item, type Variant } from './api'
import { homeInventoryCrumbs } from './MasterGrid'
import { openManageItemMaster } from './windows'

const MAX_VARIANTS = 100

/** One item: what it is, and every variant of it with units, makers and attributes. */
export function ItemMasterDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: item, isLoading } = itemsApi.useDetail(id)

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!item) {
    return (
      <Card className="p-8 text-center">
        <p className="m-0 mb-4 text-fg-muted">This item could not be loaded. It may not exist in this workspace.</p>
        <Button variant="secondary" leftIcon={<ArrowLeft />} onClick={() => navigate('/products/items')}>Back to Items</Button>
      </Card>
    )
  }

  return (
    <>
      <PageHeader breadcrumb={homeInventoryCrumbs(item.name, [{ label: 'Items', to: '/products/items' }])} />

      <button type="button" onClick={() => navigate('/products/items')} className="mb-3 inline-flex items-center gap-1.5 text-[12.6px] font-semibold text-fg-muted hover:text-fg">
        <ArrowLeft className="size-4" />Items
      </button>

      <ItemHeader item={item} />

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Variants item={item} />
        <About item={item} />
      </div>
    </>
  )
}

function ItemHeader({ item }: { item: Item }) {
  const navigate = useNavigate()
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-md bg-brand-50 text-brand-600">
          <Package className="size-7" />
        </span>
        <div className="min-w-0 flex-1 basis-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="m-0 text-[22px] font-bold leading-tight tracking-[-.015em]">{item.name}</h1>
            <Badge tone={item.isActive ? 'success' : 'danger'}>{item.isActive ? 'Active' : 'Inactive'}</Badge>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.6px] text-fg-muted">
            {item.code && <span className="rounded-sm bg-sunken px-2 py-0.5 font-mono text-[12px]">{item.code}</span>}
            <span>{item.itemCategory?.name ?? 'No category'}</span>
            <span aria-hidden>·</span>
            <span>{item.variantCount ?? 0} {item.variantCount === 1 ? 'variant' : 'variants'}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" leftIcon={<Pencil />} onClick={() => openManageItemMaster(item)}>Edit item</Button>
          {item.isActive && (
            <Button leftIcon={<Plus />} onClick={() => navigate(`/products/variants/new?item=${item.id}`)}>Add variant</Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function About({ item }: { item: Item }) {
  return (
    <Card className="p-4 lg:sticky lg:top-0">
      <h2 className="m-0 mb-3 text-[13px] font-bold">About this item</h2>
      <p className="m-0 whitespace-pre-wrap text-[13px] text-fg-muted">{item.description || 'No description yet.'}</p>
      <dl className="m-0 mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 border-t border-line pt-3 text-[12.6px]">
        <dt className="text-fg-subtle">Code</dt><dd className="m-0 text-right">{item.code || '—'}</dd>
        <dt className="text-fg-subtle">Category</dt><dd className="m-0 text-right">{item.itemCategory?.name ?? '—'}</dd>
      </dl>
      {item.descriptionURL && (
        <a href={item.descriptionURL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[12.6px] font-semibold text-brand-600 hover:underline">
          <ExternalLink className="size-3.5" />Reference link
        </a>
      )}
    </Card>
  )
}

function Variants({ item }: { item: Item }) {
  const navigate = useNavigate()
  const [showDeleted, setShowDeleted] = useState(false)
  const [search, setSearch] = useState('')
  const { data, isLoading } = variantsApi.useList({ itemId: item.id, isActive: !showDeleted, pageSize: MAX_VARIANTS, pageNumber: 1 })

  // By code, so they stay in the order they were added.
  const all = [...(data?.rows ?? [])].sort((a, b) => (a.code ?? '').localeCompare(b.code ?? '', undefined, { numeric: true }))
  const q = search.trim().toLowerCase()
  const rows = q ? all.filter((v) => `${v.name} ${v.code ?? ''}`.toLowerCase().includes(q)) : all
  const add = () => navigate(`/products/variants/new?item=${item.id}`)

  return (
    <section aria-label="Variants" className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="m-0 text-[15px] font-bold">{showDeleted ? 'Deleted variants' : 'Variants'}</h2>
        {all.length > 0 && <Badge tone="neutral">{data?.totalEntities ?? all.length}</Badge>}
        <div className="flex-1" />
        {all.length > 5 && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-subtle" />
            <Input aria-label="Search variants" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search variants" className="w-48 pl-8" />
          </div>
        )}
        <label className="flex items-center gap-2 text-[12.6px] text-fg-muted">
          <Switch checked={showDeleted} onChange={setShowDeleted} aria-label="Show deleted variants" />
          Show deleted
        </label>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>
      ) : rows.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <Boxes className="size-9 text-fg-subtle" />
          <p className="m-0 text-[14px] font-semibold">{q ? 'No variant matches your search' : showDeleted ? 'Nothing has been deleted' : 'No variants yet'}</p>
          {!q && !showDeleted && item.isActive && (
            <>
              <p className="m-0 max-w-sm text-[12.6px] text-fg-muted">Add one for each size, grade or colour you buy and sell separately.</p>
              <Button className="mt-2" leftIcon={<Plus />} onClick={add}>Add first variant</Button>
            </>
          )}
        </Card>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {rows.map((v) => <VariantCard key={v.id} variant={v} itemId={item.id} />)}
        </ul>
      )}

      {(data?.totalEntities ?? 0) > MAX_VARIANTS && (
        <p className="m-0 mt-3 text-[12px] text-fg-subtle">Showing the first {MAX_VARIANTS}. See all of them under Settings → Item Variants.</p>
      )}
    </section>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-[.04em] text-fg-subtle">{label}</dt>
      <dd className="m-0 break-words text-[13px]">{children}</dd>
    </div>
  )
}

function VariantCard({ variant: v, itemId }: { variant: Variant; itemId: string }) {
  const navigate = useNavigate()
  const { mutateAsync: setStatus } = variantsApi.useSetStatus()
  const edit = () => navigate(`/products/variants/${v.id}/edit?item=${itemId}`)
  const makers = v.manufacturers ?? []

  const toggle = () =>
    confirm({
      title: `${v.isActive ? 'Delete' : 'Restore'} ${v.name}`,
      message: `Are you sure you want to ${v.isActive ? 'delete' : 'restore'} this variant?`,
      confirmLabel: v.isActive ? 'Delete' : 'Restore',
      tone: v.isActive ? 'danger' : 'success',
      onConfirm: async () => { await setStatus({ id: v.id, isActive: !v.isActive }).catch(() => undefined) },
    })

  return (
    <li>
      <Card className={cn('p-4', !v.isActive && 'opacity-75')}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="m-0 text-[14.5px] font-semibold">{v.name}</h3>
              <span className="rounded-sm bg-sunken px-1.5 py-0.5 font-mono text-[11.5px] text-fg-muted">{v.code}</span>
              {v.hazardousType?.name && <Badge tone="warning">{v.hazardousType.name}</Badge>}
              {!v.isActive && <Badge tone="danger">Deleted</Badge>}
            </div>
          </div>
          {v.isActive ? (
            <div className="flex gap-1">
              <IconButton type="button" size="sm" icon={<Pencil className="size-4" />} aria-label={`Edit ${v.name}`} title="Edit" onClick={edit} />
              <IconButton type="button" size="sm" icon={<Trash2 className="size-4" />} aria-label={`Delete ${v.name}`} title="Delete" onClick={toggle} className="text-danger hover:text-danger" />
            </div>
          ) : (
            <Button type="button" size="sm" variant="secondary" leftIcon={<RotateCcw />} onClick={toggle}>Restore</Button>
          )}
        </div>

        <dl className="m-0 mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Fact label="Selling price">{formatMoney(v.sellingPrice)}</Fact>
          <Fact label="In stock">{v.quantity == null ? 'Not entered' : `${formatQty(v.quantity)} ${v.primaryUnit?.name ?? ''}`}</Fact>
          <Fact label="Unit">
            <span className="inline-flex items-center gap-1">
              {v.primaryUnit?.name ?? '—'}
              {v.secondaryUnit && (<><ArrowRight className="size-3 text-fg-subtle" />{v.secondaryUnit.name}</>)}
            </span>
          </Fact>
          <Fact label="HSN">{v.hsnCode || '—'}</Fact>
          <Fact label="Tax">{v.isTaxable ? 'Taxable' : 'Non-taxable'}</Fact>
        </dl>

        {makers.map((m) => (
          <div key={m.manufacturerId} className="mt-3 border-t border-line pt-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 text-[12.6px]">
              <Factory className="size-3.5 text-fg-subtle" />
              <span className="font-semibold">{m.manufacturer?.name}</span>
              <span className="text-fg-muted">{m.model}</span>
              {m.isDiscontinued && <Badge tone="warning">Discontinued</Badge>}
              {!m.isActive && <Badge tone="danger">Inactive</Badge>}
            </div>
            {(v.secondaryUnit || !!m.attributes?.length) && (
              <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {m.attributes?.map((a) => (
                  <Fact key={a.itemAttributeId} label={a.itemAttribute?.name ?? 'Attribute'}>{a.value || '—'}</Fact>
                ))}
                {v.secondaryUnit && (
                  <Fact label="Conversion">1 {v.primaryUnit?.name} = {m.primaryToSecondaryUnitRate} {v.secondaryUnit.name}</Fact>
                )}
              </dl>
            )}
          </div>
        ))}
      </Card>
    </li>
  )
}
