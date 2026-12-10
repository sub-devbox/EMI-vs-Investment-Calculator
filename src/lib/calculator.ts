export interface LoanInput {
  amount: number
  tenureMonths: number
  interestRate: number
  processingFee: number
}

export interface InvestmentInput {
  amount: number
  tenureMonths: number
  returnRate: number
}

export interface LoanMonthlyPoint {
  month: number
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
  emi: number
  totalInterest: number
  processingFee: number
  totalCost: number
  totalPayment: number
  monthlyBreakdown: LoanMonthlyPoint[]
  yearlyBreakdown: LoanYearlyPoint[]
}

export interface InvestmentMonthlyPoint {
  month: number
  corpus: number
  gain: number
}

export interface InvestmentYearlyPoint {
  year: number
  corpus: number
  gain: number
}

export interface InvestmentResult {
  futureValue: number
  totalGain: number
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
  timeline: TimelinePoint[]
  monthlyTimeline: MonthlyTimelinePoint[]
}

const BREAK_EVEN_EPSILON = 0.01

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

/**
 * Calculates reducing-balance EMI, total interest, total payment (including processing fee),
 * and a year-by-year amortization breakdown.
 */
export function calculateLoan(input: LoanInput): LoanResult {
  validateNonNegative(input.amount, 'Loan amount')
  validatePositiveInt(input.tenureMonths, 'Loan tenure (months)')
  validateNonNegative(input.interestRate, 'Loan interest rate')
  validateNonNegative(input.processingFee, 'Processing fee')

  const { amount: principal, tenureMonths, interestRate, processingFee } = input
  const monthlyRate = interestRate / (12 * 100)

  let emi = 0
  if (principal > 0) {
    if (monthlyRate === 0) {
      emi = principal / tenureMonths
    } else {
      const factor = Math.pow(1 + monthlyRate, tenureMonths)
      emi = (principal * monthlyRate * factor) / (factor - 1)
    }
  }

  const totalEmiPayment = emi * tenureMonths
  const totalInterest = Math.max(0, totalEmiPayment - principal)
  const totalCost = totalInterest + processingFee
  const totalPayment = totalEmiPayment + processingFee

  const monthlyBreakdown: LoanMonthlyPoint[] = []
  const yearlyBreakdown: LoanYearlyPoint[] = []
  let balance = principal
  let cumulativeOutflow = processingFee
  let yearPrincipal = 0
  let yearInterest = 0

  for (let month = 1; month <= tenureMonths; month++) {
    const interestForMonth = monthlyRate === 0 ? 0 : balance * monthlyRate
    const principalForMonth = Math.min(balance, emi - interestForMonth)
    balance = Math.max(0, balance - principalForMonth)

    yearPrincipal += principalForMonth
    yearInterest += interestForMonth
    cumulativeOutflow += emi

    monthlyBreakdown.push({
      month,
      principalPaid: principalForMonth,
      interestPaid: interestForMonth,
      cumulativeOutflow,
      remainingBalance: balance,
    })

    const isYearEnd = month % 12 === 0 || month === tenureMonths
    if (isYearEnd) {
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

  return {
    emi,
    totalInterest,
    processingFee,
    totalCost,
    totalPayment,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}

/**
 * Calculates lump-sum investment future value with monthly compounding
 * and a year-by-year corpus breakdown.
 */
export function calculateInvestment(input: InvestmentInput): InvestmentResult {
  validateNonNegative(input.amount, 'Investment amount')
  validatePositiveInt(input.tenureMonths, 'Investment tenure (months)')
  validateNonNegative(input.returnRate, 'Investment return rate')

  const { amount: principal, tenureMonths, returnRate } = input
  const monthlyRate = returnRate / (12 * 100)

  const futureValue =
    principal === 0
      ? 0
      : monthlyRate === 0
        ? principal
        : principal * Math.pow(1 + monthlyRate, tenureMonths)
  const totalGain = futureValue - principal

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

    monthlyBreakdown.push({
      month,
      corpus,
      gain,
    })

    if (month % 12 === 0 || month === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(month / 12),
        corpus,
        gain,
      })
    }
  }

  return {
    futureValue,
    totalGain,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}

/**
 * Computes the future value of investing `monthlySip` at `annualReturnRate`
 * during the loan tenure, and compounding any remaining months up to `horizonMonths`.
 */
function calculateSipAtMonth(
  monthlySip: number,
  annualReturnRate: number,
  loanTenureMonths: number,
  month: number,
): number {
  if (monthlySip <= 0 || month <= 0) return 0

  const monthlyRate = annualReturnRate / (12 * 100)
  const contributionMonths = Math.min(month, loanTenureMonths)

  let sipCorpus: number
  if (monthlyRate === 0) {
    sipCorpus = monthlySip * contributionMonths
  } else {
    sipCorpus =
      monthlySip * ((Math.pow(1 + monthlyRate, contributionMonths) - 1) / monthlyRate)
  }

  const extraMonths = Math.max(0, month - loanTenureMonths)
  if (extraMonths > 0 && monthlyRate > 0) {
    sipCorpus *= Math.pow(1 + monthlyRate, extraMonths)
  }

  return sipCorpus
}

/**
 * Computes the annual return rate (%) needed for the investment gain
 * to equal the total loan cost (interest + processing fee).
 */
function calculateBreakEvenReturnRate(
  investmentAmount: number,
  investmentMonths: number,
  totalLoanCost: number,
): number | null {
  if (investmentAmount <= 0 || investmentMonths <= 0) {
    return null
  }
  if (totalLoanCost <= 0) {
    return 0
  }

  const requiredMonthlyRate =
    Math.pow(1 + totalLoanCost / investmentAmount, 1 / investmentMonths) - 1
  return requiredMonthlyRate * 12 * 100
}

/**
 * Compares "Take Loan + Invest Cash" against "Pay Cash Upfront",
 * including break-even return rate, optional SIP alternative, and chart timeline.
 */
export function compareOptions(
  loanInput: LoanInput,
  investmentInput: InvestmentInput,
): ComparisonResult {
  const loan = calculateLoan(loanInput)
  const investment = calculateInvestment(investmentInput)

  const netProfit = investment.totalGain - loan.totalCost
  let winner: ComparisonWinner = 'break_even'
  if (netProfit > BREAK_EVEN_EPSILON) {
    winner = 'loan_invest'
  } else if (netProfit < -BREAK_EVEN_EPSILON) {
    winner = 'cash'
  }

  const breakEvenReturnRate = calculateBreakEvenReturnRate(
    investmentInput.amount,
    investmentInput.tenureMonths,
    loan.totalCost,
  )

  const horizonMonths = Math.max(loanInput.tenureMonths, investmentInput.tenureMonths)
  const sipAlternativeValue = calculateSipAtMonth(
    loan.emi,
    investmentInput.returnRate,
    loanInput.tenureMonths,
    horizonMonths,
  )

  const monthlyTimeline: MonthlyTimelinePoint[] = []
  const timeline: TimelinePoint[] = []

  let cumulativeLoanInterestAndFee = loanInput.processingFee

  for (let month = 1; month <= horizonMonths; month++) {
    const invPoint =
      investment.monthlyBreakdown[month - 1] ??
      investment.monthlyBreakdown[investment.monthlyBreakdown.length - 1]
    const loanPoint =
      loan.monthlyBreakdown[month - 1] ??
      loan.monthlyBreakdown[loan.monthlyBreakdown.length - 1]

    if (month <= loan.monthlyBreakdown.length) {
      cumulativeLoanInterestAndFee += loan.monthlyBreakdown[month - 1].interestPaid
    }

    const sipCorpus = calculateSipAtMonth(
      loan.emi,
      investmentInput.returnRate,
      loanInput.tenureMonths,
      month,
    )

    monthlyTimeline.push({
      month,
      investmentCorpus: invPoint.corpus,
      cumulativeLoanOutflow: loanPoint.cumulativeOutflow,
      investmentGain: invPoint.gain,
      loanCostToDate: cumulativeLoanInterestAndFee,
      remainingLoanBalance: loanPoint.remainingBalance,
      sipCorpus,
    })

    if (month % 12 === 0 || month === horizonMonths) {
      timeline.push({
        year: Math.ceil(month / 12),
        investmentCorpus: invPoint.corpus,
        cumulativeLoanOutflow: loanPoint.cumulativeOutflow,
        investmentGain: invPoint.gain,
        loanCostToDate: cumulativeLoanInterestAndFee,
        sipCorpus,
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
    timeline,
    monthlyTimeline,
  }
}
