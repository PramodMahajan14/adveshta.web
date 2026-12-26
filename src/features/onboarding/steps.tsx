import { Controller, useFormContext, useWatch } from 'react-hook-form'
import { Field } from '@/components/forms/Field'
import { Input } from '@/components/forms/controls'
import { Select } from '@/components/forms/Select'
import { Switch } from '@/components/ui'
import { ChoiceGroup, ToggleRow } from './controls'
import { useOnboardingOptions, type Choice } from './api'
import { MODULE_HINTS, OPERATION_HINTS } from './hints'
import { suggestScale } from './rules'
import { TemplateCard } from './TemplateCard'
import type { OnboardingAnswers } from './schema'

/** The page renders the steps only after the options have loaded. */
const useOptions = () => useOnboardingOptions().data!
const nameOf = (choices: Choice[], code: string) => choices.find((c) => c.code === code)?.name ?? '—'
const withHints = (choices: Choice[], hints: Record<string, string>) => choices.map((c) => ({ ...c, hint: hints[c.code] }))

type TextField = 'industry' | 'offeringType' | 'segment' | 'teamSize' | 'locationCount' | 'warehouseCount'
type FlagField = 'hasDepartments' | 'keepsStock' | 'buysFromSuppliers' | 'multipleUnits' | 'variants' | 'batchOrSerial'

function Single({ name, label, options, columns }: { name: TextField; label: string; options: Choice[]; columns?: 2 | 3 | 4 }) {
  const { control } = useFormContext<OnboardingAnswers>()
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ChoiceGroup label={label} options={options} columns={columns} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
      )}
    />
  )
}

function Flag({ name, label, hint }: { name: FlagField; label: string; hint: string }) {
  const { control } = useFormContext<OnboardingAnswers>()
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <ToggleRow label={label} hint={hint}>
          <Switch aria-label={label} checked={field.value} onChange={field.onChange} />
        </ToggleRow>
      )}
    />
  )
}

export function IdentityStep() {
  const { control, register, formState } = useFormContext<OnboardingAnswers>()
  const opt = useOptions()
  return (
    <>
      <Single name="industry" label="What is your business industry?" options={opt.industries} />
      <Single name="offeringType" label="What do you sell or provide?" options={opt.offeringTypes} />
      <Single name="segment" label="Who are your customers?" options={opt.segments} />
      <div className="grid gap-x-3 sm:grid-cols-2">
        <Field label="Legal structure" hint="Optional">
          <Controller
            control={control}
            name="legalStructure"
            render={({ field }) => (
              <Select
                clearable
                options={opt.legalStructures.map((o) => ({ value: o.code, label: o.name }))}
                value={field.value || null}
                onChange={(v) => field.onChange(v ?? '')}
              />
            )}
          />
        </Field>
        <Field label="GSTIN" htmlFor="gstin" hint="Optional" error={formState.errors.gstin?.message}>
          <Input id="gstin" maxLength={15} className="uppercase" {...register('gstin')} />
        </Field>
      </div>
    </>
  )
}

export function OperationsStep() {
  const { control } = useFormContext<OnboardingAnswers>()
  const opt = useOptions()
  return (
    <Controller
      control={control}
      name="operations"
      render={({ field, fieldState }) => (
        <ChoiceGroup multiple columns={2} label="How do you operate your business?" options={withHints(opt.operations, OPERATION_HINTS)} value={field.value} onChange={field.onChange} error={fieldState.error?.message} />
      )}
    />
  )
}

export function SizeStep() {
  const opt = useOptions()
  return (
    <>
      <Single name="teamSize" label="How many people work in your business?" options={opt.teamSizes} columns={4} />
      <Single name="locationCount" label="How many business locations do you have?" options={opt.locationCounts} />
      <Single name="warehouseCount" label="How many warehouses do you operate?" options={opt.warehouseCounts} columns={4} />
      <Flag name="hasDepartments" label="Separate departments" hint="For example sales, purchase and accounts" />
    </>
  )
}

