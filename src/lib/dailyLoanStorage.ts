export const DAILY_LOAN_STORAGE_KEY = 'emi-calc:daily-loan:v1'

export interface DailyLoanInputs {
  loanAmount: number
  upfrontDeduction: number
  dailyCollection: number
  collectionDays: number
}

export const DEFAULT_DAILY_LOAN_INPUTS: DailyLoanInputs = {
  loanAmount: 10_000,
  upfrontDeduction: 0,
  dailyCollection: 120,
  collectionDays: 100,
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

export function sanitizeDailyLoanInputs(raw: unknown): DailyLoanInputs {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_DAILY_LOAN_INPUTS
  }

  const obj = raw as Record<string, unknown>
  const loanAmount = isNonNegativeNumber(obj.loanAmount)
    ? obj.loanAmount
    : DEFAULT_DAILY_LOAN_INPUTS.loanAmount

  const rawDeduction = isNonNegativeNumber(obj.upfrontDeduction)
    ? obj.upfrontDeduction
    : DEFAULT_DAILY_LOAN_INPUTS.upfrontDeduction
  const upfrontDeduction = Math.min(loanAmount, rawDeduction)

  const dailyCollection = isNonNegativeNumber(obj.dailyCollection)
    ? obj.dailyCollection
    : DEFAULT_DAILY_LOAN_INPUTS.dailyCollection

  const collectionDays = isPositiveInt(obj.collectionDays)
    ? obj.collectionDays
    : DEFAULT_DAILY_LOAN_INPUTS.collectionDays

  return {
    loanAmount,
    upfrontDeduction,
    dailyCollection,
    collectionDays,
  }
}

export function loadDailyLoanInputs(): DailyLoanInputs {
  if (typeof window === 'undefined') return DEFAULT_DAILY_LOAN_INPUTS
  try {
    const raw = window.localStorage.getItem(DAILY_LOAN_STORAGE_KEY)
    if (!raw) return DEFAULT_DAILY_LOAN_INPUTS
    return sanitizeDailyLoanInputs(JSON.parse(raw))
  } catch {
    return DEFAULT_DAILY_LOAN_INPUTS
  }
}

export function saveDailyLoanInputs(inputs: DailyLoanInputs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(DAILY_LOAN_STORAGE_KEY, JSON.stringify(inputs))
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function resetDailyLoanInputs(): DailyLoanInputs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(DAILY_LOAN_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_DAILY_LOAN_INPUTS
}
