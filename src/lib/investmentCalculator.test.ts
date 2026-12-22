import { describe, expect, it } from 'vitest'
import { calculatePortfolioSummary } from './investmentCalculator'

describe('calculatePortfolioSummary', () => {
  it('combines FD, Bond, SIP, and Lump Sum MF buckets accurately', () => {
    const res = calculatePortfolioSummary({
      tenureMonths: 12,
      buckets: [
        { type: 'fd', enabled: true, amount: 100_000, returnRate: 0 },
        { type: 'bond', enabled: true, amount: 100_000, returnRate: 12 },
        { type: 'sip', enabled: true, amount: 10_000, returnRate: 12 },
        { type: 'lumpsum_mf', enabled: false, amount: 500_000, returnRate: 12 },
      ],
    })

    // FD: 100,000 @ 0% = 100,000
    // Bond: 100,000 * 1.01^12 = 112,682.50
    // SIP: 10,000 * ((1.01^12 - 1) / 0.01) = 126,825.03
    // Lump Sum MF: disabled -> 0
    expect(res.totalInvested).toBe(320_000)
    expect(res.lumpSumAllocated).toBe(200_000)
    expect(res.monthlySipTotal).toBe(10_000)
    expect(res.totalFutureValue).toBeCloseTo(100_000 + 112_682.5 + 126_825.03, 1)
    expect(res.yearlyBreakdown).toHaveLength(1)
    expect(res.monthlyBreakdown).toHaveLength(12)
  })
})
