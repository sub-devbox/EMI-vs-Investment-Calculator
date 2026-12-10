import { describe, expect, it } from 'vitest'
import {
  calculateInvestment,
  calculateLoan,
  compareOptions,
} from './calculator'

describe('calculateLoan', () => {
  it('computes standard reducing-balance EMI and totals accurately', () => {
    const result = calculateLoan({
      amount: 1_000_000,
      tenureMonths: 60,
      interestRate: 9.0,
      processingFee: 5_000,
    })

    // Standard EMI for 10L @ 9% for 60 months = 20,758.355...
    expect(result.emi).toBeCloseTo(20_758.36, 2)
    expect(result.totalInterest).toBeCloseTo(245_501.31, 2)
    expect(result.totalCost).toBeCloseTo(250_501.31, 2)
    expect(result.totalPayment).toBeCloseTo(1_250_501.31, 2)
    expect(result.yearlyBreakdown).toHaveLength(5)
    expect(result.yearlyBreakdown[4].remainingBalance).toBeCloseTo(0, 4)
    expect(result.yearlyBreakdown[4].cumulativeOutflow).toBeCloseTo(
      result.totalPayment,
      2,
    )
  })

  it('handles 0% interest rate and 0 processing fee', () => {
    const result = calculateLoan({
      amount: 120_000,
      tenureMonths: 12,
      interestRate: 0,
      processingFee: 0,
    })

    expect(result.emi).toBe(10_000)
    expect(result.totalInterest).toBe(0)
    expect(result.totalCost).toBe(0)
    expect(result.totalPayment).toBe(120_000)
    expect(result.yearlyBreakdown).toHaveLength(1)
    expect(result.yearlyBreakdown[0].remainingBalance).toBe(0)
  })

  it('handles 0 loan amount', () => {
    const result = calculateLoan({
      amount: 0,
      tenureMonths: 24,
      interestRate: 9,
      processingFee: 1_000,
    })

    expect(result.emi).toBe(0)
    expect(result.totalInterest).toBe(0)
    expect(result.totalCost).toBe(1_000)
    expect(result.totalPayment).toBe(1_000)
  })

  it('throws on invalid negative or non-integer tenure inputs', () => {
    expect(() =>
      calculateLoan({
        amount: -100,
        tenureMonths: 12,
        interestRate: 9,
        processingFee: 0,
      }),
    ).toThrow()

    expect(() =>
      calculateLoan({
        amount: 100_000,
        tenureMonths: 0,
        interestRate: 9,
        processingFee: 0,
      }),
    ).toThrow()
  })
})

describe('calculateInvestment', () => {
  it('computes monthly compounded lump-sum future value accurately', () => {
    const result = calculateInvestment({
      amount: 1_000_000,
      tenureMonths: 60,
      returnRate: 12.0,
    })

    // 1_000_000 * (1.01)^60 = 1,816,696.698...
    expect(result.futureValue).toBeCloseTo(1_816_696.7, 2)
    expect(result.totalGain).toBeCloseTo(816_696.7, 2)
    expect(result.yearlyBreakdown).toHaveLength(5)
    expect(result.yearlyBreakdown[4].corpus).toBeCloseTo(result.futureValue, 2)
  })

  it('handles 0% return rate', () => {
    const result = calculateInvestment({
      amount: 500_000,
      tenureMonths: 36,
      returnRate: 0,
    })

    expect(result.futureValue).toBe(500_000)
    expect(result.totalGain).toBe(0)
  })

  it('handles partial final year tenures (e.g. 18 months)', () => {
    const result = calculateInvestment({
      amount: 100_000,
      tenureMonths: 18,
      returnRate: 12,
    })

    expect(result.yearlyBreakdown).toHaveLength(2)
    expect(result.yearlyBreakdown[1].corpus).toBeCloseTo(result.futureValue, 4)
  })
})

describe('compareOptions', () => {
  it('identifies loan_invest winner when investment gain exceeds loan cost', () => {
    const result = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.winner).toBe('loan_invest')
    expect(result.netProfit).toBeCloseTo(816_696.7 - 250_501.31, 1)
    expect(result.breakEvenReturnRate).not.toBeNull()
    expect(result.breakEvenReturnRate!).toBeGreaterThan(0)
    expect(result.breakEvenReturnRate!).toBeLessThan(9)
    expect(result.sipAlternativeValue).toBeGreaterThan(0)
    expect(result.timeline).toHaveLength(5)
  })

  it('identifies cash winner when loan cost exceeds investment gain', () => {
    const result = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 14, processingFee: 10_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 5 },
    )

    expect(result.winner).toBe('cash')
    expect(result.netProfit).toBeLessThan(0)
  })

  it('identifies break_even when investment return equals break-even rate', () => {
    const initial = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12 },
    )

    const atBreakEven = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      {
        amount: 1_000_000,
        tenureMonths: 60,
        returnRate: initial.breakEvenReturnRate!,
      },
    )

    expect(atBreakEven.winner).toBe('break_even')
    expect(atBreakEven.netProfit).toBeCloseTo(0, 2)
  })

  it('handles mismatched tenures (36m loan vs 60m investment)', () => {
    const result = compareOptions(
      { amount: 600_000, tenureMonths: 36, interestRate: 9, processingFee: 0 },
      { amount: 600_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.timeline).toHaveLength(5)
    // Loan outflow stays capped at totalPayment after year 3
    expect(result.timeline[3].cumulativeLoanOutflow).toBeCloseTo(
      result.loan.totalPayment,
      2,
    )
    expect(result.timeline[4].cumulativeLoanOutflow).toBeCloseTo(
      result.loan.totalPayment,
      2,
    )
  })

  it('returns null breakEvenReturnRate when investment amount is 0', () => {
    const result = compareOptions(
      { amount: 500_000, tenureMonths: 36, interestRate: 9, processingFee: 0 },
      { amount: 0, tenureMonths: 36, returnRate: 12 },
    )

    expect(result.breakEvenReturnRate).toBeNull()
    expect(result.winner).toBe('cash')
  })

  it('produces complete month-by-month timeline matching yearly checkpoints', () => {
    const result = compareOptions(
      { amount: 1_000_000, tenureMonths: 36, interestRate: 9, processingFee: 5_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.loan.monthlyBreakdown).toHaveLength(36)
    expect(result.investment.monthlyBreakdown).toHaveLength(60)
    expect(result.monthlyTimeline).toHaveLength(60)

    const month12 = result.monthlyTimeline[11]
    const year1 = result.timeline[0]
    expect(month12.investmentCorpus).toBeCloseTo(year1.investmentCorpus, 6)
    expect(month12.cumulativeLoanOutflow).toBeCloseTo(year1.cumulativeLoanOutflow, 6)

    const month60 = result.monthlyTimeline[59]
    expect(month60.remainingLoanBalance).toBeCloseTo(0, 4)
    expect(month60.investmentCorpus).toBeCloseTo(result.investment.futureValue, 2)
  })
})
