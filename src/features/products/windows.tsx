import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Layers, Package, Plus, Shapes } from 'lucide-react'
import { IconButton } from '@/components/ui/IconButton'
import { Field } from '@/components/forms/Field'
import { Input, Textarea } from '@/components/forms/controls'
import { MultiSelect } from '@/components/forms/MultiSelect'
import { openWindow, type WindowContext } from '@/store/useWindowStore'
import { categoriesApi, itemTypesApi, itemsApi, useCategoryOptions, useServiceOptions } from './api'
import type { Category, CategoryInput, Item, ItemInput, ItemType, ItemTypeInput } from './api'
import { FormFooter, SelectCtl } from './formKit'
import { itemCategorySchema, itemMasterSchema, itemTypeSchema } from './schemas'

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

const serviceIdOf = (s: NonNullable<Item['services']>[number]) => s.serviceId ?? s.id ?? s.service?.id

function ManageItemMaster({ ctx, record }: { ctx: WindowContext; record?: Item }) {
  const { data: detail } = itemsApi.useDetail(record?.id)
  const item = detail ?? record
  const { data: categories = [], isLoading: loadingCategories } = useCategoryOptions()
  const { data: services = [], isLoading: loadingServices } = useServiceOptions()

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<ItemInput>({
    resolver: zodResolver(itemMasterSchema),
    defaultValues: { name: '', itemCategoryId: '', description: '', descriptionURL: '', services: [] },
  })
  // The list row has no service links; once the full record arrives it replaces the row in the form.
  useEffect(() => {
    if (!item) return
    reset({
      name: item.name ?? '', itemCategoryId: item.itemCategory?.id ?? '', description: item.description ?? '', descriptionURL: item.descriptionURL ?? '',
      services: (item.services ?? []).filter((s) => s.isActive !== false).map(serviceIdOf).filter((v): v is string => !!v),
    })
  }, [item, reset])

  const create = itemsApi.useCreate(ctx.close)
  const update = itemsApi.useUpdate(ctx.close)
  const saving = create.isPending || update.isPending

  const onSubmit = (values: ItemInput) => {
    if (record) {
      // Keep every existing service link (flipping isActive to match the selection) and append new ones.
      const existing = item?.services ?? []
      const existingIds = existing.map(serviceIdOf).filter(Boolean)
      const old = existing.map((s) => ({ serviceId: serviceIdOf(s), isActive: values.services.includes(serviceIdOf(s) ?? '') }))
      const added = values.services.filter((id) => !existingIds.includes(id)).map((id) => ({ serviceId: id, isActive: true }))
      update.mutate({ id: record.id, payload: { ...values, services: [...old, ...added] } as unknown as ItemInput })
    } else {
      create.mutate({ ...values, services: values.services.map((id) => ({ serviceId: id, isActive: true })) } as unknown as ItemInput)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 p-5 overflow-y-auto">
        <Field label="Item Name" required error={errors.name?.message}><Input {...register('name')} placeholder="Cement, Steel Rod, PVC Pipe" /></Field>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[12.6px] font-semibold text-fg">Item Category<span className="text-danger"> *</span></label>
            <IconButton type="button" size="sm" icon={<Plus className="size-3.5" />} aria-label="Add new category" onClick={() => openManageItemCategory()} />
          </div>
          <SelectCtl control={control} name="itemCategoryId" options={categories} placeholder="Select Category" searchable loading={loadingCategories} />
          {errors.itemCategoryId && <div className="text-[11.5px] text-danger mt-1.5">{errors.itemCategoryId.message}</div>}
        </div>

        <Field label="Services" error={errors.services?.message as string | undefined}>
          <Controller name="services" control={control} render={({ field }) => (
            <MultiSelect options={services} value={field.value ?? []} onChange={field.onChange} placeholder="Select Services" emptyText={loadingServices ? 'Loading…' : 'No options'} loading={loadingServices} />
          )} />
        </Field>

        <Field label="Description" required error={errors.description?.message}>
          <Textarea rows={3} {...register('description')} placeholder="Provide a brief description of this item" />
        </Field>
        <Field label="Description URL" error={errors.descriptionURL?.message} className="mb-0">
          <Input {...register('descriptionURL')} type="url" placeholder="https://example.com/item-spec" />
        </Field>
      </div>
      <FormFooter onCancel={ctx.close} saving={saving} />
    </form>
  )
}
