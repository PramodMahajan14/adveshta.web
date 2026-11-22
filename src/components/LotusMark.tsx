import { useState } from 'react'
import { BRAND } from '@/config/brand'
import { cn } from '@/lib/cn'

/**
 * The Adveshta lotus as SVG so each petal can move on its own (the PNG logo is one flat image).
 * Petals start closed (upright, stacked) and fan open around the base of the flower.
 * Colours/angles were matched to public/adveshtalogo.png.
 */
const PIVOT = { x: 246, y: 330 } // where all petals meet

// Back-to-front draw order: outer, mid, then the centre petal on top.
const PETALS = [
  { angle: -69, length: 258, half: 49, fill: '#10605c', delay: 0.5 },
  { angle: 69, length: 258, half: 49, fill: '#10605c', delay: 0.5 },
  { angle: -32, length: 274, half: 47, fill: '#1c8c84', delay: 0.25 },
  { angle: 32, length: 274, half: 47, fill: '#1c8c84', delay: 0.25 },
  { angle: 0, length: 272, half: 44, fill: '#f4a53b', delay: 0 },
] as const

export function LotusMark({ animate = true, className }: { animate?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 50 492 330"
      role="img"
      aria-label={BRAND.name}
      className={cn('lotus', animate && 'lotus-animate', className)}
    >
      {PETALS.map((p) => (
        <ellipse
          key={`${p.angle}`}
          className="lotus-petal"
          cx={PIVOT.x}
          cy={PIVOT.y - p.length / 2}
          rx={p.half}
          ry={p.length / 2}
          fill={p.fill}
          style={{ '--angle': `${p.angle}deg`, '--delay': `${p.delay}s` } as React.CSSProperties}
        />
      ))}
      <path
        className="lotus-arc"
        d="M143 347 Q246 399 350 347"
        pathLength={100}
        fill="none"
        stroke="#10605c"
        strokeWidth={9}
        strokeLinecap="round"
      />
    </svg>
  )
}

/**
 * Full logo: animated flower + the wordmark/tagline taken from public/mainlogo.png (the part below the
 * flower, clipped with CSS so the exact brand lettering is kept). Click it to replay the animation.
 */
export function BrandLogo({ className }: { className?: string }) {
  const [run, setRun] = useState(0)

  return (
    <button
      type="button"
      onClick={() => setRun((n) => n + 1)}
      aria-label={`${BRAND.name} logo`}
      title="Replay"
      className={cn('block cursor-pointer select-none border-0 bg-transparent p-0', className)}
    >
      <LotusMark key={run} className="mx-auto block w-[68%]" />
      {/* mainlogo.png is 724x754; the text starts ~432px down, so show only the bottom 322px. */}
      <span key={`w${run}`} className="lotus-word relative block w-full overflow-hidden" style={{ aspectRatio: '724 / 322' }}>
        <img
          src={BRAND.logoFull}
          alt=""
          draggable={false}
          className="absolute left-0 w-full"
          style={{ top: `${-(432 / 322) * 100}%` }}
        />
      </span>
    </button>
  )
}
