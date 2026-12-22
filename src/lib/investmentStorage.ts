export const INVESTMENT_STORAGE_KEY = 'emi-calc:investment-plan:v1'

export type InvestmentBucketType = 'fd' | 'bond' | 'sip' | 'lumpsum_mf'

export interface InvestmentBucket {
  type: InvestmentBucketType
  enabled: boolean
  amount: number
  returnRate: number
  taxRate: number
}

export interface InvestmentPlan {
  tenureMonths: number
  buckets: InvestmentBucket[]
}

export const BUCKET_META: Record<
  InvestmentBucketType,
  {
    label: string
    shortLabel: string
    isMonthly: boolean
    isAnnualTax: boolean
    defaultRate: number
    defaultTaxRate: number
  }
> = {
  fd: {
    label: 'Fixed Deposit (FD)',
    shortLabel: 'FD',
    isMonthly: false,
    isAnnualTax: true,
    defaultRate: 7.0,
    defaultTaxRate: 30,
  },
  bond: {
    label: 'Bonds',
    shortLabel: 'Bond',
    isMonthly: false,
    isAnnualTax: true,
    defaultRate: 8.5,
    defaultTaxRate: 30,
  },
  sip: {
    label: 'Monthly SIP',
    shortLabel: 'SIP',
    isMonthly: true,
    isAnnualTax: false,
    defaultRate: 12.0,
    defaultTaxRate: 12.5,
  },
  lumpsum_mf: {
    label: 'Lump Sum Mutual Fund',
    shortLabel: 'Lump Sum MF',
    isMonthly: false,
    isAnnualTax: false,
    defaultRate: 12.0,
    defaultTaxRate: 12.5,
  },
}

export const DEFAULT_INVESTMENT_PLAN: InvestmentPlan = {
  tenureMonths: 60,
  buckets: [
    {
      type: 'fd',
      enabled: true,
      amount: 200_000,
      returnRate: 7.0,
      taxRate: 30,
    },
    {
      type: 'bond',
      enabled: true,
      amount: 200_000,
      returnRate: 8.5,
      taxRate: 30,
    },
    {
      type: 'sip',
      enabled: true,
      amount: 10_000,
      returnRate: 12.0,
      taxRate: 12.5,
    },
    {
      type: 'lumpsum_mf',
      enabled: true,
      amount: 600_000,
      returnRate: 12.0,
      taxRate: 12.5,
    },
  ],
}

const BUCKET_ORDER: readonly InvestmentBucketType[] = [
  'fd',
  'bond',
  'sip',
  'lumpsum_mf',
]

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

export function sanitizeInvestmentPlan(raw: unknown): InvestmentPlan {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_INVESTMENT_PLAN
  }

  const obj = raw as Record<string, unknown>
  const tenureMonths = isPositiveInt(obj.tenureMonths)
    ? obj.tenureMonths
    : DEFAULT_INVESTMENT_PLAN.tenureMonths

  const rawBuckets = Array.isArray(obj.buckets) ? obj.buckets : []
  const byType = new Map<InvestmentBucketType, InvestmentBucket>()

  for (const item of rawBuckets) {
    if (typeof item !== 'object' || item === null) continue
    const rec = item as Record<string, unknown>
    if (
      typeof rec.type !== 'string' ||
      !BUCKET_ORDER.includes(rec.type as InvestmentBucketType)
    ) {
      continue
    }
    const type = rec.type as InvestmentBucketType
    const fallback = DEFAULT_INVESTMENT_PLAN.buckets.find(
      (b) => b.type === type,
    )!
    byType.set(type, {
      type,
      enabled: typeof rec.enabled === 'boolean' ? rec.enabled : fallback.enabled,
      amount: isNonNegativeNumber(rec.amount) ? rec.amount : fallback.amount,
      returnRate: isNonNegativeNumber(rec.returnRate)
        ? Math.min(50, rec.returnRate)
        : fallback.returnRate,
      taxRate: isNonNegativeNumber(rec.taxRate)
        ? Math.min(50, rec.taxRate)
        : fallback.taxRate,
    })
  }

  const buckets = BUCKET_ORDER.map(
    (type) =>
      byType.get(type) ??
      DEFAULT_INVESTMENT_PLAN.buckets.find((b) => b.type === type)!,
  )

  return { tenureMonths, buckets }
}

export function loadInvestmentPlan(): InvestmentPlan {
  if (typeof window === 'undefined') return DEFAULT_INVESTMENT_PLAN
  try {
    const raw = window.localStorage.getItem(INVESTMENT_STORAGE_KEY)
    if (!raw) return DEFAULT_INVESTMENT_PLAN
    return sanitizeInvestmentPlan(JSON.parse(raw))
  } catch {
    return DEFAULT_INVESTMENT_PLAN
  }
}

export function saveInvestmentPlan(plan: InvestmentPlan): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(INVESTMENT_STORAGE_KEY, JSON.stringify(plan))
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function resetInvestmentPlan(): InvestmentPlan {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(INVESTMENT_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_INVESTMENT_PLAN
}
