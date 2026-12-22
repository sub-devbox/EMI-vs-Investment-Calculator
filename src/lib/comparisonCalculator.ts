import type { PortfolioSummary } from '@/lib/investmentCalculator'
import type { InvestmentPlan } from '@/lib/investmentStorage'
import type { LoanSummary } from '@/lib/loanCalculator'
import type { LoanInputs } from '@/lib/loanStorage'

export type ComparisonWinner = 'loan_invest' | 'cash' | 'break_even'

export interface ComparisonMonthlyRow {
  month: number
  loanInvestValue: number
  cashSavedEmiValue: number
  cumulativeLoanOutflow: number
  cumulativeLoanCost: number
  investmentGain: number
  gainMinusLoanCost: number
  netAdvantage: number
}

export interface ComparisonYearlyRow {
  year: number
  loanInvestValue: number
  cashSavedEmiValue: number
  cumulativeLoanOutflow: number
  cumulativeLoanCost: number
  investmentGain: number
  gainMinusLoanCost: number
  netAdvantage: number
}

export interface ComparisonSummary {
  winner: ComparisonWinner
  netAdvantage: number
  loanInvestFinalValue: number
  cashSavedEmiFinalValue: number
  totalLoanCost: number
  totalInvestmentGain: number
  netGainMinusCost: number
  effectivePostTaxAnnualRate: number
  uninvestedPrincipal: number
  horizonMonths: number
  monthlyTimeline: ComparisonMonthlyRow[]
  yearlyTimeline: ComparisonYearlyRow[]
}

const BREAK_EVEN_EPSILON = 1

/**
 * Solves for the effective post-tax monthly rate of the multi-bucket portfolio
 * using bisection over its lump-sum and monthly SIP cash flows.
 */
function solveEffectiveMonthlyRate(
  lumpSum: number,
  monthlySip: number,
  tenureMonths: number,
  targetFutureValue: number,
): number {
  const totalInvested = lumpSum + monthlySip * tenureMonths
  if (totalInvested <= 0 || targetFutureValue <= totalInvested) return 0

  const fvAt = (r: number): number => {
    if (r === 0) return totalInvested
    const factor = Math.pow(1 + r, tenureMonths)
    return lumpSum * factor + monthlySip * ((factor - 1) / r)
  }

  let low = 0
  let high = 0.1 // up to 120% p.a.
  if (fvAt(high) <= targetFutureValue) return high

  for (let i = 0; i < 48; i++) {
    const mid = (low + high) / 2
    if (fvAt(mid) < targetFutureValue) {
      low = mid
    } else {
      high = mid
    }
  }

  return (low + high) / 2
}

export function calculateComparison(
  loanInputs: LoanInputs,
  loanSummary: LoanSummary,
  plan: InvestmentPlan,
  portfolio: PortfolioSummary,
): ComparisonSummary {
  const loanTenure = Math.max(1, Math.round(loanInputs.tenureMonths))
  const planTenure = Math.max(1, Math.round(plan.tenureMonths))
  const horizonMonths = Math.max(loanTenure, planTenure)

  const effectiveMonthlyRate = solveEffectiveMonthlyRate(
    portfolio.lumpSumAllocated,
    portfolio.monthlySipTotal,
    planTenure,
    portfolio.totalFutureValue,
  )
  const effectivePostTaxAnnualRate = effectiveMonthlyRate * 12 * 100

  let optionACorpus =
    loanSummary.processingFee +
    Math.max(0, portfolio.lumpSumAllocated - loanSummary.loanAmount)

  let cumulativeLoanCost = loanSummary.processingFee

  const monthlyTimeline: ComparisonMonthlyRow[] = []
  const yearlyTimeline: ComparisonYearlyRow[] = []

  const lastInvRow =
    portfolio.monthlyBreakdown[portfolio.monthlyBreakdown.length - 1]
  const lastLoanRow =
    loanSummary.monthlyBreakdown[loanSummary.monthlyBreakdown.length - 1]

  let extendedLoanInvestValue = lastInvRow ? lastInvRow.value : 0
  const totalInvestedInPlan = lastInvRow ? lastInvRow.invested : 0

  for (let month = 1; month <= horizonMonths; month++) {
    if (effectiveMonthlyRate > 0) {
      optionACorpus *= 1 + effectiveMonthlyRate
    }

    const loanRow = loanSummary.monthlyBreakdown[month - 1]
    const savedEmi = loanRow ? loanRow.emiPaid : 0
    const matchingSip = month <= planTenure ? portfolio.monthlySipTotal : 0
    optionACorpus += savedEmi + matchingSip

    if (loanRow) {
      cumulativeLoanCost += loanRow.interestPaid
    }

    const invRow = portfolio.monthlyBreakdown[month - 1]
    let loanInvestValue: number
    let investmentGain: number
    if (invRow) {
      loanInvestValue = invRow.value
      investmentGain = invRow.gain
    } else {
      if (effectiveMonthlyRate > 0) {
        extendedLoanInvestValue *= 1 + effectiveMonthlyRate
      }
      loanInvestValue = extendedLoanInvestValue
      investmentGain = extendedLoanInvestValue - totalInvestedInPlan
    }
    const cumulativeLoanOutflow = loanRow
      ? loanRow.cumulativeOutflow
      : (lastLoanRow?.cumulativeOutflow ?? 0)
    const gainMinusLoanCost = investmentGain - cumulativeLoanCost
    const netAdvantage = loanInvestValue - optionACorpus

    monthlyTimeline.push({
      month,
      loanInvestValue,
      cashSavedEmiValue: optionACorpus,
      cumulativeLoanOutflow,
      cumulativeLoanCost,
      investmentGain,
      gainMinusLoanCost,
      netAdvantage,
    })

    if (month % 12 === 0 || month === horizonMonths) {
      yearlyTimeline.push({
        year: Math.ceil(month / 12),
        loanInvestValue,
        cashSavedEmiValue: optionACorpus,
        cumulativeLoanOutflow,
        cumulativeLoanCost,
        investmentGain,
        gainMinusLoanCost,
        netAdvantage,
      })
    }
  }

  const last = monthlyTimeline[monthlyTimeline.length - 1]
  const netAdvantage = last.netAdvantage
  let winner: ComparisonWinner = 'break_even'
  if (netAdvantage > BREAK_EVEN_EPSILON) {
    winner = 'loan_invest'
  } else if (netAdvantage < -BREAK_EVEN_EPSILON) {
    winner = 'cash'
  }

  const uninvestedPrincipal = Math.max(
    0,
    loanSummary.loanAmount - portfolio.lumpSumAllocated,
  )

  return {
    winner,
    netAdvantage,
    loanInvestFinalValue: last.loanInvestValue,
    cashSavedEmiFinalValue: last.cashSavedEmiValue,
    totalLoanCost: last.cumulativeLoanCost,
    totalInvestmentGain: last.investmentGain,
    netGainMinusCost: last.gainMinusLoanCost,
    effectivePostTaxAnnualRate,
    uninvestedPrincipal,
    horizonMonths,
    monthlyTimeline,
    yearlyTimeline,
  }
}
