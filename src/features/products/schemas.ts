import { z } from 'zod'

/* Same rules as marco.pms.web-ts (itemCategorySchema / itemTypeSchema / itemMasterSchema). */
export const itemCategorySchema = z.object({
  name: z.string().trim().min(1, { message: 'Name is required' }).max(100, { message: 'Name cannot exceed 100 characters' }),
  description: z.string().trim().min(1, { message: 'Description is required' }),
})

export const itemTypeSchema = z.object({
  name: z.string().trim().min(1, { message: 'Item Type Name is required' }),
  itemCategoryId: z.string().trim().min(1, { message: 'Item Category is required' }),
  description: z.string().trim().min(1, { message: 'Description is required' }),
})

export const itemMasterSchema = z.object({
  name: z.string().trim().min(1, { message: 'Item name is required' }).max(200, { message: 'Name cannot exceed 200 characters' }),
  // .regex(/^[A-Za-z\s,/]+$/, { message: 'Name can only contain letters, spaces, commas (,) and forward slashes (/)' }),
  itemCategoryId: z.string().trim().min(1, { message: 'Item Category is required' }),
  code: z.string().trim().min(1, { message: 'Code is required' }).max(10, { message: 'Code cannot exceed 10 characters' }),
  description: z.string().trim().min(1, { message: 'Description is required' }),
  descriptionURL: z.string().trim().url({ message: 'Must be a valid URL' }).or(z.literal('')),
  profile: z.instanceof(File).nullable(),
  // services: z.array(z.string()),
})

const manufacturer = z.object({
  manufacturerId: z.string().min(1, { message: 'Manufacturer is required' }),
  model: z.string().trim().min(1, { message: 'Model is required' }),
  isActive: z.boolean(),
  isDiscontinued: z.boolean(),
  primaryToSecondaryUnitRate: z.number({ error: 'Must be a valid number' }).min(0, { message: 'Rate cannot be negative' }),
  attributes: z.array(z.object({ itemAttributeId: z.string().min(1, { message: 'Attribute is required' }), value: z.string().optional() })),
})

export const itemVariantSchema = z.object({
  itemId: z.string().min(1, { message: 'Item is required' }),
  name: z.string().min(1, { message: 'Variant name is required' }),
  primaryUnitId: z.string().min(1, { message: 'Primary Unit is required' }),
  secondaryUnitId: z.string(),
  hazardousTypeId: z.string(),
  hsnCode: z.string(),
  isTaxable: z.boolean(),
  sellingPrice: z.string().regex(/^(\d{1,9}(\.\d{1,2})?)?$/, { message: 'Enter a price like 180 or 180.50' }),
  manufacturers: z.array(manufacturer).min(1, { message: 'At least one manufacturer is required' }),
}).superRefine((d, ctx) => {
  const ids = d.manufacturers.map((m) => m.manufacturerId)
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', message: 'Duplicate manufacturers are not allowed', path: ['manufacturers'] })
  if (d.primaryUnitId && d.secondaryUnitId && d.primaryUnitId === d.secondaryUnitId)
    ctx.addIssue({ code: 'custom', message: 'Secondary Unit cannot be the same as Primary Unit', path: ['secondaryUnitId'] })
  d.manufacturers.forEach((m, i) => {
    if (d.secondaryUnitId && !(m.primaryToSecondaryUnitRate > 0))
      ctx.addIssue({ code: 'custom', message: 'Enter the unit conversion', path: ['manufacturers', i, 'primaryToSecondaryUnitRate'] })
    const a = m.attributes.map((x) => x.itemAttributeId).filter(Boolean)
    if (new Set(a).size !== a.length) ctx.addIssue({ code: 'custom', message: 'Duplicate attributes are not allowed', path: ['manufacturers', i, 'attributes'] })
  })
})

export const unitSchema = z.object({
  name: z.string().trim().min(1, { message: 'Name is required' }).max(100),
  symbol: z.string().trim().min(1, { message: 'Symbol is required' }).max(20),
  unitType: z.string().min(1, { message: 'Unit type is required' }),
  description: z.string().trim().max(400),
})

export const itemAttributeSchema = z.object({
  name: z.string().trim().min(1, { message: 'Name is required' }).max(200),
  dataTypeId: z.string().min(1, { message: 'Data type is required' }),
  allowableValues: z.string().max(2000),
})

export const manufacturerSchema = z.object({
  name: z.string().trim().min(1, { message: 'Name is required' }).max(200),
})
