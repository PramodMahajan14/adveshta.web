/* ==========================================================================
   Formatting + display helpers. Ported from the OnfieldDemo prototype
   (assets/js/app.js, per-page formatINR/formatDate helpers) so numbers,
   dates, avatars and "days left" badges read identically across the app.
   ========================================================================== */

/** Indian-format currency, compacted to Cr / L for large values. */
export function formatINR(n: number | null | undefined): string {
  if (n == null) return '—'
  // Up to 2 decimals, trailing zeros trimmed (8,65,000 → ₹8.65L, not a rounded ₹8.7L).
  const compact = (v: number) => String(Number(v.toFixed(2)))
  if (n >= 1e7) return `₹${compact(n / 1e7)}Cr`
  if (n >= 1e5) return `₹${compact(n / 1e5)}L`
  return `₹${n.toLocaleString('en-IN')}`
}

/** Human file size. Ported from marco.pms.web utils/appUtils.js formatFileSize. */
export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes < 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/** Exact rupee value with thousands separators, no compaction. */
export function formatRupees(n: number | null | undefined, decimalPlaces?: number): string {
  return `₹${Number(n ?? 0).toLocaleString('en-IN', decimalPlaces ? { maximumFractionDigits: decimalPlaces, minimumFractionDigits: decimalPlaces } : {})}`
}

/** Plain number with Indian thousands separators (no currency symbol). */
export function formatNumber(n: number | null | undefined, decimalPlaces?: number): string {
  if (n == null) return '—'
  return Number(n).toLocaleString('en-IN', decimalPlaces ? { maximumFractionDigits: decimalPlaces, minimumFractionDigits: decimalPlaces } : {})
}

export function formatDateLong(
  iso: string | null | undefined,
  includeTime: boolean = false
): string {
  if (!iso) return '—'

  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(includeTime && {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }),
  })
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' })
}

export function initialsOf(name = ''): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase()
}

const AVATAR_PALETTE = [
  'var(--brand-600)',
  'var(--info-500)',
  'var(--success-500)',
  'var(--warning-500)',
  'var(--violet-500)',
  '#0d9488',
  '#c2410c',
  '#4f46e5',
]

/** Deterministic avatar colour from a name — same hash as the prototype. */
export function avatarColor(name = ''): string {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_PALETTE[h % AVATAR_PALETTE.length]
}

export type DaysBadge = { label: string; tone: 'success' | 'danger' | 'neutral' }

/** "N days left" / "N days overdue" / "Closed" badge for a deadline. */
export function daysBadge(endDate: string, closed = false, now: Date = new Date()): DaysBadge {
  if (closed) return { label: 'Closed', tone: 'neutral' }
  const end = endDate ? new Date(endDate).getTime() : NaN
  if (Number.isNaN(end)) return { label: 'No deadline set', tone: 'neutral' }
  const diffDays = Math.round((end - now.getTime()) / 86_400_000)
  if (diffDays < 0) return { label: `${Math.abs(diffDays)} days overdue`, tone: 'danger' }
  return { label: `${diffDays} days left`, tone: 'success' }
}

/** Convert a plain `YYYY-MM-DD` (or `DD-MM-YYYY`) date string — as produced
 *  by <DatePicker> — into a full UTC ISO datetime, matching what backend
 *  DateTime fields (assignmentDate, workDoneOn, ...) expect. Ported from
 *  marco.pms.web src/utils/appUtils.js localToUtc — several infra endpoints
 *  (assign task, report task, DPR) 400 on a bare date-only string. When
 *  `includeTime` is true, stamps the current UTC time-of-day (matching JS);
 *  otherwise midnight UTC. Pass `at` to stamp several dates of one payload with the
 *  SAME time-of-day: the API compares full date-times, so a date stamped "now" and
 *  another stamped midnight would compare in the wrong order on the same calendar day. */
export function localToUtc(dateString: string | null | undefined, includeTime = false, at: Date = new Date()): string | null {
  if (!dateString) return null
  const parts = dateString.trim().split('-')
  if (parts.length !== 3) return null

  let day: string, month: string, year: string
  if (parts[0].length === 4) {
    ;[year, month, day] = parts
  } else {
    ;[day, month, year] = parts
  }
  if (!day || !month || !year) return null

  let hours = 0
  let minutes = 0
  let seconds = 0
  let ms = 0
  if (includeTime) {
    hours = at.getUTCHours()
    minutes = at.getUTCMinutes()
    seconds = at.getUTCSeconds()
    ms = at.getUTCMilliseconds()
  }

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day), hours, minutes, seconds, ms))
  return isNaN(date.getTime()) ? null : date.toISOString()
}

/** Today's local date as `yyyy-MM-dd`. */
export function todayYmd(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

/** Turn an API photo into something usable as an <img>/background source. The APIs return photos as bare
 *  base64 (marco.pms.web renders them as `data:image/jpeg;base64,…`); URLs and data URIs pass through.
 *  Note a JPEG's base64 starts with "/9j/", so a leading "/" must not be read as "URL path". */
export function toImageSrc(photo: string | null | undefined): string | undefined {
  if (!photo) return undefined
  if (/^(data:|https?:)/i.test(photo)) return photo
  if (photo.length > 100 && /^[A-Za-z0-9+/=\r\n]+$/.test(photo)) return `data:image/jpeg;base64,${photo}`
  return photo
}

/** "2026-10-31" (or a full ISO string) → "20261031", the yyyyMMdd date the dashboard APIs take; empty → undefined. */
export function toCompactDate(value: string | null | undefined): string | undefined {
  const digits = (value ?? '').trim().slice(0, 10).replace(/\D/g, '')
  return digits.length === 8 ? digits : undefined
}

// Date function (20261103)
export function formatToYyyyMmDd(val?: string | Date): string {
  if (!val) {
    const d = new Date()
    return formatDate(d)
  }

  if (val instanceof Date) {
    return formatDate(val)
  }

  const s = String(val).trim()

  // Already in YYYYMMDD format
  if (/^\d{8}$/.test(s)) return s

  // Handle YYYY-MM-DD and YYYY/MM/DD
  const match = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/)

  if (match) {
    const [, year, month, day] = match
    return `${year}${month.padStart(2, '0')}${day.padStart(2, '0')}`
  }

  // Handle other valid date strings
  const d = new Date(s)

  if (!isNaN(d.getTime())) {
    return formatDate(d)
  }

  return s
}

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}${month}${day}`
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const quantity = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 })

export const formatMoney = (v: number | null | undefined) => (v == null ? '—' : rupees.format(v))
export const formatQty = (v: number | null | undefined) => (v == null ? '—' : quantity.format(v))

/** "2026-12-27" moved by a number of days. */
export function addDays(ymd: string, days: number): string {
  const d = new Date(ymd + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
