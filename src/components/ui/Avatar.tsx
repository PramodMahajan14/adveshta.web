import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { avatarColor, initialsOf, toImageSrc } from '@/lib/format'

const avatarVariants = cva(
  'inline-flex items-center justify-center rounded-full font-bold text-white shrink-0 overflow-hidden bg-cover bg-center',
  {
    variants: {
      size: {
        xs: 'size-[22px] text-[9.5px]',
        sm: 'size-[26px] text-[10.5px]',
        md: 'size-8 text-[11.5px]',
        lg: 'size-11 text-[15px]',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  name: string
  src?: string
  className?: string
}

export function Avatar({ name, src: rawSrc, size, className }: AvatarProps) {
  // Bare base64 photos from the API are wrapped here too, so every caller (and any already-cached profile) works.
  const src = toImageSrc(rawSrc)
  return (
    <span
      className={cn(avatarVariants({ size }), className)}
      style={src ? { backgroundImage: `url(${src})` } : { background: avatarColor(name) }}
      title={name}
      aria-label={name}
    >
      {!src && initialsOf(name)}
    </span>
  )
}

export function AvatarGroup({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex [&>*]:-ml-2 [&>*:first-child]:ml-0 [&>*]:ring-2 [&>*]:ring-surface',
        className,
      )}
    >
      {children}
    </div>
  )
}
