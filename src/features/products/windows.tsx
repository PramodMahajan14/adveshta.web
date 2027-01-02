import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Factory, Layers, Package, Plus, Ruler, Shapes, Tags } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { Field } from '@/components/forms/Field'
import { Input, Textarea } from '@/components/forms/controls'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { UNIT_TYPES, attributesApi, categoriesApi, itemTypesApi, itemsApi, manufacturersApi, unitsApi, useCategoryOptions, useDataTypeOptions } from './api'
import type { Category, CategoryInput, Item, ItemAttribute, ItemAttributeInput, ItemInput, ItemType, ItemTypeInput, Manufacturer, ManufacturerInput, Unit, UnitInput } from './api'
import { FormFooter, SelectCtl } from './formKit'
import { itemAttributeSchema, itemCategorySchema, itemMasterSchema, itemTypeSchema, manufacturerSchema, unitSchema } from './schemas'
import { useDebounce } from '@/lib/hooks/useDebounce'
import { FilePicker } from '@/components/forms/FilePicker'

/* Each master's create/edit form opens as a window (not a route), like the reference. */

/* ── Item Category ─────────────────────────────────────────────────────────────────────────────── */
export function openManageItemCategory(record?: Category) {
  openWindow({
    id: 'manage-item-category', title: record ? 'Edit Item Category' : 'Create Item Category', icon: <Layers />, size: 'sm',
    render: (ctx) => <ManageItemCategory ctx={ctx} record={record} />,
  })
}

function ManageItemCategory({ ctx, record }: { ctx: WindowContext; record?: Category }) {
  const { register, handleSubmit, formState: { errors } } = useForm<CategoryInput>({
    resolver: zodResolver(itemCategorySchema), defaultValues: { name: record?.name ?? '', description: record?.description ?? '' },
  })
  const create = categoriesApi.useCreate(ctx.close)
  const update = categoriesApi.useUpdate(ctx.close)
  const saving = create.isPending || update.isPending
  const onSubmit = (payload: CategoryInput) => (record ? update.mutate({ id: record.id, payload }) : create.mutate(payload))
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Category Name" required error={errors.name?.message}><Input {...register('name')} placeholder="e.g. Cement, Steel, Electrical" /></Field>
        <Field label="Description" required error={errors.description?.message} className="mb-0">
          <Textarea rows={3} {...register('description')} placeholder="Provide a brief description of the item category" />
        </Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={saving} />
    </form>
  )
}

/* ── Item Type ─────────────────────────────────────────────────────────────────────────────────── */
export function openManageItemType(record?: ItemType) {
  openWindow({
    id: 'manage-item-type', title: record ? 'Edit Item Type' : 'Create Item Type', icon: <Shapes />, size: 'sm',
    render: (ctx) => <ManageItemType ctx={ctx} record={record} />,
  })
}

function ManageItemType({ ctx, record }: { ctx: WindowContext; record?: ItemType }) {
  const { register, control, handleSubmit, formState: { errors } } = useForm<ItemTypeInput>({
    resolver: zodResolver(itemTypeSchema),
    defaultValues: { name: record?.name ?? '', itemCategoryId: record?.itemCategory?.id ?? '', description: record?.description ?? '' },
  })
  const { data: categories = [], isLoading } = useCategoryOptions()
  const create = itemTypesApi.useCreate(ctx.close)
  const update = itemTypesApi.useUpdate(ctx.close)
  const saving = create.isPending || update.isPending
  const onSubmit = (payload: ItemTypeInput) => (record ? update.mutate({ id: record.id, payload }) : create.mutate(payload))
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Item Type Name" required error={errors.name?.message}><Input {...register('name')} placeholder="e.g. OPC Cement" /></Field>
        <Field label="Item Category" required error={errors.itemCategoryId?.message}>
          <SelectCtl control={control} name="itemCategoryId" options={categories} placeholder="Select Category" searchable loading={isLoading} />
        </Field>
        <Field label="Description" required error={errors.description?.message} className="mb-0">
          <Textarea rows={3} {...register('description')} placeholder="Provide a brief description of the item type" />
        </Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={saving} />
    </form>
  )
}

