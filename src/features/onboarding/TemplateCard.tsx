import { Check, LayoutTemplate, Plus } from 'lucide-react'
import { Spinner } from '@/components/ui'
import { cn } from '@/lib/cn'
import { useTemplatePreview, type Template } from './api'

function Chip({ label, exists, title }: { label: string; exists: boolean; title?: string }) {
  return (
    <li
      title={exists ? 'You already have this' : title}
      className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px]', exists ? 'bg-sunken text-fg-subtle' : 'bg-brand-50 text-brand-700')}
    >
      {exists ? <Check className="size-3" /> : <Plus className="size-3" />}
      {label}
    </li>
  )
}

function Contents({ template }: { template: Template }) {
  const adding = template.categories.filter((c) => !c.exists).length
  return (
    <>
      <h4 className="m-0 mb-1.5 mt-3 text-[12px] font-bold">
        Item categories <span className="font-normal text-fg-subtle">· {adding} to add</span>
      </h4>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {template.categories.map((c) => (
          <Chip key={c.name} label={c.name} exists={c.exists} title={c.description} />
        ))}
      </ul>
      <h4 className="m-0 mb-1.5 mt-3 text-[12px] font-bold">Product attributes</h4>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {template.attributes.map((a) => (
          <Chip key={a.name} label={a.name} exists={a.exists} title={a.allowableValues?.split(',').join(', ')} />
        ))}
      </ul>
    </>
  )
}

/** Shows, before the user confirms, what the matching business template will add. */
export function TemplateCard({ industry, operations }: { industry: string; operations: string[] }) {
  const { data, isLoading, isError } = useTemplatePreview(industry, operations)
  const template = data?.template

  return (
    <section aria-label="Starting template" className="rounded-sm border border-brand-300 p-3">
      <h3 className="m-0 flex items-center gap-2 text-[13px] font-bold">
        <LayoutTemplate className="size-4 text-brand-600" />
        {template ? `Starting template: ${template.name}` : 'Starting template'}
      </h3>

      {isLoading ? (
        <p className="m-0 mt-2 flex items-center gap-2 text-[12.5px] text-fg-subtle">
          <Spinner /> Finding a template…
        </p>
      ) : isError || data?.available === false ? (
        <p className="m-0 mt-2 text-[12.5px] text-fg-muted">
          Templates can’t be loaded right now. You can still finish, and save again later to apply one.
        </p>
      ) : !template ? (
        <p className="m-0 mt-2 text-[12.5px] text-fg-muted">
          There is no template for this kind of business yet. You will start empty and add your own categories.
        </p>
      ) : (
        <>
          <p className="m-0 mt-1 text-[12.5px] text-fg-muted">
            {template.description}{' '}
            {data?.alreadyApplied
              ? 'This template is already applied, so saving adds nothing from it.'
              : 'Saving adds what you don’t have yet. You can rename or remove any of it later.'}
          </p>
          <Contents template={template} />
        </>
      )}
    </section>
  )
}
