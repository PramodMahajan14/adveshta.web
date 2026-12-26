import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { FormProvider, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Check, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuthStore } from '@/auth/store'
import { useAuth } from '@/auth/useAuth'
import { Alert, PageSpinner } from '@/components/auth-ui'
import { LotusMark } from '@/components/LotusMark'
import { Button, Card, CardBody, CardFooter, CardHeader } from '@/components/ui'
import { getErrorMessage } from '@/lib/api/errors'
import { cn } from '@/lib/cn'
import { fromServer, useOnboardingOptions, useOnboardingState, useSaveOnboarding, useTemplatePreview, type OnboardingState } from './api'
import { suggestModules } from './rules'
import { onboardingSchema, type OnboardingAnswers } from './schema'
import { IdentityStep, InventoryStep, OperationsStep, RequirementsStep, ReviewStep, SizeStep } from './steps'
import { clearDraft, loadDraft, saveDraft } from './storage'

const STEPS: { title: string; subtitle: string; fields: (keyof OnboardingAnswers)[] }[] = [
  { title: 'Business identity', subtitle: 'What your business does', fields: ['industry', 'offeringType', 'segment', 'gstin'] },
  { title: 'Operations', subtitle: 'How you run it', fields: ['operations'] },
  { title: 'Size and structure', subtitle: 'How complex it is', fields: ['teamSize', 'locationCount', 'warehouseCount'] },
  { title: 'Inventory', subtitle: 'How you handle products', fields: [] },
  { title: 'Requirements', subtitle: 'What you want to manage', fields: ['modules'] },
  { title: 'Review', subtitle: 'Check your answers', fields: [] },
]
const LAST = STEPS.length - 1
const REQUIREMENTS = 4

export function OnboardingPage() {
  const workspaceId = useAuthStore((s) => s.scopeId)
  const options = useOnboardingOptions()
  const state = useOnboardingState(workspaceId)

  if (options.isError || state.isError) {
    return (
      <Notice text={getErrorMessage(options.error ?? state.error)}>
        <Button onClick={() => void Promise.all([options.refetch(), state.refetch()])}>Try again</Button>
      </Notice>
    )
  }
  if (!workspaceId || !options.data || !state.data) return <PageSpinner />
  if (!state.data.canEdit) return <Notice text="Only an owner of this organization can change its business setup." />

  // Keyed so that switching workspace starts from that workspace's own answers.
  return <Wizard key={workspaceId} workspaceId={workspaceId} server={state.data} />
}

function Notice({ text, children }: { text: string; children?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <div className="grid min-h-[var(--app-vh)] place-items-center bg-canvas px-4 text-center">
      <div className="flex flex-col items-center gap-3">
        <p className="m-0 max-w-sm text-[13.3px] text-fg-muted">{text}</p>
        {children}
        <Button variant="secondary" onClick={() => navigate('/dashboard')}>
          Go to dashboard
        </Button>
      </div>
    </div>
  )
}

