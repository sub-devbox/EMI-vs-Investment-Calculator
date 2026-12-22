import type {
  InvestmentInput,
  InvestmentMode,
  LoanInput,
  TaxMode,
} from '@/lib/calculator'

export const SCENARIO_SCHEMA_VERSION = 2 as const

export const SUPPORTED_CURRENCIES = ['INR'] as const
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number]

export const SUPPORTED_TAX_MODES: readonly TaxMode[] = [
  'none',
  'equity_auto',
  'equity_ltcg',
  'equity_stcg',
  'fd_annual',
  'debt_redemption',
  'debt_slab',
  'custom',
] as const

export const SUPPORTED_INVESTMENT_MODES: readonly InvestmentMode[] = [
  'lumpsum',
  'sip',
  'hybrid',
] as const

export interface ScenarioData {
  version: typeof SCENARIO_SCHEMA_VERSION
  currency: CurrencyCode
  loan: Required<LoanInput>
  investment: Required<InvestmentInput>
}

export const DEFAULT_SCENARIO: ScenarioData = {
  version: SCENARIO_SCHEMA_VERSION,
  currency: 'INR',
  loan: {
    amount: 1_000_000,
    tenureMonths: 60,
    interestRate: 9.0,
    processingFee: 5_000,
    feeGstEnabled: true,
    downPaymentPercent: 0,
    foreclosureMonth: null,
    foreclosurePenaltyPercent: 0,
    initialCapital: null,
    liquidityBuffer: 0,
  },
  investment: {
    mode: 'lumpsum',
    amount: 1_000_000,
    sipAmount: 0,
    tenureMonths: 60,
    returnRate: 12.0,
    taxMode: 'equity_auto',
    taxRate: 12.5,
    ltcgExemption: 125_000,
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

function readOptionalNonNegativeNumber(
  obj: Record<string, unknown>,
  key: string,
  label: string,
  fallback: number,
): { ok: true; value: number } | { ok: false; error: string } {
  if (obj[key] === undefined) {
    return { ok: true, value: fallback }
  }
  return readNonNegativeNumber(obj, key, label)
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
 * Parses and strictly validates an imported scenario JSON string (supports v1 and v2).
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

  if (parsed.version !== 1 && parsed.version !== SCENARIO_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Unsupported scenario version: ${String(parsed.version)}. Expected version 1 or ${SCENARIO_SCHEMA_VERSION}.`,
    }
  }

  if (
    typeof parsed.currency !== 'string' ||
    !(SUPPORTED_CURRENCIES as readonly string[]).includes(parsed.currency)
  ) {
    return {
      ok: false,
      error: `Unsupported currency "${String(parsed.currency)}". Only INR is supported.`,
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

  const feeGstEnabled =
    typeof parsed.loan.feeGstEnabled === 'boolean'
      ? parsed.loan.feeGstEnabled
      : false

  const downPaymentPercent = readOptionalNonNegativeNumber(
    parsed.loan,
    'downPaymentPercent',
    'loan.downPaymentPercent',
    0,
  )
  if (!downPaymentPercent.ok) return downPaymentPercent

  let foreclosureMonth: number | null = null
  if (
    parsed.loan.foreclosureMonth !== undefined &&
    parsed.loan.foreclosureMonth !== null
  ) {
    const fc = readPositiveInt(
      parsed.loan,
      'foreclosureMonth',
      'loan.foreclosureMonth',
    )
    if (!fc.ok) return fc
    foreclosureMonth = fc.value
  }

  const foreclosurePenaltyPercent = readOptionalNonNegativeNumber(
    parsed.loan,
    'foreclosurePenaltyPercent',
    'loan.foreclosurePenaltyPercent',
    0,
  )
  if (!foreclosurePenaltyPercent.ok) return foreclosurePenaltyPercent

  let initialCapital: number | null = null
  if (
    parsed.loan.initialCapital !== undefined &&
    parsed.loan.initialCapital !== null
  ) {
    const ic = readNonNegativeNumber(
      parsed.loan,
      'initialCapital',
      'loan.initialCapital',
    )
    if (!ic.ok) return ic
    initialCapital = ic.value
  }

  const liquidityBuffer = readOptionalNonNegativeNumber(
    parsed.loan,
    'liquidityBuffer',
    'loan.liquidityBuffer',
    0,
  )
  if (!liquidityBuffer.ok) return liquidityBuffer

  const invAmount = readNonNegativeNumber(
    parsed.investment,
    'amount',
    'investment.amount',
  )
  if (!invAmount.ok) return invAmount

  let invMode: InvestmentMode = 'lumpsum'
  if (parsed.investment.mode !== undefined) {
    if (
      typeof parsed.investment.mode !== 'string' ||
      !(SUPPORTED_INVESTMENT_MODES as readonly string[]).includes(
        parsed.investment.mode,
      )
    ) {
      return {
        ok: false,
        error: `Unsupported investment.mode "${String(parsed.investment.mode)}".`,
      }
    }
    invMode = parsed.investment.mode as InvestmentMode
  }

  const sipAmount = readOptionalNonNegativeNumber(
    parsed.investment,
    'sipAmount',
    'investment.sipAmount',
    0,
  )
  if (!sipAmount.ok) return sipAmount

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

  let taxMode: TaxMode = 'none'
  if (parsed.investment.taxMode !== undefined) {
    if (
      typeof parsed.investment.taxMode !== 'string' ||
      !(SUPPORTED_TAX_MODES as readonly string[]).includes(
        parsed.investment.taxMode,
      )
    ) {
      return {
        ok: false,
        error: `Unsupported taxMode "${String(parsed.investment.taxMode)}".`,
      }
    }
    taxMode = parsed.investment.taxMode as TaxMode
  }

  const taxRate = readOptionalNonNegativeNumber(
    parsed.investment,
    'taxRate',
    'investment.taxRate',
    0,
  )
  if (!taxRate.ok) return taxRate

  const ltcgExemption = readOptionalNonNegativeNumber(
    parsed.investment,
    'ltcgExemption',
    'investment.ltcgExemption',
    0,
  )
  if (!ltcgExemption.ok) return ltcgExemption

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
        feeGstEnabled,
        downPaymentPercent: Math.min(80, downPaymentPercent.value),
        foreclosureMonth,
        foreclosurePenaltyPercent: foreclosurePenaltyPercent.value,
        initialCapital,
        liquidityBuffer: liquidityBuffer.value,
      },
      investment: {
        mode: invMode,
        amount: invAmount.value,
        sipAmount: sipAmount.value,
        tenureMonths: invTenure.value,
        returnRate: invRate.value,
        taxMode,
        taxRate: taxRate.value,
        ltcgExemption: ltcgExemption.value,
      },
    },
  }
}
