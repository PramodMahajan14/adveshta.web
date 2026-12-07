import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import type { GridColumn } from 'pam-grid'
import { categoriesApi, itemTypesApi, itemsApi, variantsApi } from './api'
import type { Category, Item, ItemType, Variant } from './api'
import { MasterGrid, homeInventoryCrumbs, statusColumn } from './MasterGrid'
import { openManageItemCategory, openManageItemMaster, openManageItemType } from './windows'

const link = 'text-brand-600 font-medium'

/* ── Item Category ─────────────────────────────────────────────────────────────────────────────── */
export function ItemCategoriesPage() {
  const columns = useMemo<GridColumn<Category>[]>(() => [
    { key: 'name', title: 'Category Name', order: 1, sortable: true },
    { key: 'description', title: 'Description', order: 2 },
    statusColumn<Category>(),
  ], [])
  // console.log(categoriesApi.useList({10,1}))
  return (
    <MasterGrid<Category>
      entity="Item Category" addLabel="Add New Item Category" columns={columns}
      useList={categoriesApi.useList} useSetStatus={categoriesApi.useSetStatus}
      onAdd={() => openManageItemCategory()} onEdit={openManageItemCategory}
      breadcrumb={homeInventoryCrumbs('Item Category')}
    />
  )
}

/* ── Item Type ─────────────────────────────────────────────────────────────────────────────────── */
export function ItemTypesPage() {
  const columns = useMemo<GridColumn<ItemType>[]>(() => [
    { key: 'name', title: 'Item Type', order: 1, sortable: true },
    { key: 'itemCategory', title: 'Item Category', order: 2, sortable: true, render: (r) => r.itemCategory?.name ?? '—' },
    { key: 'description', title: 'Description', order: 3 },
    statusColumn<ItemType>(),
  ], [])
  return (
    <MasterGrid<ItemType>
      entity="Item Type" addLabel="Add New Item Type" columns={columns}
      useList={itemTypesApi.useList} useSetStatus={itemTypesApi.useSetStatus}
      onAdd={() => openManageItemType()} onEdit={openManageItemType}
      breadcrumb={homeInventoryCrumbs('Item Type')}
    />
  )
}

/* ── Item Master ───────────────────────────────────────────────────────────────────────────────── */
export function ItemMastersPage() {
  const navigate = useNavigate()
  const goToDetails = (row: Item) => row.isActive && navigate(`/products/items/${row.id}`)
  const columns = useMemo<GridColumn<Item>[]>(() => [
    { key: 'code', title: 'Code', order: 1, sortable: true, groupable: true, onCellClick: goToDetails, render: (r) => <span className={link}>{r.code || '-'}</span> },
    { key: 'name', title: 'Item Name', order: 2, sortable: true, groupable: true },
    { key: 'itemCategory', title: 'Category', order: 3, sortable: true, render: (r) => r.itemCategory?.name ?? '—' },
    { key: 'description', title: 'Description', order: 4 },
    statusColumn<Item>(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [])
  return (
    <MasterGrid<Item>
      entity="Item Master" addLabel="Add New Item Master" columns={columns}
      useList={itemsApi.useList} useSetStatus={itemsApi.useSetStatus}
      onAdd={() => openManageItemMaster()} onEdit={openManageItemMaster} onView={goToDetails}
      isDeletable={(r) => (r.variantCount ?? 0) === 0}
      breadcrumb={homeInventoryCrumbs('Item Master')}

    />
  )
}

/* ── Item Variant (create/edit are full pages) ─────────────────────────────────────────────────── */
export const variantColumns = (onCellClick?: (row: Variant) => void): GridColumn<Variant>[] => [
  { key: 'code', title: 'Variant Code', order: 1, sortable: true, onCellClick, render: (r) => <span className={link}>{r.code || '—'}</span> },
  { key: 'itemName', title: 'Item Name', order: 2, sortable: true, groupable: true, render: (r) => r.item?.name ?? '—' },
  { key: 'name', title: 'Variant Name', order: 3, sortable: true },
  { key: 'itemCategory', title: 'Category', order: 4, sortable: true, render: (r) => r.itemCategory?.name ?? '—' },
  { key: 'primaryUnit', title: 'Primary Unit', order: 5, sortable: true, render: (r) => r.primaryUnit?.name ?? '—' },
  {
    key: 'secondaryUnit', title: 'Secondary Unit', order: 6, sortable: true,
    render: (r) => (r.secondaryUnit ? `${r.secondaryUnit.name ?? ''}${r.secondaryUnit.symbol ? ` (${r.secondaryUnit.symbol})` : ''}` : '—'),
  },
  { key: 'hsnCode', title: 'HSN', order: 7, render: (r) => r.hsnCode || '—' },
  statusColumn<Variant>(),
]

export function ItemVariantsPage() {
  const navigate = useNavigate()
  const edit = (row: Variant) => navigate(`/products/variants/${row.id}/edit`)
  const columns = useMemo(() => variantColumns(edit), [])  // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <MasterGrid<Variant>
      entity="Item Variant" addLabel="Add New Item Variant" columns={columns}
      useList={variantsApi.useList} useSetStatus={variantsApi.useSetStatus}
      onAdd={() => navigate('/products/variants/new')} onEdit={edit}
      breadcrumb={homeInventoryCrumbs('Item Variant')}
    />
  )
}