function Wizard({ workspaceId, server }: { workspaceId: string; server: OnboardingState }) {
  const navigate = useNavigate()
  const { workspace, logout } = useAuth()
  const [editing] = useState(server.setupCompleted)
  const [draft] = useState(() => loadDraft(workspaceId))
  // A finished setup opens on the review step, where any section can be edited.
  const [step, setStep] = useState(draft.answers ? Math.min(draft.step, LAST) : editing ? LAST : 0)
  const [error, setError] = useState<string | null>(null)
  const hasDraft = useRef(!!draft.answers)
  const finished = useRef(false)
  const heading = useRef<HTMLDivElement>(null)
  const save = useSaveOnboarding(workspaceId)

  const form = useForm<OnboardingAnswers>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: draft.answers ?? fromServer(server.answers),
  })
  const answers = useWatch({ control: form.control }) as OnboardingAnswers
  const { isDirty } = form.formState

  // Keep unsaved work, so a refresh or sign-out doesn't lose it.
  useEffect(() => {
    if (finished.current || !(isDirty || hasDraft.current)) return
    hasDraft.current = true
    saveDraft(workspaceId, { skipped: draft.skipped, step, answers })
  }, [workspaceId, draft, step, answers, isDirty])

  // Until the user picks modules themselves, suggest them from the answers and the matching template.
  const templateModules = useTemplatePreview(answers.industry, answers.operations).data?.template?.modules
  useEffect(() => {
    if (step < REQUIREMENTS || form.getValues('modulesEdited')) return
    form.setValue('modules', [...new Set([...suggestModules(form.getValues()), ...(templateModules ?? [])])])
  }, [step, templateModules, form])

  // Answers that no longer apply are cleared, so they are never submitted.
  useEffect(() => {
    if (answers.keepsStock) return
    for (const name of ['multipleUnits', 'variants', 'batchOrSerial'] as const) {
      if (answers[name]) form.setValue(name, false)
    }
  }, [answers, form])

  const goTo = (next: number) => {
    setStep(next)
    heading.current?.scrollIntoView({ block: 'nearest' })
  }

  const finish = form.handleSubmit(
    async (values) => {
      setError(null)
      let message: string
      try {
        message = (await save.mutateAsync(values)).message
      } catch (err) {
        return setError(getErrorMessage(err))
      }
      finished.current = true
      clearDraft(workspaceId)
      toast.success(message)
      navigate('/dashboard', { replace: true })
    },
    (errors) => {
      const broken = STEPS.findIndex((s) => s.fields.some((f) => errors[f]))
      if (broken >= 0) setStep(broken)
    },
  )

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (step === LAST) return void finish()
    if (await form.trigger(STEPS[step].fields, { shouldFocus: true })) goTo(step + 1)
  }

  /** First-time setup: keep the draft and don't ask again. Editing: throw the changes away. */
  const leave = () => {
    finished.current = true
    if (editing) clearDraft(workspaceId)
    else saveDraft(workspaceId, { skipped: true, step, answers: hasDraft.current || isDirty ? form.getValues() : null })
    navigate('/dashboard', { replace: true })
  }

  const current = STEPS[step]

  return (
    <div className="min-h-[var(--app-vh)] bg-canvas px-4 py-6">
      <div className="mx-auto w-full max-w-[720px]">
        <header className="mb-5 flex items-center gap-3">
          <LotusMark animate={false} className="h-9 w-auto" />
          <div className="min-w-0 flex-1">
            <h1 className="m-0 truncate text-[17px] font-bold">{editing ? 'Business setup for' : 'Set up'} {workspace?.name || 'your business'}</h1>
            <p className="m-0 text-[12px] text-fg-subtle">Your answers decide your starting configuration. You can change them later.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void logout()} leftIcon={<LogOut />}>
            Sign out
          </Button>
        </header>

        <nav aria-label="Setup progress" ref={heading}>
          <ol className="m-0 mb-4 flex list-none gap-1.5 p-0">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex-1">
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => goTo(i)}
                  aria-current={i === step ? 'step' : undefined}
                  className="w-full cursor-pointer border-0 bg-transparent p-0 text-left disabled:cursor-default"
                >
                  <span className={cn('block h-1.5 rounded-full', i <= step ? 'bg-brand-500' : 'bg-line-strong')} />
                  <span className={cn('mt-1.5 hidden items-center gap-1 text-[11px] font-semibold sm:flex', i === step ? 'text-brand-600' : 'text-fg-subtle')}>
                    {i < step && <Check className="size-3" />}
                    <span className="truncate">{s.title}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <FormProvider {...form}>
          <form onSubmit={onSubmit} noValidate>
            <Card>
              <CardHeader title={current.title} subtitle={`Step ${step + 1} of ${STEPS.length} · ${current.subtitle}`} />
              <CardBody>
                {error && <Alert>{error}</Alert>}
                {step === 0 && <IdentityStep />}
                {step === 1 && <OperationsStep />}
                {step === 2 && <SizeStep />}
                {step === 3 && <InventoryStep />}
                {step === REQUIREMENTS && <RequirementsStep />}
                {step === LAST && <ReviewStep onEdit={goTo} />}
              </CardBody>
              <CardFooter className="flex items-center gap-2">
                {step > 0 && (
                  <Button type="button" variant="secondary" onClick={() => goTo(step - 1)} leftIcon={<ArrowLeft />}>
                    Back
                  </Button>
                )}
                <Button type="button" variant="ghost" onClick={leave} className="ml-auto">
                  {editing ? 'Cancel' : 'Set up later'}
                </Button>
                <Button type="submit" loading={save.isPending} rightIcon={step === LAST ? <Check /> : <ArrowRight />}>
                  {step < LAST ? 'Continue' : editing ? 'Save changes' : 'Finish setup'}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </FormProvider>
      </div>
    </div>
  )
}
