import { describe, expect, it } from 'vitest'
import { calculatePortfolioSummary } from './investmentCalculator'

describe('calculatePortfolioSummary', () => {
  it('combines FD, Bond, SIP, and Lump Sum MF buckets with 0% tax', () => {
    const res = calculatePortfolioSummary({
      tenureMonths: 12,
      buckets: [
        { type: 'fd', enabled: true, amount: 100_000, returnRate: 0, taxRate: 0 },
        { type: 'bond', enabled: true, amount: 100_000, returnRate: 12, taxRate: 0 },
        { type: 'sip', enabled: true, amount: 10_000, returnRate: 12, taxRate: 0 },
        {
          type: 'lumpsum_mf',
          enabled: false,
          amount: 500_000,
          returnRate: 12,
          taxRate: 12.5,
        },
      ],
    })

    expect(res.totalInvested).toBe(320_000)
    expect(res.lumpSumAllocated).toBe(200_000)
    expect(res.monthlySipTotal).toBe(10_000)
    expect(res.totalTax).toBe(0)
    expect(res.totalFutureValue).toBeCloseTo(100_000 + 112_682.5 + 126_825.03, 1)
    expect(res.yearlyBreakdown).toHaveLength(1)
    expect(res.monthlyBreakdown).toHaveLength(12)
  })

  it('applies annual tax drag on FD/Bond and redemption tax on SIP/Lump Sum MF', () => {
    const res = calculatePortfolioSummary({
      tenureMonths: 60,
      buckets: [
        { type: 'fd', enabled: true, amount: 1_000_000, returnRate: 10, taxRate: 30 },
        { type: 'bond', enabled: false, amount: 0, returnRate: 8.5, taxRate: 30 },
        { type: 'sip', enabled: false, amount: 0, returnRate: 12, taxRate: 12.5 },
        {
          type: 'lumpsum_mf',
          enabled: true,
          amount: 1_000_000,
          returnRate: 10,
          taxRate: 30,
        },
      ],
    })

    const fd = res.buckets.find((b) => b.type === 'fd')!
    const mf = res.buckets.find((b) => b.type === 'lumpsum_mf')!

    // Annual tax drag reduces compounding more than redemption tax at the same 30% rate
    expect(fd.futureValue).toBeLessThan(mf.futureValue)
    expect(fd.tax).toBeGreaterThan(mf.tax)
    expect(res.totalTax).toBeCloseTo(fd.tax + mf.tax, 2)
    expect(res.totalFutureValue).toBeCloseTo(
      res.preTaxFutureValue - res.totalTax,
      2,
    )
  })
})
