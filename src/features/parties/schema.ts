import { z } from 'zod'

const phone = z.string().regex(/^\s*(\+?[0-9 -]{6,20})?\s*$/, 'Enter a valid phone number')
const email = z.union([z.literal(''), z.email('Enter a valid email')])
export const partySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  isCustomer: z.boolean(),
  isSupplier: z.boolean(),
  phone,
  email,
  gstin: z.string().regex(/^\s*(\d{2}[A-Za-z]{5}\d{4}[A-Za-z][1-9A-Za-z][Zz][0-9A-Za-z])?\s*$/, 'Enter a valid 15-character GSTIN'),
  addresses: z.array(z.object({
    label: z.string().max(50), line1: z.string().trim().min(1, 'Address is required').max(300), city: z.string().max(100), state: z.string().max(100),
    pincode: z.string().regex(/^\s*([0-9]{6})?\s*$/, 'Pincode is 6 digits'), isDefault: z.boolean(),
  })),
  contacts: z.array(z.object({ name: z.string().trim().min(1, 'Name is required').max(150), designation: z.string().max(100), phone, email })),
}).refine((d) => d.isCustomer || d.isSupplier, { message: 'Choose customer, supplier or both', path: ['isCustomer'] })

export const blankAddress = { label: '', line1: '', city: '', state: '', pincode: '', isDefault: false }
export const blankContact = { name: '', designation: '', phone: '', email: '' }