/* ── Item Master ───────────────────────────────────────────────────────────────────────────────── */
export function openManageItemMaster(record?: Item) {
  openWindow({
    id: 'manage-item-master', title: record ? 'Edit Item Master' : 'Create Item Master', icon: <Package />, size: 'md',
    render: (ctx) => <ManageItemMaster ctx={ctx} record={record} />,
  })
}
function ManageItemMaster({ ctx, record }: { ctx: WindowContext; record?: Item }) {
  const [search, setSearch] = useState("");
  const searched = useDebounce<string>(search)
  const { data: detail } = itemsApi.useDetail(record?.id)
  const item = detail ?? record
  const { data: categories = [], isLoading: loadingCategories } = useCategoryOptions(searched)
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<ItemInput>({
    resolver: zodResolver(itemMasterSchema),
    defaultValues: { name: '', itemCategoryId: '', description: '', descriptionURL: '', profile: null },
  })
  // The list row has no service links; once the full record arrives it replaces the row in the form.
  useEffect(() => {
    if (!item) return
    reset({
      name: item.name ?? '', itemCategoryId: item.itemCategory?.id ?? '', description: item.description ?? '', descriptionURL: item.descriptionURL ?? '', code: item.code ?? '', profile: null
    })
  }, [item, reset])

  const create = itemsApi.useCreate(ctx.close)
  const update = itemsApi.useUpdate(ctx.close)
  const saving = create.isPending || update.isPending

  const onSubmit = (values: ItemInput) => {
    if (record) {
      update.mutate({ id: record.id, payload: { ...values } as unknown as ItemInput })
    } else {
      create.mutate({ ...values } as unknown as ItemInput)
    }
  }


  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Item Name" required error={errors.name?.message}><Input {...register('name')} placeholder="Cement, Steel Rod, PVC Pipe" /></Field>
        <Field label="Code" required error={errors.code?.message}><Input {...register('code')} placeholder="MHD-34,POLO" /></Field>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[12.6px] font-semibold text-fg">Item Category<span className="text-danger"> *</span></label>
            <IconButton type="button" size="sm" icon={<Plus className="size-3.5" />} aria-label="Add new category" onClick={() => openManageItemCategory()} />
          </div>
          <SelectCtl control={control} name="itemCategoryId" onSearch={(e) => setSearch(e)} onApi={true} options={categories} placeholder="Select Category" searchable loading={loadingCategories} />
          {errors.itemCategoryId && <div className="text-[11.5px] text-danger mt-1.5">{errors.itemCategoryId.message}</div>}
        </div>
        <Field label="Description" required error={errors.description?.message}>
          <Textarea rows={3} {...register('description')} placeholder="Provide a brief description of this item" />
        </Field>
        <Field label="Description URL" error={errors.descriptionURL?.message} className="mb-0">
          <Input {...register('descriptionURL')} type="url" placeholder="https://example.com/item-spec" />
        </Field>

        <Field label="Image" error={errors.descriptionURL?.message} className="mt-2">
          <FilePicker control={control} name='profile'
            accept="image/png,image/jpeg,image/webp" />
        </Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={saving} />
    </form>
  )
}

/* ── Unit of measure ───────────────────────────────────────────────────────────────────────────── */
export function openManageUnit(record?: Unit) {
  openWindow({
    id: 'manage-unit', title: record ? 'Edit Unit' : 'Create Unit', icon: <Ruler />, size: 'sm',
    render: (ctx) => <ManageUnit ctx={ctx} record={record} />,
  })
}

