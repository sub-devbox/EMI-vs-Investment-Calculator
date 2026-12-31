import { describe, expect, it } from 'vitest'
import { calculateDailyLoanSummary } from './dailyLoanCalculator'

describe('calculateDailyLoanSummary', () => {
  it('computes daily collection summary, effective APR, and weekly/daily schedules', () => {
    const res = calculateDailyLoanSummary({
      loanAmount: 10_000,
      upfrontDeduction: 0,
      dailyCollection: 120,
      collectionDays: 100,
    })

    expect(res.netDisbursed).toBe(10_000)
    expect(res.totalRepayment).toBe(12_000)
    expect(res.totalCost).toBe(2_000)
    expect(res.flatPeriodRatePercent).toBeCloseTo(20, 2)
    expect(res.flatAnnualizedRatePercent).toBeCloseTo(73, 2)
    expect(res.effectiveAprPercent).toBeCloseTo(136.2, 1)
    expect(res.isUnderpaid).toBe(false)

    expect(res.dailyBreakdown).toHaveLength(100)
    expect(res.weeklyBreakdown).toHaveLength(15) // 14 full weeks (98d) + 2d
    expect(res.weeklyBreakdown[14].dayRange).toBe('D99–D100')
    expect(res.weeklyBreakdown[14].daysCount).toBe(2)
    expect(res.dailyBreakdown[99].remainingBalance).toBeCloseTo(0, 4)

    const totalPrincipal = res.dailyBreakdown.reduce(
      (sum, row) => sum + row.principalPaid,
      0,
    )
    const totalInterest = res.dailyBreakdown.reduce(
      (sum, row) => sum + row.interestPaid,
      0,
    )
    expect(totalPrincipal).toBeCloseTo(10_000, 1)
    expect(totalInterest).toBeCloseTo(2_000, 1)
  })

  it('accounts for upfront deduction when computing net disbursed and APR', () => {
    const res = calculateDailyLoanSummary({
      loanAmount: 10_000,
      upfrontDeduction: 1_000,
      dailyCollection: 100,
      collectionDays: 100,
    })

    expect(res.netDisbursed).toBe(9_000)
    expect(res.totalRepayment).toBe(10_000)
    expect(res.totalCost).toBe(1_000)
    expect(res.flatPeriodRatePercent).toBeCloseTo(11.11, 2)
    expect(res.effectiveAprPercent).toBeGreaterThan(70)
    expect(res.dailyBreakdown[99].remainingBalance).toBeCloseTo(0, 4)
  })

  it('handles zero-interest break-even and underpaid loans safely', () => {
    const breakEven = calculateDailyLoanSummary({
      loanAmount: 10_000,
      upfrontDeduction: 0,
      dailyCollection: 100,
      collectionDays: 100,
    })
    expect(breakEven.totalCost).toBe(0)
    expect(breakEven.effectiveAprPercent).toBe(0)
    expect(breakEven.isUnderpaid).toBe(false)
    expect(breakEven.dailyBreakdown[99].remainingBalance).toBe(0)

    const underpaid = calculateDailyLoanSummary({
      loanAmount: 10_000,
      upfrontDeduction: 0,
      dailyCollection: 80,
      collectionDays: 100,
    })
    expect(underpaid.isUnderpaid).toBe(true)
    expect(underpaid.totalCost).toBe(-2_000)
    expect(underpaid.effectiveAprPercent).toBe(0)
    expect(underpaid.dailyBreakdown[99].remainingBalance).toBe(2_000)
  })
})
