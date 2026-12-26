import { z } from 'zod'

const pick = (message: string) => z.string().min(1, message)

/** Everything the onboarding screen collects. This is the payload the API will receive. */
export const onboardingSchema = z.object({
  // Step 1: business identity
  industry: pick('Select your industry'),
  offeringType: pick('Select what you sell'),
  segment: pick('Select who you sell to'),
  legalStructure: z.string(),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .refine((v) => v === '' || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v), 'Enter a valid 15-character GSTIN, or leave it empty'),

  // Step 2: operations
  operations: z.array(z.string()).min(1, 'Select at least one'),

  // Step 3: size and structure
  teamSize: pick('Select your team size'),
  locationCount: pick('Select the number of locations'),
  warehouseCount: pick('Select the number of warehouses'),
  hasDepartments: z.boolean(),

  // Step 4: inventory
  keepsStock: z.boolean(),
  buysFromSuppliers: z.boolean(),
  multipleUnits: z.boolean(),
  variants: z.boolean(),
  batchOrSerial: z.boolean(),

  // Step 5: requirements
  modules: z.array(z.string()).min(1, 'Select at least one'),
  /** True once the user changes the suggested modules, so we stop overwriting their choice. */
  modulesEdited: z.boolean(),
})

export type OnboardingAnswers = z.infer<typeof onboardingSchema>

export const emptyAnswers: OnboardingAnswers = {
  industry: '',
  offeringType: '',
  segment: '',
  legalStructure: '',
  gstin: '',
  operations: [],
  teamSize: '',
  locationCount: '',
  warehouseCount: '',
  hasDepartments: false,
  keepsStock: true,
  buysFromSuppliers: true,
  multipleUnits: false,
  variants: false,
  batchOrSerial: false,
  modules: [],
  modulesEdited: false,
}