function ManageUnit({ ctx, record }: { ctx: WindowContext; record?: Unit }) {
  const { register, control, handleSubmit, formState: { errors } } = useForm<UnitInput>({
    resolver: zodResolver(unitSchema),
    defaultValues: { name: record?.name ?? '', symbol: record?.symbol ?? '', unitType: record?.unitType ?? '', description: record?.description ?? '' },
  })
  const create = unitsApi.useCreate(ctx.close)
  const update = unitsApi.useUpdate(ctx.close)
  const onSubmit = (payload: UnitInput) => (record ? update.mutate({ id: record.id, payload }) : create.mutate(payload))
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Unit Name" required error={errors.name?.message}><Input {...register('name')} placeholder="e.g. Bag, Bundle, Foot" /></Field>
        <Field label="Symbol" required error={errors.symbol?.message}><Input {...register('symbol')} placeholder="e.g. bag, ft" /></Field>
        <Field label="Unit Type" required error={errors.unitType?.message}>
          <SelectCtl control={control} name="unitType" options={UNIT_TYPES.map((t) => ({ value: t, label: t }))} placeholder="Select Type" />
        </Field>
        <Field label="Description" error={errors.description?.message} className="mb-0"><Textarea rows={2} {...register('description')} /></Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={create.isPending || update.isPending} />
    </form>
  )
}

/* ── Item attribute ────────────────────────────────────────────────────────────────────────────── */
export function openManageAttribute(record?: ItemAttribute) {
  openWindow({
    id: 'manage-item-attribute', title: record ? 'Edit Item Attribute' : 'Create Item Attribute', icon: <Tags />, size: 'sm',
    render: (ctx) => <ManageAttribute ctx={ctx} record={record} />,
  })
}

function ManageAttribute({ ctx, record }: { ctx: WindowContext; record?: ItemAttribute }) {
  const { data: dataTypes = [], isLoading } = useDataTypeOptions()
  const { register, control, handleSubmit, formState: { errors } } = useForm<ItemAttributeInput>({
    resolver: zodResolver(itemAttributeSchema),
    defaultValues: { name: record?.name ?? '', dataTypeId: record?.dataTypeId ?? '', allowableValues: record?.allowableValues ?? '' },
  })
  const create = attributesApi.useCreate(ctx.close)
  const update = attributesApi.useUpdate(ctx.close)
  const onSubmit = (payload: ItemAttributeInput) => (record ? update.mutate({ id: record.id, payload }) : create.mutate(payload))
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Attribute Name" required error={errors.name?.message}><Input {...register('name')} placeholder="e.g. Size, Colour, Grade" /></Field>
        <Field label="Data Type" required error={errors.dataTypeId?.message}>
          <SelectCtl control={control} name="dataTypeId" options={dataTypes} placeholder="Select Data Type" loading={isLoading} />
        </Field>
        <Field label="Allowed Values" error={errors.allowableValues?.message} hint="Comma separated. Leave empty to allow any value." className="mb-0">
          <Input {...register('allowableValues')} placeholder="Red, Green, Blue" />
        </Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={create.isPending || update.isPending} />
    </form>
  )
}

/* ── Manufacturer ──────────────────────────────────────────────────────────────────────────────── */
export function openManageManufacturer(record?: Manufacturer) {
  openWindow({
    id: 'manage-manufacturer', title: record ? 'Edit Manufacturer' : 'Create Manufacturer', icon: <Factory />, size: 'sm',
    render: (ctx) => <ManageManufacturer ctx={ctx} record={record} />,
  })
}

function ManageManufacturer({ ctx, record }: { ctx: WindowContext; record?: Manufacturer }) {
  const { register, handleSubmit, formState: { errors } } = useForm<ManufacturerInput>({
    resolver: zodResolver(manufacturerSchema), defaultValues: { name: record?.name ?? '' },
  })
  const create = manufacturersApi.useCreate(ctx.close)
  const update = manufacturersApi.useUpdate(ctx.close)
  const onSubmit = (payload: ManufacturerInput) => (record ? update.mutate({ id: record.id, payload }) : create.mutate(payload))
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Manufacturer Name" required error={errors.name?.message} className="mb-0"><Input {...register('name')} placeholder="e.g. Astral, Supreme" /></Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={create.isPending || update.isPending} />
    </form>
  )
}
