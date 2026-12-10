import type { InvestmentInput, LoanInput } from '@/lib/calculator'

export const SCENARIO_SCHEMA_VERSION = 1 as const

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR'] as const
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]

export interface ScenarioData {
  version: typeof SCENARIO_SCHEMA_VERSION
  currency: CurrencyCode
  loan: LoanInput
  investment: InvestmentInput
}

export const DEFAULT_SCENARIO: ScenarioData = {
  version: SCENARIO_SCHEMA_VERSION,
  currency: 'INR',
  loan: {
    amount: 1_000_000,
    tenureMonths: 60,
    interestRate: 9.0,
    processingFee: 5_000,
  },
  investment: {
    amount: 1_000_000,
    tenureMonths: 60,
    returnRate: 12.0,
  },
}

export type ParseScenarioResult =
  | { ok: true; data: ScenarioData }
  | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readNonNegativeNumber(
  obj: Record<string, unknown>,
  key: string,
  label: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const raw = obj[key]
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    return { ok: false, error: `${label} must be a non-negative number.` }
  }
  return { ok: true, value: raw }
}

function readPositiveInt(
  obj: Record<string, unknown>,
  key: string,
  label: string,
): { ok: true; value: number } | { ok: false; error: string } {
  const raw = obj[key]
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) {
    return { ok: false, error: `${label} must be a positive whole number.` }
  }
  return { ok: true, value: raw }
}

/**
 * Serializes a scenario to pretty-printed JSON.
 */
export function serializeScenarioJson(scenario: ScenarioData): string {
  return JSON.stringify(scenario, null, 2)
}

/**
 * Triggers a browser file download for the given scenario JSON.
 */
export function downloadScenarioJson(
  scenario: ScenarioData,
  filename = 'emi-vs-investment-scenario.json',
): void {
  const json = serializeScenarioJson(scenario)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Parses and strictly validates an imported scenario JSON string.
 */
export function parseScenarioJson(rawText: string): ParseScenarioResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'Invalid JSON file. Please upload valid JSON.' }
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Scenario file must contain a JSON object.' }
  }

  if (parsed.version !== SCENARIO_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported scenario version: ${String(parsed.version)}. Expected version ${SCENARIO_SCHEMA_VERSION}.`,
    }
  }

  if (
    typeof parsed.currency !== 'string' ||
    !(SUPPORTED_CURRENCIES as readonly string[]).includes(parsed.currency)
  ) {
    return {
      ok: false,
      error: `Unsupported currency "${String(parsed.currency)}". Supported: ${SUPPORTED_CURRENCIES.join(', ')}.`,
    }
  }

  if (!isRecord(parsed.loan)) {
    return { ok: false, error: 'Missing or invalid "loan" section.' }
  }
  if (!isRecord(parsed.investment)) {
    return { ok: false, error: 'Missing or invalid "investment" section.' }
  }

  const loanAmount = readNonNegativeNumber(parsed.loan, 'amount', 'loan.amount')
  if (!loanAmount.ok) return loanAmount

  const loanTenure = readPositiveInt(
    parsed.loan,
    'tenureMonths',
    'loan.tenureMonths',
  )
  if (!loanTenure.ok) return loanTenure

  const loanRate = readNonNegativeNumber(
    parsed.loan,
    'interestRate',
    'loan.interestRate',
  )
  if (!loanRate.ok) return loanRate

  const processingFee = readNonNegativeNumber(
    parsed.loan,
    'processingFee',
    'loan.processingFee',
  )
  if (!processingFee.ok) return processingFee

  const invAmount = readNonNegativeNumber(
    parsed.investment,
    'amount',
    'investment.amount',
  )
  if (!invAmount.ok) return invAmount

  const invTenure = readPositiveInt(
    parsed.investment,
    'tenureMonths',
    'investment.tenureMonths',
  )
  if (!invTenure.ok) return invTenure

  const invRate = readNonNegativeNumber(
    parsed.investment,
    'returnRate',
    'investment.returnRate',
  )
  if (!invRate.ok) return invRate

  return {
    ok: true,
    data: {
      version: SCENARIO_SCHEMA_VERSION,
      currency: parsed.currency as CurrencyCode,
      loan: {
        amount: loanAmount.value,
        tenureMonths: loanTenure.value,
        interestRate: loanRate.value,
        processingFee: processingFee.value,
      },
      investment: {
        amount: invAmount.value,
        tenureMonths: invTenure.value,
        returnRate: invRate.value,
      },
    },
  }
}
