import type { OnboardingAnswers } from './schema'

const TEAM_LEVEL: Record<string, number> = { SOLO: 1, '2_5': 2, '6_20': 3, '20_PLUS': 4 }
const SCALE_BY_LEVEL = ['MICRO', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE']

/** Business scale follows team size; several sites make it at least "Medium". */
export function suggestScale(a: OnboardingAnswers): string {
  let level = TEAM_LEVEL[a.teamSize] ?? 1
  const multiSite = ['2_5', '6_PLUS'].includes(a.locationCount) || ['2_5', '6_PLUS'].includes(a.warehouseCount)
  if (multiSite) level = Math.max(level, 3)
  if (a.teamSize === '20_PLUS' && a.locationCount === '6_PLUS') level = 5
  return SCALE_BY_LEVEL[level - 1]
}

export function suggestModules(a: OnboardingAnswers): string[] {
  const bulk = a.operations.some((o) => o === 'WHOLESALE' || o === 'DISTRIBUTION')
  return [
    a.keepsStock && 'INVENTORY',
    a.buysFromSuppliers && 'PURCHASES',
    'SALES',
    'PARTIES',
    'FINANCE',
    bulk && 'DISPATCH',
    a.teamSize !== 'SOLO' && 'EMPLOYEES',
    'REPORTS',
  ].filter((m): m is string => !!m)
}