export function InventoryStep() {
  const { control } = useFormContext<OnboardingAnswers>()
  const keepsStock = useWatch({ control, name: 'keepsStock' })
  return (
    <>
      <Flag name="keepsStock" label="Do you maintain stock?" hint="Goods you hold before selling or using them" />
      <Flag name="buysFromSuppliers" label="Do you purchase from suppliers?" hint="Record purchases and what you owe" />
      {keepsStock && (
        <>
          <Flag name="multipleUnits" label="Do you sell in different units?" hint="For example bought by box, sold by piece" />
          <Flag name="variants" label="Do you need product variants?" hint="Size, colour, grade and so on" />
          <Flag name="batchOrSerial" label="Do you track batches or serial numbers?" hint="Trace individual lots or units" />
        </>
      )}
    </>
  )
}

export function RequirementsStep() {
  const { control, setValue } = useFormContext<OnboardingAnswers>()
  const opt = useOptions()
  return (
    <>
      <p className="m-0 mb-4 text-[12.5px] text-fg-muted">We have selected what usually fits your answers. Change anything you like.</p>
      <Controller
        control={control}
        name="modules"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            multiple
            columns={2}
            label="What do you need to manage?"
            options={withHints(opt.modules, MODULE_HINTS)}
            value={field.value}
            onChange={(v) => {
              setValue('modulesEdited', true)
              field.onChange(v)
            }}
            error={fieldState.error?.message}
          />
        )}
      />
    </>
  )
}

export function ReviewStep({ onEdit }: { onEdit: (step: number) => void }) {
  const a = useWatch<OnboardingAnswers>() as OnboardingAnswers
  const opt = useOptions()
  const names = (choices: Choice[], codes: string[]) => codes.map((c) => nameOf(choices, c)).join(', ') || '—'
  const tracking = [
    a.multipleUnits && 'Multiple units',
    a.variants && 'Variants',
    a.batchOrSerial && 'Batch / serial',
  ].filter(Boolean)

  const sections: [string, [string, string][]][] = [
    ['Business', [
      ['Industry', nameOf(opt.industries, a.industry)],
      ['Sells', nameOf(opt.offeringTypes, a.offeringType)],
      ['Customers', nameOf(opt.segments, a.segment)],
      ['Legal structure', nameOf(opt.legalStructures, a.legalStructure)],
      ['GSTIN', a.gstin.toUpperCase() || '—'],
    ]],
    ['Operations', [['Operates as', names(opt.operations, a.operations)]]],
    ['Size', [
      ['People', nameOf(opt.teamSizes, a.teamSize)],
      ['Locations', nameOf(opt.locationCounts, a.locationCount)],
      ['Warehouses', nameOf(opt.warehouseCounts, a.warehouseCount)],
      ['Departments', a.hasDepartments ? 'Yes' : 'No'],
      ['Suggested scale', nameOf(opt.scales, suggestScale(a))],
    ]],
    ['Inventory', [
      ['Maintains stock', a.keepsStock ? 'Yes' : 'No'],
      ['Buys from suppliers', a.buysFromSuppliers ? 'Yes' : 'No'],
      ['Tracking', tracking.join(', ') || '—'],
    ]],
    ['Requirements', [['Modules', names(opt.modules, a.modules)]]],
  ]

  return (
    <div className="space-y-3">
      <TemplateCard industry={a.industry} operations={a.operations} />
      {sections.map(([title, rows], i) => (
        <section key={title} className="rounded-sm border border-line p-3">
          <div className="mb-1.5 flex items-center justify-between">
            <h3 className="m-0 text-[13px] font-bold">{title}</h3>
            <button type="button" onClick={() => onEdit(i)} className="text-[12px] font-semibold text-brand-600 hover:underline">
              Edit<span className="sr-only"> {title}</span>
            </button>
          </div>
          <dl className="m-0 grid grid-cols-[130px_1fr] gap-x-3 gap-y-1 text-[12.8px]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-fg-subtle">{label}</dt>
                <dd className="m-0">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
