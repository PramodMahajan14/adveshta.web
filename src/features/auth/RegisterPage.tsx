import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/useAuth'
import { toApiError } from '@/lib/api/errors'
import { cn } from '@/lib/cn'
import { Alert, Button, Field, Input } from '@/components/auth-ui'

// Mirrors the server's Identity password policy (Setup/ServiceCollectionExtensions.cs). The server stays the authority.
const RULES = [
  { label: '8+ characters', test: (p: string) => p.length >= 8 },
  { label: 'Uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'Lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'Number', test: (p: string) => /\d/.test(p) },
  { label: 'Symbol', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]

const schema = z
  .object({
    organizationName: z.string().trim().min(2, 'Enter your company / workspace name').max(200),
    firstName: z.string().trim().min(1, 'Required').max(100),
    lastName: z.string().trim().min(1, 'Required').max(100),
    email: z.string().trim().email('Enter a valid email'),
    password: z.string().refine((p) => RULES.every((r) => r.test(p)), 'Password does not meet the requirements'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Form = z.infer<typeof schema>

export function RegisterPage() {
  const { register: signUp } = useAuth()
  const [errors, setErrors] = useState<string[]>([])
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { password: '', confirm: '' } })
  const { errors: fe, isSubmitting } = form.formState
  const password = useWatch({ control: form.control, name: 'password' }) ?? ''

  const onSubmit = form.handleSubmit(async ({ confirm: _confirm, ...payload }) => {
    setErrors([])
    try {
      await signUp(payload)
    } catch (err) {
      const e = toApiError(err)
      setErrors(e.details.length ? e.details : [e.message])
    }
  })

  return (
    <div>
      <h2 className="m-0 mb-1.5 text-[22px] font-bold tracking-tight">Create your workspace</h2>
      <p className="m-0 mb-6 text-[13.3px] text-fg-muted">You'll be the admin of the new workspace.</p>

      {errors.length > 0 && (
        <Alert>
          {errors.map((e) => (
            <div key={e}>{e}</div>
          ))}
        </Alert>
      )}

      <form onSubmit={onSubmit} noValidate>
        <Field label="Workspace / company name" error={fe.organizationName?.message}>
          <Input autoFocus {...form.register('organizationName')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" error={fe.firstName?.message}>
            <Input autoComplete="given-name" {...form.register('firstName')} />
          </Field>
          <Field label="Last name" error={fe.lastName?.message}>
            <Input autoComplete="family-name" {...form.register('lastName')} />
          </Field>
        </div>
        <Field label="Work email" error={fe.email?.message}>
          <Input type="email" autoComplete="username" {...form.register('email')} />
        </Field>
        <Field label="Password" error={fe.password?.message} className="mb-2">
          <Input type="password" autoComplete="new-password" {...form.register('password')} />
        </Field>
        <ul className="mb-4 flex flex-wrap gap-x-3 gap-y-1">
          {RULES.map((r) => {
            const ok = r.test(password)
            return (
              <li key={r.label} className={cn('flex items-center gap-1 text-[11.5px]', ok ? 'text-success' : 'text-fg-subtle')}>
                <Check className={cn('size-3', !ok && 'opacity-30')} />
                {r.label}
              </li>
            )
          })}
        </ul>
        <Field label="Confirm password" error={fe.confirm?.message} className="mb-5">
          <Input type="password" autoComplete="new-password" {...form.register('confirm')} />
        </Field>

        <Button type="submit" block loading={isSubmitting} rightIcon={<ArrowRight />}>
          Create workspace
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-fg-subtle">
        Already have an account?{' '}
        <Link to="/auth/login" className="font-semibold text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
