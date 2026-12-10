export type TaxMode = 'none' | 'equity_ltcg' | 'equity_stcg' | 'debt_slab' | 'custom'

export interface LoanInput {
  amount: number
  tenureMonths: number
  interestRate: number
  processingFee: number
  feeGstEnabled?: boolean
  downPaymentPercent?: number
  foreclosureMonth?: number | null
  foreclosurePenaltyPercent?: number
}

export interface InvestmentInput {
  amount: number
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
  corpus: number
  gain: number
  postTaxCorpus: number
  postTaxGain: number
}

export interface InvestmentYearlyPoint {
  year: number
  corpus: number
  gain: number
  postTaxCorpus: number
  postTaxGain: number
}

export interface InvestmentResult {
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

export interface ComparisonResult {
  loan: LoanResult
  investment: InvestmentResult
  netProfit: number
  winner: ComparisonWinner
  breakEvenReturnRate: number | null
  sipAlternativeValue: number
  sipPreTaxValue: number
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
): number {
  switch (taxMode) {
    case 'none':
      return 0
    case 'equity_ltcg':
      return 12.5
    case 'equity_stcg':
      return 20
    case 'debt_slab':
      return customTaxRate > 0 ? customTaxRate : 30
    case 'custom':
      return customTaxRate
  }
}

export function computeTaxOnGain(
  gain: number,
  taxMode: TaxMode = 'none',
  customTaxRate = 0,
  ltcgExemption = 0,
): number {
  if (gain <= 0 || taxMode === 'none') return 0
  const rate = getEffectiveTaxRate(taxMode, customTaxRate) / 100
  if (taxMode === 'equity_ltcg' && ltcgExemption > 0) {
    return Math.max(0, gain - ltcgExemption) * rate
  }
  return gain * rate
}

/**
 * Calculates reducing-balance EMI, total interest, effective fee (with optional 18% GST),
 * optional down payment & early foreclosure, and monthly/yearly amortization breakdowns.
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

    if (month <= activeMonths && balance > 0) {
      interestForMonth = monthlyRate === 0 ? 0 : balance * monthlyRate
      principalForMonth = Math.min(balance, emi - interestForMonth)
      balance = Math.max(0, balance - principalForMonth)
      emiPaid = emi
      cumulativeOutflow += emi
      totalInterest += interestForMonth

      if (foreclosureMonth !== null && month === foreclosureMonth && balance > 0) {
        foreclosurePenalty =
          balance *
          (foreclosurePenaltyPercent / 100) *
          (feeGstEnabled ? GST_MULTIPLIER : 1)
        principalForMonth += balance
        cumulativeOutflow += balance + foreclosurePenalty
        balance = 0
      }
    }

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

  return {
    carPrice,
    downPayment,
    loanPrincipal,
    emi,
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

/**
 * Calculates lump-sum investment future value with monthly compounding,
 * optional tax drag, and monthly/yearly corpus breakdowns.
 */
export function calculateInvestment(input: InvestmentInput): InvestmentResult {
  validateNonNegative(input.amount, 'Investment amount')
  validatePositiveInt(input.tenureMonths, 'Investment tenure (months)')
  validateNonNegative(input.returnRate, 'Investment return rate')

  const {
    amount: principal,
    tenureMonths,
    returnRate,
    taxMode = 'none',
    taxRate = 0,
    ltcgExemption = 0,
  } = input
  const monthlyRate = returnRate / (12 * 100)

  const monthlyBreakdown: InvestmentMonthlyPoint[] = []
  const yearlyBreakdown: InvestmentYearlyPoint[] = []

  for (let month = 1; month <= tenureMonths; month++) {
    const corpus =
      principal === 0
        ? 0
        : monthlyRate === 0
          ? principal
          : principal * Math.pow(1 + monthlyRate, month)
    const gain = corpus - principal
    const tax = computeTaxOnGain(gain, taxMode, taxRate, ltcgExemption)
    const postTaxGain = gain - tax
    const postTaxCorpus = principal + postTaxGain

    monthlyBreakdown.push({
      month,
      corpus,
      gain,
      postTaxCorpus,
      postTaxGain,
    })

    if (month % 12 === 0 || month === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(month / 12),
        corpus,
        gain,
        postTaxCorpus,
        postTaxGain,
      })
    }
  }

  const last = monthlyBreakdown[monthlyBreakdown.length - 1]
  const futureValue = last.corpus
  const totalGain = last.gain
  const postTaxGain = last.postTaxGain
  const postTaxFutureValue = last.postTaxCorpus
  const taxAmount = totalGain - postTaxGain

  return {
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

function buildSipTimeline(
  loan: LoanResult,
  annualReturnRate: number,
  horizonMonths: number,
  taxMode: TaxMode,
  taxRate: number,
  ltcgExemption: number,
): SipState[] {
  const monthlyRate = annualReturnRate / (12 * 100)
  const states: SipState[] = []

  let contributed = 0
  let preTaxCorpus = 0

  for (let month = 1; month <= horizonMonths; month++) {
    if (monthlyRate > 0) {
      preTaxCorpus *= 1 + monthlyRate
    }

    const loanPoint = loan.monthlyBreakdown[month - 1]
    const cashOutflowThisMonth = loanPoint ? loanPoint.emiPaid : 0

    // Include foreclosure principal payoff if loan closed early
    let extraPrincipalPayoff = 0
    if (
      loanPoint &&
      loan.activeMonths < loan.monthlyBreakdown.length &&
      month === loan.activeMonths
    ) {
      const interestPlusEmi = loanPoint.emiPaid
      const prevOutflow =
        month > 1 ? loan.monthlyBreakdown[month - 2].cumulativeOutflow : loan.effectiveFee
      const actualOutflowThisMonth = loanPoint.cumulativeOutflow - prevOutflow
      extraPrincipalPayoff = Math.max(0, actualOutflowThisMonth - interestPlusEmi)
    }

    const savedThisMonth = cashOutflowThisMonth + extraPrincipalPayoff
    contributed += savedThisMonth
    preTaxCorpus += savedThisMonth

    const gain = Math.max(0, preTaxCorpus - contributed)
    const tax = computeTaxOnGain(gain, taxMode, taxRate, ltcgExemption)
    const postTaxCorpus = contributed + (gain - tax)

    states.push({
      contributed,
      preTaxCorpus,
      postTaxCorpus,
    })
  }

  return states
}

function computeNetAdvantage(
  loan: LoanResult,
  investment: InvestmentResult,
  sipStates: SipState[],
): number {
  const finalSip = sipStates[sipStates.length - 1]
  // True cash-flow comparison:
  // Loan + Invest ends with Post-Tax Lump-Sum Corpus minus Effective Fee paid upfront.
  // Pay Cash + Invest Saved EMI ends with Post-Tax Saved-EMI SIP Corpus.
  // (When carPrice > loanPrincipal, downPayment is identical in both options.)
  return investment.postTaxFutureValue - finalSip.postTaxCorpus - loan.effectiveFee
}

/**
 * Solves for the pre-tax annual return rate (%) at which post-tax Net Advantage == 0.
 */
function calculateBreakEvenReturnRate(
  loan: LoanResult,
  investmentInput: InvestmentInput,
  horizonMonths: number,
): number | null {
  if (investmentInput.amount <= 0 || investmentInput.tenureMonths <= 0) {
    return null
  }

  const taxMode = investmentInput.taxMode ?? 'none'
  const taxRate = investmentInput.taxRate ?? 0
  const ltcgExemption = investmentInput.ltcgExemption ?? 0

  const evaluateAtRate = (rate: number): number => {
    const inv = calculateInvestment({ ...investmentInput, returnRate: rate })
    const sip = buildSipTimeline(
      loan,
      rate,
      horizonMonths,
      taxMode,
      taxRate,
      ltcgExemption,
    )
    return computeNetAdvantage(loan, inv, sip)
  }

  let low = 0
  let high = 60
  if (evaluateAtRate(low) >= 0) return 0
  if (evaluateAtRate(high) < 0) return null

  for (let i = 0; i < 48; i++) {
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
 * Compares "Take Loan + Invest Cash" against "Pay Cash Upfront + Invest Saved EMI",
 * factoring in post-tax returns, fee GST, down payment, and optional early foreclosure.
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
  const horizonMonths = Math.max(loanInput.tenureMonths, investmentInput.tenureMonths)

  const sipStates = buildSipTimeline(
    loan,
    investmentInput.returnRate,
    horizonMonths,
    taxMode,
    taxRate,
    ltcgExemption,
  )

  const netProfit = computeNetAdvantage(loan, investment, sipStates)
  let winner: ComparisonWinner = 'break_even'
  if (netProfit > BREAK_EVEN_EPSILON) {
    winner = 'loan_invest'
  } else if (netProfit < -BREAK_EVEN_EPSILON) {
    winner = 'cash'
  }

  const breakEvenReturnRate = calculateBreakEvenReturnRate(
    loan,
    investmentInput,
    horizonMonths,
  )

  const finalSip = sipStates[sipStates.length - 1]
  const sipAlternativeValue = finalSip.postTaxCorpus
  const sipPreTaxValue = finalSip.preTaxCorpus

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
    const sipPoint = sipStates[month - 1]

    if (month <= loan.monthlyBreakdown.length) {
      cumulativeLoanInterestAndFee += loan.monthlyBreakdown[month - 1].interestPaid
      if (
        loan.foreclosurePenalty > 0 &&
        month === loan.activeMonths
      ) {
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
      sipCorpus: sipPoint.postTaxCorpus,
    })

    if (month % 12 === 0 || month === horizonMonths) {
      timeline.push({
        year: Math.ceil(month / 12),
        investmentCorpus: invPoint.postTaxCorpus,
        cumulativeLoanOutflow: loanPoint.cumulativeOutflow,
        investmentGain: invPoint.postTaxGain,
        loanCostToDate: cumulativeLoanInterestAndFee,
        sipCorpus: sipPoint.postTaxCorpus,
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
    timeline,
    monthlyTimeline,
  }
}
