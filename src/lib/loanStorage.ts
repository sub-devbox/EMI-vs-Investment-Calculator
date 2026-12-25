export const LOAN_STORAGE_KEY = 'emi-calc:loan-inputs:v1'

export type InterestType = 'reducing' | 'flat'

export interface LoanInputs {
  purchasePrice: number
  downPayment: number
  tenureMonths: number
  interestRate: number
  interestType: InterestType
  processingFee: number
}

export const DEFAULT_LOAN_INPUTS: LoanInputs = {
  purchasePrice: 1_000_000,
  downPayment: 0,
  tenureMonths: 60,
  interestRate: 9.0,
  interestType: 'reducing',
  processingFee: 5_000,
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

export function sanitizeLoanInputs(raw: unknown): LoanInputs {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_LOAN_INPUTS
  }

  const obj = raw as Record<string, unknown>
  const purchasePrice = isNonNegativeNumber(obj.purchasePrice)
    ? obj.purchasePrice
    : DEFAULT_LOAN_INPUTS.purchasePrice

  const rawDownPayment = isNonNegativeNumber(obj.downPayment)
    ? obj.downPayment
    : DEFAULT_LOAN_INPUTS.downPayment
  const downPayment = Math.min(purchasePrice, rawDownPayment)

  const tenureMonths = isPositiveInt(obj.tenureMonths)
    ? obj.tenureMonths
    : DEFAULT_LOAN_INPUTS.tenureMonths

  const interestRate = isNonNegativeNumber(obj.interestRate)
    ? obj.interestRate
    : DEFAULT_LOAN_INPUTS.interestRate

  const interestType: InterestType =
    obj.interestType === 'flat' ? 'flat' : 'reducing'

  const processingFee = isNonNegativeNumber(obj.processingFee)
    ? obj.processingFee
    : DEFAULT_LOAN_INPUTS.processingFee

  return {
    purchasePrice,
    downPayment,
    tenureMonths,
    interestRate,
    interestType,
    processingFee,
  }
}

export function loadLoanInputs(): LoanInputs {
  if (typeof window === 'undefined') return DEFAULT_LOAN_INPUTS
  try {
    const raw = window.localStorage.getItem(LOAN_STORAGE_KEY)
    if (!raw) return DEFAULT_LOAN_INPUTS
    return sanitizeLoanInputs(JSON.parse(raw))
  } catch {
    return DEFAULT_LOAN_INPUTS
  }
}

export function saveLoanInputs(inputs: LoanInputs): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(LOAN_STORAGE_KEY, JSON.stringify(inputs))
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

export function resetLoanInputs(): LoanInputs {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LOAN_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  return DEFAULT_LOAN_INPUTS
}
