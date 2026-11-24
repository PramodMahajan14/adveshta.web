import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowRight, Eye, EyeOff, Mail, ShieldCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth, type RouteState } from '@/auth/useAuth'
import { toApiError } from '@/lib/api/errors'
import { Alert, Button, Field, Input } from '@/components/auth-ui'

const schema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
})
type Form = z.infer<typeof schema>

export function LoginPage() {
  const { login } = useAuth()
  const { email: prefill = '', notice, from } = (useLocation().state as RouteState | null) ?? {}
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { email: prefill, password: '', remember: true },
  })
  const { errors, isSubmitting } = form.formState

  const onSubmit = form.handleSubmit(async (v) => {
    setError(null)
    try {
      await login(v, from)
    } catch (err) {
      // Server messages are already safe to show: "Invalid email or password.", lockout, rate limit...
      setError(toApiError(err).message)
      form.setValue('password', '')
    }
  })

  return (
    <div>
      <h2 className="m-0 mb-1.5 text-[22px] font-bold tracking-tight">Welcome back</h2>
      <p className="m-0 mb-6 text-[13.3px] text-fg-muted">Sign in to continue to your workspace.</p>

      {notice && <Alert kind="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}

      <form onSubmit={onSubmit} noValidate>
        <Field label="Email" error={errors.email?.message}>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
            <Input type="email" autoComplete="username" autoFocus={!prefill} className="pl-[38px]" placeholder="you@company.com" {...form.register('email')} />
          </div>
        </Field>

        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fg-subtle" />
            <Input
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              autoFocus={!!prefill}
              className="pl-[38px] pr-10"
              placeholder="••••••••••"
              {...form.register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-fg-subtle"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>

        <label className="mb-5 flex cursor-pointer items-center gap-2 text-[12.5px] text-fg-muted">
          <input type="checkbox" className="accent-brand-500" {...form.register('remember')} />
          Keep me signed in on this device
        </label>

        <Button type="submit" block loading={isSubmitting} rightIcon={<ArrowRight />}>
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-fg-subtle">
        New here?{' '}
        <Link to="/auth/register" className="font-semibold text-brand-600 hover:underline">
          Create a workspace
        </Link>
      </p>
    </div>
  )
}
