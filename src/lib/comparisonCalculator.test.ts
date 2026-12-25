import { describe, expect, it } from 'vitest'
import { calculateComparison } from './comparisonCalculator'
import { calculatePortfolioSummary } from './investmentCalculator'
import type { InvestmentPlan } from './investmentStorage'
import { calculateLoanSummary } from './loanCalculator'
import type { LoanInputs } from './loanStorage'

describe('calculateComparison', () => {
  it('identifies loan_invest winner when post-tax portfolio return exceeds loan rate', () => {
    const loanInputs: LoanInputs = {
      purchasePrice: 1_000_000,
      downPayment: 0,
      tenureMonths: 60,
      interestRate: 9,
      interestType: 'reducing',
      processingFee: 5_000,
    }
    const plan: InvestmentPlan = {
      tenureMonths: 60,
      buckets: [
        { type: 'fd', enabled: false, amount: 0, returnRate: 7, taxRate: 30 },
        { type: 'bond', enabled: false, amount: 0, returnRate: 8.5, taxRate: 30 },
        { type: 'sip', enabled: false, amount: 0, returnRate: 12, taxRate: 12.5 },
        {
          type: 'lumpsum_mf',
          enabled: true,
          amount: 1_000_000,
          returnRate: 12,
          taxRate: 0,
        },
      ],
    }

    const loanSummary = calculateLoanSummary(loanInputs)
    const portfolio = calculatePortfolioSummary(plan)
    const comp = calculateComparison(loanInputs, loanSummary, plan, portfolio)

    expect(comp.winner).toBe('loan_invest')
    expect(comp.netAdvantage).toBeGreaterThan(0)
    expect(comp.totalLoanCost).toBeCloseTo(loanSummary.totalCost, 2)
    expect(comp.totalInvestmentGain).toBeCloseTo(portfolio.totalGain, 2)
    expect(comp.netGainMinusCost).toBeCloseTo(
      portfolio.totalGain - loanSummary.totalCost,
      2,
    )
    expect(comp.uninvestedPrincipal).toBe(0)
    expect(comp.effectivePostTaxAnnualRate).toBeCloseTo(12, 1)
    expect(comp.yearlyTimeline).toHaveLength(5)
    expect(comp.monthlyTimeline).toHaveLength(60)
  })

  it('identifies cash winner when loan rate exceeds portfolio return and flags uninvested principal', () => {
    const loanInputs: LoanInputs = {
      purchasePrice: 1_000_000,
      downPayment: 0,
      tenureMonths: 60,
      interestRate: 12,
      interestType: 'reducing',
      processingFee: 10_000,
    }
    const plan: InvestmentPlan = {
      tenureMonths: 60,
      buckets: [
        { type: 'fd', enabled: true, amount: 400_000, returnRate: 7, taxRate: 30 },
        { type: 'bond', enabled: false, amount: 0, returnRate: 8.5, taxRate: 30 },
        { type: 'sip', enabled: false, amount: 0, returnRate: 12, taxRate: 12.5 },
        {
          type: 'lumpsum_mf',
          enabled: false,
          amount: 0,
          returnRate: 12,
          taxRate: 12.5,
        },
      ],
    }

    const loanSummary = calculateLoanSummary(loanInputs)
    const portfolio = calculatePortfolioSummary(plan)
    const comp = calculateComparison(loanInputs, loanSummary, plan, portfolio)

    expect(comp.winner).toBe('cash')
    expect(comp.netAdvantage).toBeLessThan(0)
    expect(comp.uninvestedPrincipal).toBe(600_000)
  })

  it('handles mismatched tenures across loan and investment horizon', () => {
    const loanInputs: LoanInputs = {
      purchasePrice: 600_000,
      downPayment: 0,
      tenureMonths: 36,
      interestRate: 9,
      interestType: 'reducing',
      processingFee: 0,
    }
    const plan: InvestmentPlan = {
      tenureMonths: 60,
      buckets: [
        { type: 'fd', enabled: false, amount: 0, returnRate: 7, taxRate: 30 },
        { type: 'bond', enabled: false, amount: 0, returnRate: 8.5, taxRate: 30 },
        { type: 'sip', enabled: false, amount: 0, returnRate: 12, taxRate: 12.5 },
        {
          type: 'lumpsum_mf',
          enabled: true,
          amount: 600_000,
          returnRate: 12,
          taxRate: 0,
        },
      ],
    }

    const comp = calculateComparison(
      loanInputs,
      calculateLoanSummary(loanInputs),
      plan,
      calculatePortfolioSummary(plan),
    )

    expect(comp.horizonMonths).toBe(60)
    expect(comp.yearlyTimeline).toHaveLength(5)
    expect(comp.yearlyTimeline[4].cumulativeLoanOutflow).toBeCloseTo(
      comp.yearlyTimeline[2].cumulativeLoanOutflow,
      2,
    )
  })

  it('continues compounding loanInvestValue when plan tenure is shorter than loan tenure', () => {
    const loanInputs: LoanInputs = {
      purchasePrice: 600_000,
      downPayment: 0,
      tenureMonths: 60,
      interestRate: 9,
      interestType: 'reducing',
      processingFee: 0,
    }
    const plan: InvestmentPlan = {
      tenureMonths: 36,
      buckets: [
        { type: 'fd', enabled: false, amount: 0, returnRate: 7, taxRate: 30 },
        { type: 'bond', enabled: false, amount: 0, returnRate: 8.5, taxRate: 30 },
        { type: 'sip', enabled: false, amount: 0, returnRate: 12, taxRate: 12.5 },
        {
          type: 'lumpsum_mf',
          enabled: true,
          amount: 600_000,
          returnRate: 12,
          taxRate: 0,
        },
      ],
    }

    const comp = calculateComparison(
      loanInputs,
      calculateLoanSummary(loanInputs),
      plan,
      calculatePortfolioSummary(plan),
    )

    expect(comp.horizonMonths).toBe(60)
    expect(comp.yearlyTimeline[4].loanInvestValue).toBeGreaterThan(
      comp.yearlyTimeline[2].loanInvestValue,
    )
    expect(comp.winner).toBe('loan_invest')
  })
})
