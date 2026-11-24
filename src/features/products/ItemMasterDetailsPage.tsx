import type { ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Boxes, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { itemsApi, variantsApi } from './api'
import { MasterGrid, homeInventoryCrumbs } from './MasterGrid'
import { variantColumns } from './pages'
import { openManageItemMaster } from './windows'
import { PageHeader } from '@/components/layout/PageHeader'
import { useMemo } from 'react'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-1.5 text-[13px]">
      <span className="text-[11.5px] font-semibold uppercase tracking-[.03em] text-fg-subtle">{label}</span>
      <span className="text-fg">{children}</span>
    </div>
  )
}

/** Item info + its variants grid (server-filtered by itemId); "Add Variant" arrives pre-bound to this item. */
export function ItemMasterDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { data: details, isLoading } = itemsApi.useDetail(id)

  const edit = (variantId: string) => navigate(`/products/variants/${variantId}/edit?item=${id}`)
  const columns = useMemo(() => variantColumns((r) => edit(r.id)).filter((c) => c.key !== 'itemName' && c.key !== 'itemCategory'), [id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading || !details) {
    return (
      <Card className="p-5 flex flex-col gap-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </Card>
    )
  }

  const services = (details.services ?? []).filter((s) => s.isActive !== false).map((s) => s.service?.name ?? s.name).filter(Boolean)

  return (
    <>
      <PageHeader breadcrumb={homeInventoryCrumbs('Item Master Details', [{ label: 'Item Master', to: '/products/items' }])} />

      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => navigate('/products/items')} className="inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-[12.6px] font-semibold hover:bg-sunken">
          <ArrowLeft className="size-4" />Back to Grid
        </button>
        <button type="button" onClick={() => openManageItemMaster(details)} className="inline-flex items-center gap-2 rounded-md border border-brand-300 bg-brand-50 px-3 py-1.5 text-[12.6px] font-semibold text-brand-600 hover:bg-brand-100">
          <Pencil className="size-3.5" />Edit Item Master
        </button>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
          <span className="text-[13px] font-semibold">Item Code: <span className="text-brand-600">{details.code || '—'}</span></span>
          <Badge tone={details.isActive ? 'success' : 'danger'}>{details.isActive ? 'Active' : 'Inactive'}</Badge>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
          <Row label="Item Name">{details.name || '—'}</Row>
          <Row label="Category">{details.itemCategory?.name || '—'}</Row>
          {services.length > 0 && <Row label="Services">{services.join(', ')}</Row>}
          {details.descriptionURL && (
            <Row label="Reference URL"><a href={details.descriptionURL} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{details.descriptionURL}</a></Row>
          )}
        </div>
        <div className="mt-3 flex flex-col gap-0.5 text-[13px]">
          <span className="text-[11.5px] font-semibold uppercase tracking-[.03em] text-fg-subtle">Description</span>
          <span className="text-fg whitespace-pre-wrap">{details.description || 'N/A'}</span>
        </div>
      </Card>

      <Card className="pam-grid-scope mt-4" style={{ minHeight: 360 }}>
        <div className="p-4 pb-0 flex items-center gap-2">
          <Boxes className="size-4 text-fg-subtle" />
          <h4 className="m-0 text-[13px] font-semibold">Item Variants</h4>
        </div>
        <MasterGrid
          entity="Item Variant" addLabel="Add Variant" columns={columns}
          useList={variantsApi.useList} useSetStatus={variantsApi.useSetStatus}
          extraParams={{ itemId: id }}
          onAdd={() => navigate(`/products/variants/new?item=${id}`)} onEdit={(r) => edit(r.id)}
        />
      </Card>
    </>
  )
}
