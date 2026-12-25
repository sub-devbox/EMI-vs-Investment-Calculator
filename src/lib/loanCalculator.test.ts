import { describe, expect, it } from 'vitest'
import { calculateLoanSummary } from './loanCalculator'

describe('calculateLoanSummary', () => {
  it('computes EMI, total interest, and yearly/monthly breakdowns', () => {
    const res = calculateLoanSummary({
      purchasePrice: 1_000_000,
      downPayment: 0,
      tenureMonths: 60,
      interestRate: 9,
      interestType: 'reducing',
      processingFee: 5_000,
    })

    expect(res.loanAmount).toBe(1_000_000)
    expect(res.emi).toBeCloseTo(20_758.36, 2)
    expect(res.totalInterest).toBeCloseTo(245_501.31, 2)
    expect(res.totalCost).toBeCloseTo(250_501.31, 2)
    expect(res.totalPayment).toBeCloseTo(1_250_501.31, 2)
    expect(res.yearlyBreakdown).toHaveLength(5)
    expect(res.monthlyBreakdown).toHaveLength(60)
    expect(res.yearlyBreakdown[4].remainingBalance).toBeCloseTo(0, 4)
  })

  it('subtracts down payment from loan amount and handles 0% interest', () => {
    const res = calculateLoanSummary({
      purchasePrice: 1_000_000,
      downPayment: 200_000,
      tenureMonths: 16,
      interestRate: 0,
      interestType: 'reducing',
      processingFee: 0,
    })

    expect(res.loanAmount).toBe(800_000)
    expect(res.emi).toBe(50_000)
    expect(res.totalInterest).toBe(0)
    expect(res.yearlyBreakdown).toHaveLength(2)
    expect(res.yearlyBreakdown[1].remainingBalance).toBe(0)
  })

  it('computes flat interest rate EMI and total interest on original principal', () => {
    const res = calculateLoanSummary({
      purchasePrice: 100_000,
      downPayment: 0,
      tenureMonths: 12,
      interestRate: 10,
      interestType: 'flat',
      processingFee: 1_000,
    })

    expect(res.loanAmount).toBe(100_000)
    expect(res.totalInterest).toBeCloseTo(10_000, 2)
    expect(res.emi).toBeCloseTo(110_000 / 12, 2)
    expect(res.totalCost).toBeCloseTo(11_000, 2)
    expect(res.totalPayment).toBeCloseTo(111_000, 2)
    expect(res.monthlyBreakdown).toHaveLength(12)
    expect(res.yearlyBreakdown[0].remainingBalance).toBeCloseTo(0, 4)
  })
})
