export type TaxMode =
  | 'none'
  | 'equity_auto'
  | 'equity_ltcg'
  | 'equity_stcg'
  | 'fd_annual'
  | 'debt_redemption'
  | 'debt_slab'
  | 'custom'

export interface LoanInput {
  amount: number
  tenureMonths: number
  interestRate: number
  processingFee: number
  feeGstEnabled?: boolean
  downPaymentPercent?: number
  foreclosureMonth?: number | null
  foreclosurePenaltyPercent?: number
  initialCapital?: number | null
  liquidityBuffer?: number
}

export type InvestmentMode = 'lumpsum' | 'sip' | 'hybrid'

export interface InvestmentInput {
  mode?: InvestmentMode
  amount: number
  sipAmount?: number
  tenureMonths: number
  returnRate: number
  taxMode?: TaxMode
  taxRate?: number
  ltcgExemption?: number
}

export interface LoanMonthlyPoint {
  month: number
  emiPaid: number
  principalPaid: number
  interestPaid: number
  cumulativeOutflow: number
  remainingBalance: number
}

export interface LoanYearlyPoint {
  year: number
  principalPaid: number
  interestPaid: number
  cumulativeOutflow: number
  remainingBalance: number
}

export interface LoanResult {
  carPrice: number
  downPayment: number
  loanPrincipal: number
  emi: number
  effectiveIrrRate: number | null
  totalInterest: number
  processingFee: number
  effectiveFee: number
  foreclosurePenalty: number
  totalCost: number
  totalPayment: number
  activeMonths: number
  monthlyBreakdown: LoanMonthlyPoint[]
  yearlyBreakdown: LoanYearlyPoint[]
}

export interface InvestmentMonthlyPoint {
  month: number
  contributed: number
  corpus: number
  gain: number
  postTaxCorpus: number
  postTaxGain: number
}

export interface InvestmentYearlyPoint {
  year: number
  contributed: number
  corpus: number
  gain: number
  postTaxCorpus: number
  postTaxGain: number
}

export interface InvestmentResult {
  totalInvested: number
  futureValue: number
  totalGain: number
  taxAmount: number
  postTaxFutureValue: number
  postTaxGain: number
  monthlyBreakdown: InvestmentMonthlyPoint[]
  yearlyBreakdown: InvestmentYearlyPoint[]
}

export type ComparisonWinner = 'loan_invest' | 'cash' | 'break_even'

export interface TimelinePoint {
  year: number
  investmentCorpus: number
  cumulativeLoanOutflow: number
  investmentGain: number
  loanCostToDate: number
  sipCorpus: number
}

export interface MonthlyTimelinePoint {
  month: number
  investmentCorpus: number
  cumulativeLoanOutflow: number
  investmentGain: number
  loanCostToDate: number
  remainingLoanBalance: number
  sipCorpus: number
}

export interface LiquidityStatus {
  enabled: boolean
  initialCapital: number
  liquidityBuffer: number
  cashRemainingAfterPurchase: number
  breached: boolean
  shortfall: number
}

export interface ComparisonResult {
  loan: LoanResult
  investment: InvestmentResult
  netProfit: number
  winner: ComparisonWinner
  breakEvenReturnRate: number | null
  sipAlternativeValue: number
  sipPreTaxValue: number
  liquidity: LiquidityStatus
  timeline: TimelinePoint[]
  monthlyTimeline: MonthlyTimelinePoint[]
}

const BREAK_EVEN_EPSILON = 0.01
const GST_MULTIPLIER = 1.18

function validateNonNegative(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a non-negative finite number.`)
  }
}

function validatePositiveInt(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0 || !Number.isInteger(value)) {
    throw new Error(`${name} must be a positive integer.`)
  }
}

export function getEffectiveTaxRate(
  taxMode: TaxMode = 'none',
  customTaxRate = 0,
  holdingMonths = 60,
): number {
  switch (taxMode) {
    case 'none':
      return 0
    case 'equity_auto':
    case 'equity_ltcg':
      return holdingMonths <= 12 ? 20 : 12.5
    case 'equity_stcg':
      return 20
    case 'fd_annual':
    case 'debt_redemption':
    case 'debt_slab':
      return customTaxRate > 0 ? customTaxRate : 30
    case 'custom':
      return customTaxRate
  }
}

function isAnnualTaxMode(taxMode: TaxMode = 'none'): boolean {
  return taxMode === 'fd_annual' || taxMode === 'debt_slab'
}

export function computeTaxOnGain(
  gain: number,
  taxMode: TaxMode = 'none',
  customTaxRate = 0,
  ltcgExemption = 0,
  holdingMonths = 60,
): number {
  if (gain <= 0 || taxMode === 'none') return 0
  const rate = getEffectiveTaxRate(taxMode, customTaxRate, holdingMonths) / 100
  if (
    (taxMode === 'equity_auto' || taxMode === 'equity_ltcg') &&
    holdingMonths > 12 &&
    ltcgExemption > 0
  ) {
    return Math.max(0, gain - ltcgExemption) * rate
  }
  return gain * rate
}

/**
 * Solves for the annualized IRR (% p.a.) of the loan cash flows,
 * factoring in upfront fee (+ GST) and any early foreclosure payoff + penalty.
 */
function calculateLoanIrr(
  loanPrincipal: number,
  effectiveFee: number,
  monthlyOutflows: number[],
): number | null {
  if (loanPrincipal <= 0) return null
  const netDisbursed = loanPrincipal - effectiveFee
  if (netDisbursed <= 0) return null

  const npvAtMonthlyRate = (r: number): number => {
    let npv = netDisbursed
    for (let t = 0; t < monthlyOutflows.length; t++) {
      if (monthlyOutflows[t] > 0) {
        npv -= monthlyOutflows[t] / Math.pow(1 + r, t + 1)
      }
    }
    return npv
  }

  let low = 0
  let high = 0.2 // up to 240% p.a.
  if (npvAtMonthlyRate(low) >= 0) return 0

  for (let i = 0; i < 48; i++) {
    const mid = (low + high) / 2
    if (npvAtMonthlyRate(mid) < 0) {
      low = mid
    } else {
      high = mid
    }
  }

  return ((low + high) / 2) * 12 * 100
}

/**
 * Calculates reducing-balance EMI, effective IRR (incl. fees/GST/foreclosure),
 * optional down payment & early foreclosure, and monthly/yearly breakdowns.
 */
export function calculateLoan(input: LoanInput): LoanResult {
  validateNonNegative(input.amount, 'Loan amount')
  validatePositiveInt(input.tenureMonths, 'Loan tenure (months)')
  validateNonNegative(input.interestRate, 'Loan interest rate')
  validateNonNegative(input.processingFee, 'Processing fee')

  const downPaymentPercent = Math.min(80, Math.max(0, input.downPaymentPercent ?? 0))
  const feeGstEnabled = input.feeGstEnabled ?? false
  const foreclosurePenaltyPercent = Math.max(0, input.foreclosurePenaltyPercent ?? 0)
  const rawForeclosure = input.foreclosureMonth ?? null
  const foreclosureMonth =
    rawForeclosure !== null &&
    Number.isInteger(rawForeclosure) &&
    rawForeclosure >= 1 &&
    rawForeclosure < input.tenureMonths
      ? rawForeclosure
      : null

  const carPrice = input.amount
  const downPayment = carPrice * (downPaymentPercent / 100)
  const loanPrincipal = Math.max(0, carPrice - downPayment)
  const effectiveFee = input.processingFee * (feeGstEnabled ? GST_MULTIPLIER : 1)

  const { tenureMonths, interestRate, processingFee } = input
  const monthlyRate = interestRate / (12 * 100)

  let emi = 0
  if (loanPrincipal > 0) {
    if (monthlyRate === 0) {
      emi = loanPrincipal / tenureMonths
    } else {
      const factor = Math.pow(1 + monthlyRate, tenureMonths)
      emi = (loanPrincipal * monthlyRate * factor) / (factor - 1)
    }
  }

  const activeMonths = foreclosureMonth ?? tenureMonths
  const monthlyBreakdown: LoanMonthlyPoint[] = []
  const yearlyBreakdown: LoanYearlyPoint[] = []
  const monthlyOutflowsForIrr: number[] = []

  let balance = loanPrincipal
  let cumulativeOutflow = effectiveFee
  let totalInterest = 0
  let foreclosurePenalty = 0
  let yearPrincipal = 0
  let yearInterest = 0

  for (let month = 1; month <= tenureMonths; month++) {
    let emiPaid = 0
    let principalForMonth = 0
    let interestForMonth = 0
    let outflowThisMonth = 0

    if (month <= activeMonths && balance > 0) {
      interestForMonth = monthlyRate === 0 ? 0 : balance * monthlyRate
      principalForMonth = Math.min(balance, emi - interestForMonth)
      balance = Math.max(0, balance - principalForMonth)
      emiPaid = emi
      outflowThisMonth = emi
      cumulativeOutflow += emi
      totalInterest += interestForMonth

      if (foreclosureMonth !== null && month === foreclosureMonth && balance > 0) {
        foreclosurePenalty =
          balance *
          (foreclosurePenaltyPercent / 100) *
          (feeGstEnabled ? GST_MULTIPLIER : 1)
        principalForMonth += balance
        outflowThisMonth += balance + foreclosurePenalty
        cumulativeOutflow += balance + foreclosurePenalty
        balance = 0
      }
    }

    monthlyOutflowsForIrr.push(outflowThisMonth)
    yearPrincipal += principalForMonth
    yearInterest += interestForMonth

    monthlyBreakdown.push({
      month,
      emiPaid,
      principalPaid: principalForMonth,
      interestPaid: interestForMonth,
      cumulativeOutflow,
      remainingBalance: balance,
    })

    if (month % 12 === 0 || month === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(month / 12),
        principalPaid: yearPrincipal,
        interestPaid: yearInterest,
        cumulativeOutflow,
        remainingBalance: balance,
      })
      yearPrincipal = 0
      yearInterest = 0
    }
  }

  const totalCost = totalInterest + effectiveFee + foreclosurePenalty
  const totalPayment = loanPrincipal + totalCost
  const effectiveIrrRate = calculateLoanIrr(
    loanPrincipal,
    effectiveFee,
    monthlyOutflowsForIrr,
  )

  return {
    carPrice,
    downPayment,
    loanPrincipal,
    emi,
    effectiveIrrRate,
    totalInterest,
    processingFee,
    effectiveFee,
    foreclosurePenalty,
    totalCost,
    totalPayment,
    activeMonths,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}

function resolveInvestmentAmounts(input: InvestmentInput): {
  lumpSum: number
  monthlySip: number
} {
  const mode = input.mode ?? 'lumpsum'
  const lumpSum = mode === 'sip' ? 0 : input.amount
  const monthlySip = mode === 'lumpsum' ? 0 : (input.sipAmount ?? 0)
  return { lumpSum, monthlySip }
}

/**
 * Calculates lump-sum, SIP, or hybrid investment future value with monthly compounding,
 * supporting both annual-tax compounding (FDs) and redemption-tax (Equity/Debt MFs).
 */
export function calculateInvestment(input: InvestmentInput): InvestmentResult {
  validateNonNegative(input.amount, 'Investment amount')
  validateNonNegative(input.sipAmount ?? 0, 'Monthly SIP amount')
  validatePositiveInt(input.tenureMonths, 'Investment tenure (months)')
  validateNonNegative(input.returnRate, 'Investment return rate')

  const {
    tenureMonths,
    returnRate,
    taxMode = 'none',
    taxRate = 0,
    ltcgExemption = 0,
  } = input
  const { lumpSum, monthlySip } = resolveInvestmentAmounts(input)
  const monthlyRate = returnRate / (12 * 100)
  const annualTax = isAnnualTaxMode(taxMode)
  const effectiveRatePct = getEffectiveTaxRate(taxMode, taxRate, tenureMonths)
  const postTaxMonthlyRate =
    (returnRate * (1 - effectiveRatePct / 100)) / (12 * 100)

  const monthlyBreakdown: InvestmentMonthlyPoint[] = []
  const yearlyBreakdown: InvestmentYearlyPoint[] = []

  let contributed = lumpSum
  let corpus = lumpSum
  let annualTaxCorpus = lumpSum

  for (let month = 1; month <= tenureMonths; month++) {
    if (monthlyRate > 0) {
      corpus *= 1 + monthlyRate
    }
    if (annualTax && postTaxMonthlyRate > 0) {
      annualTaxCorpus *= 1 + postTaxMonthlyRate
    }

    contributed += monthlySip
    corpus += monthlySip
    annualTaxCorpus += monthlySip

    const gain = corpus - contributed

    let postTaxCorpus: number
    let postTaxGain: number
    if (annualTax) {
      postTaxCorpus = annualTaxCorpus
      postTaxGain = postTaxCorpus - contributed
    } else {
      const tax = computeTaxOnGain(gain, taxMode, taxRate, ltcgExemption, month)
      postTaxGain = gain - tax
      postTaxCorpus = contributed + postTaxGain
    }

    monthlyBreakdown.push({
      month,
      contributed,
      corpus,
      gain,
      postTaxCorpus,
      postTaxGain,
    })

    if (month % 12 === 0 || month === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(month / 12),
        contributed,
        corpus,
        gain,
        postTaxCorpus,
        postTaxGain,
      })
    }
  }

  const last = monthlyBreakdown[monthlyBreakdown.length - 1]
  const totalInvested = last.contributed
  const futureValue = last.corpus
  const totalGain = last.gain
  const postTaxGain = last.postTaxGain
  const postTaxFutureValue = last.postTaxCorpus
  const taxAmount = Math.max(0, totalGain - postTaxGain)

  return {
    totalInvested,
    futureValue,
    totalGain,
    taxAmount,
    postTaxFutureValue,
    postTaxGain,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}

interface SipState {
  contributed: number
  preTaxCorpus: number
  postTaxCorpus: number
}

/**
 * Builds Path A (Cash Purchase + Invest Avoided Upfront Fee + Invest Saved Monthly EMI)
 * under pure cash-flow parity.
 */
function buildPathATimeline(
  loan: LoanResult,
  initialCorpusA: number,
  annualReturnRate: number,
  horizonMonths: number,
  taxMode: TaxMode,
  taxRate: number,
  ltcgExemption: number,
  monthlySip = 0,
  investmentTenureMonths = 0,
): SipState[] {
  const monthlyRate = annualReturnRate / (12 * 100)
  const annualTax = isAnnualTaxMode(taxMode)
  const effectiveRatePct = getEffectiveTaxRate(taxMode, taxRate, horizonMonths)
  const postTaxMonthlyRate =
    (annualReturnRate * (1 - effectiveRatePct / 100)) / (12 * 100)

  const states: SipState[] = []
  let contributed = initialCorpusA
  let preTaxCorpus = initialCorpusA
  let annualTaxCorpus = initialCorpusA

  for (let month = 1; month <= horizonMonths; month++) {
    if (monthlyRate > 0) {
      preTaxCorpus *= 1 + monthlyRate
    }
    if (annualTax && postTaxMonthlyRate > 0) {
      annualTaxCorpus *= 1 + postTaxMonthlyRate
    }

    const loanPoint = loan.monthlyBreakdown[month - 1]
    const cashOutflowThisMonth = loanPoint ? loanPoint.emiPaid : 0

    let extraPrincipalPayoff = 0
    if (
      loanPoint &&
      loan.activeMonths < loan.monthlyBreakdown.length &&
      month === loan.activeMonths
    ) {
      const prevOutflow =
        month > 1
          ? loan.monthlyBreakdown[month - 2].cumulativeOutflow
          : loan.effectiveFee
      const actualOutflowThisMonth = loanPoint.cumulativeOutflow - prevOutflow
      extraPrincipalPayoff = Math.max(
        0,
        actualOutflowThisMonth - loanPoint.emiPaid,
      )
    }

    const sipMatchThisMonth =
      month <= investmentTenureMonths ? monthlySip : 0
    const savedThisMonth =
      cashOutflowThisMonth + extraPrincipalPayoff + sipMatchThisMonth
    contributed += savedThisMonth
    preTaxCorpus += savedThisMonth
    annualTaxCorpus += savedThisMonth

    let postTaxCorpus: number
    if (annualTax) {
      postTaxCorpus = annualTaxCorpus
    } else {
      const gain = Math.max(0, preTaxCorpus - contributed)
      const tax = computeTaxOnGain(gain, taxMode, taxRate, ltcgExemption, month)
      postTaxCorpus = contributed + (gain - tax)
    }

    states.push({
      contributed,
      preTaxCorpus,
      postTaxCorpus,
    })
  }

  return states
}

function getPathAInitialCorpus(
  loan: LoanResult,
  investmentAmount: number,
  mode: InvestmentMode = 'lumpsum',
): number {
  // In pure SIP mode there is no retained lump sum; Path A still keeps the avoided upfront fee.
  if (mode === 'sip') {
    return loan.effectiveFee
  }
  // Under W0 parity: Path A keeps the avoided upfront fee (plus any extra capital above loanPrincipal)
  return Math.max(0, loan.effectiveFee + (investmentAmount - loan.loanPrincipal))
}

function computeNetAdvantage(
  investment: InvestmentResult,
  pathAStates: SipState[],
): number {
  const finalPathA = pathAStates[pathAStates.length - 1]
  return investment.postTaxFutureValue - finalPathA.postTaxCorpus
}

/**
 * Solves for the pre-tax annual return rate (%) at which post-tax Net Advantage == 0.
 */
function calculateBreakEvenReturnRate(
  loan: LoanResult,
  investmentInput: InvestmentInput,
  initialCorpusA: number,
  horizonMonths: number,
): number | null {
  const { lumpSum, monthlySip } = resolveInvestmentAmounts(investmentInput)
  if ((lumpSum <= 0 && monthlySip <= 0) || investmentInput.tenureMonths <= 0) {
    return null
  }

  const taxMode = investmentInput.taxMode ?? 'none'
  const taxRate = investmentInput.taxRate ?? 0
  const ltcgExemption = investmentInput.ltcgExemption ?? 0

  const evaluateAtRate = (rate: number): number => {
    const inv = calculateInvestment({ ...investmentInput, returnRate: rate })
    const pathA = buildPathATimeline(
      loan,
      initialCorpusA,
      rate,
      horizonMonths,
      taxMode,
      taxRate,
      ltcgExemption,
      monthlySip,
      investmentInput.tenureMonths,
    )
    return computeNetAdvantage(inv, pathA)
  }

  let low = 0
  let high = 60
  if (evaluateAtRate(low) >= 0) return 0
  if (evaluateAtRate(high) < 0) return null

  for (let i = 0; i < 50; i++) {
    const mid = (low + high) / 2
    if (evaluateAtRate(mid) < 0) {
      low = mid
    } else {
      high = mid
    }
  }

  return (low + high) / 2
}

/**
 * Compares Path B ("Take Loan + Invest Retained Capital") against
 * Path A ("Pay Cash Outright + Invest Saved EMI & Avoided Fee")
 * under exact cash-flow parity.
 */
export function compareOptions(
  loanInput: LoanInput,
  investmentInput: InvestmentInput,
): ComparisonResult {
  const loan = calculateLoan(loanInput)
  const investment = calculateInvestment(investmentInput)

  const taxMode = investmentInput.taxMode ?? 'none'
  const taxRate = investmentInput.taxRate ?? 0
  const ltcgExemption = investmentInput.ltcgExemption ?? 0
  const { lumpSum, monthlySip } = resolveInvestmentAmounts(investmentInput)
  const horizonMonths = Math.max(loanInput.tenureMonths, investmentInput.tenureMonths)
  const initialCorpusA = getPathAInitialCorpus(
    loan,
    lumpSum,
    investmentInput.mode ?? 'lumpsum',
  )

  const pathAStates = buildPathATimeline(
    loan,
    initialCorpusA,
    investmentInput.returnRate,
    horizonMonths,
    taxMode,
    taxRate,
    ltcgExemption,
    monthlySip,
    investmentInput.tenureMonths,
  )

  const netProfit = computeNetAdvantage(investment, pathAStates)
  let winner: ComparisonWinner = 'break_even'
  if (netProfit > BREAK_EVEN_EPSILON) {
    winner = 'loan_invest'
  } else if (netProfit < -BREAK_EVEN_EPSILON) {
    winner = 'cash'
  }

  const breakEvenReturnRate = calculateBreakEvenReturnRate(
    loan,
    investmentInput,
    initialCorpusA,
    horizonMonths,
  )

  const finalPathA = pathAStates[pathAStates.length - 1]
  const sipAlternativeValue = finalPathA.postTaxCorpus
  const sipPreTaxValue = finalPathA.preTaxCorpus

  const rawBuffer = Math.max(0, loanInput.liquidityBuffer ?? 0)
  const rawW0 = loanInput.initialCapital ?? null
  const liquidityEnabled = rawW0 !== null && rawW0 > 0 && rawBuffer > 0
  const initialCapital = rawW0 ?? loan.carPrice + loan.effectiveFee
  const cashRemainingAfterPurchase = initialCapital - loan.carPrice
  const breached = liquidityEnabled && cashRemainingAfterPurchase < rawBuffer
  const shortfall = breached
    ? Math.max(0, rawBuffer - cashRemainingAfterPurchase)
    : 0

  const liquidity: LiquidityStatus = {
    enabled: liquidityEnabled,
    initialCapital,
    liquidityBuffer: rawBuffer,
    cashRemainingAfterPurchase,
    breached,
    shortfall,
  }

  const monthlyTimeline: MonthlyTimelinePoint[] = []
  const timeline: TimelinePoint[] = []

  let cumulativeLoanInterestAndFee = loan.effectiveFee

  for (let month = 1; month <= horizonMonths; month++) {
    const invPoint =
      investment.monthlyBreakdown[month - 1] ??
      investment.monthlyBreakdown[investment.monthlyBreakdown.length - 1]
    const loanPoint =
      loan.monthlyBreakdown[month - 1] ??
      loan.monthlyBreakdown[loan.monthlyBreakdown.length - 1]
    const pathAPoint = pathAStates[month - 1]

    if (month <= loan.monthlyBreakdown.length) {
      cumulativeLoanInterestAndFee += loan.monthlyBreakdown[month - 1].interestPaid
      if (loan.foreclosurePenalty > 0 && month === loan.activeMonths) {
        cumulativeLoanInterestAndFee += loan.foreclosurePenalty
      }
    }

    monthlyTimeline.push({
      month,
      investmentCorpus: invPoint.postTaxCorpus,
      cumulativeLoanOutflow: loanPoint.cumulativeOutflow,
      investmentGain: invPoint.postTaxGain,
      loanCostToDate: cumulativeLoanInterestAndFee,
      remainingLoanBalance: loanPoint.remainingBalance,
      sipCorpus: pathAPoint.postTaxCorpus,
    })

    if (month % 12 === 0 || month === horizonMonths) {
      timeline.push({
        year: Math.ceil(month / 12),
        investmentCorpus: invPoint.postTaxCorpus,
        cumulativeLoanOutflow: loanPoint.cumulativeOutflow,
        investmentGain: invPoint.postTaxGain,
        loanCostToDate: cumulativeLoanInterestAndFee,
        sipCorpus: pathAPoint.postTaxCorpus,
      })
    }
  }

  return {
    loan,
    investment,
    netProfit,
    winner,
    breakEvenReturnRate,
    sipAlternativeValue,
    sipPreTaxValue,
    liquidity,
    timeline,
    monthlyTimeline,
  }
}
