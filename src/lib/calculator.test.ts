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
  it('identifies loan_invest winner when post-tax lump sum exceeds saved-EMI SIP + fee', () => {
    const result = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.winner).toBe('loan_invest')
    expect(result.netProfit).toBeCloseTo(
      result.investment.postTaxFutureValue - result.sipAlternativeValue,
      2,
    )
    expect(result.loan.effectiveIrrRate).not.toBeNull()
    expect(result.loan.effectiveIrrRate!).toBeGreaterThan(9)
    expect(result.breakEvenReturnRate).not.toBeNull()
    expect(result.breakEvenReturnRate!).toBeGreaterThan(9)
    expect(result.sipAlternativeValue).toBeGreaterThan(0)
    expect(result.timeline).toHaveLength(5)
  })

  it('never reports a profit when investment return equals loan interest rate', () => {
    const zeroFee = compareOptions(
      { amount: 100_000, tenureMonths: 60, interestRate: 9, processingFee: 0 },
      { amount: 100_000, tenureMonths: 60, returnRate: 9 },
    )
    expect(zeroFee.winner).toBe('break_even')
    expect(zeroFee.netProfit).toBeCloseTo(0, 2)

    const withFee = compareOptions(
      {
        amount: 100_000,
        tenureMonths: 60,
        interestRate: 9,
        processingFee: 5_000,
        feeGstEnabled: true,
      },
      { amount: 100_000, tenureMonths: 60, returnRate: 9 },
    )

    // 9% == 9%: Path A compounds avoided fee (5900) at 9% for 60m
    const expectedFeeFv = 5_900 * Math.pow(1 + 0.09 / 12, 60)
    expect(withFee.winner).toBe('cash')
    expect(withFee.netProfit).toBeCloseTo(-expectedFeeFv, 1)
  })

  it('models FD annual tax drag vs debt redemption tax and equity STCG/LTCG', () => {
    const fdAnnual = calculateInvestment({
      amount: 1_000_000,
      tenureMonths: 60,
      returnRate: 10,
      taxMode: 'fd_annual',
      taxRate: 30,
    })
    const debtRedemption = calculateInvestment({
      amount: 1_000_000,
      tenureMonths: 60,
      returnRate: 10,
      taxMode: 'debt_redemption',
      taxRate: 30,
    })
    // Annual tax drag reduces compounding compared to redemption tax
    expect(fdAnnual.postTaxFutureValue).toBeLessThan(
      debtRedemption.postTaxFutureValue,
    )

    const equityShort = calculateInvestment({
      amount: 1_000_000,
      tenureMonths: 12,
      returnRate: 12,
      taxMode: 'equity_auto',
      ltcgExemption: 125_000,
    })
    // <= 12m uses 20% STCG with no LTCG exemption
    expect(equityShort.taxAmount).toBeCloseTo(equityShort.totalGain * 0.2, 2)
  })

  it('flags liquidity breach in Path A when cash purchase violates safety buffer', () => {
    const result = compareOptions(
      {
        amount: 1_000_000,
        tenureMonths: 60,
        interestRate: 9,
        processingFee: 5_000,
        initialCapital: 1_100_000,
        liquidityBuffer: 300_000,
      },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.liquidity.enabled).toBe(true)
    expect(result.liquidity.cashRemainingAfterPurchase).toBe(100_000)
    expect(result.liquidity.breached).toBe(true)
    expect(result.liquidity.shortfall).toBe(200_000)
  })

  it('applies tax drag and increases break-even return rate', () => {
    const preTax = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      { amount: 1_000_000, tenureMonths: 60, returnRate: 12, taxMode: 'none' },
    )
    const debtTax = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      {
        amount: 1_000_000,
        tenureMonths: 60,
        returnRate: 12,
        taxMode: 'debt_slab',
        taxRate: 30,
      },
    )

    expect(debtTax.investment.taxAmount).toBeGreaterThan(0)
    expect(debtTax.investment.postTaxFutureValue).toBeLessThan(preTax.investment.futureValue)
    expect(debtTax.breakEvenReturnRate!).toBeGreaterThan(preTax.breakEvenReturnRate!)
  })

  it('supports down payment %, 18% fee GST, and early foreclosure', () => {
    const result = compareOptions(
      {
        amount: 1_000_000,
        downPaymentPercent: 20,
        tenureMonths: 60,
        interestRate: 9,
        processingFee: 5_000,
        feeGstEnabled: true,
        foreclosureMonth: 24,
        foreclosurePenaltyPercent: 2,
      },
      { amount: 800_000, tenureMonths: 60, returnRate: 12 },
    )

    expect(result.loan.downPayment).toBe(200_000)
    expect(result.loan.loanPrincipal).toBe(800_000)
    expect(result.loan.effectiveFee).toBeCloseTo(5_900, 2)
    expect(result.loan.foreclosurePenalty).toBeGreaterThan(0)
    expect(result.loan.monthlyBreakdown[23].remainingBalance).toBe(0)
    expect(result.loan.monthlyBreakdown[24].emiPaid).toBe(0)
  })

  it('identifies cash winner when loan rate exceeds investment return', () => {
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
    expect(atBreakEven.netProfit).toBeCloseTo(0, 1)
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

  it('calculates pure monthly SIP future value and post-tax gain', () => {
    // 10,000/mo for 12 months at 12% p.a. (1% monthly), end-of-month:
    // FV = 10000 * ((1.01^12 - 1) / 0.01) = 126,825.03
    const res = calculateInvestment({
      mode: 'sip',
      amount: 999_999, // ignored in sip mode
      sipAmount: 10_000,
      tenureMonths: 12,
      returnRate: 12,
      taxMode: 'equity_stcg',
      taxRate: 20,
    })

    expect(res.totalInvested).toBe(120_000)
    expect(res.futureValue).toBeCloseTo(126_825.03, 2)
    expect(res.totalGain).toBeCloseTo(6_825.03, 2)
    expect(res.taxAmount).toBeCloseTo(6_825.03 * 0.2, 2)
    expect(res.postTaxFutureValue).toBeCloseTo(120_000 + 6_825.03 * 0.8, 2)
  })

  it('calculates hybrid (lump sum + monthly SIP) with annual tax drag', () => {
    const res = calculateInvestment({
      mode: 'hybrid',
      amount: 100_000,
      sipAmount: 5_000,
      tenureMonths: 24,
      returnRate: 10,
      taxMode: 'fd_annual',
      taxRate: 30,
    })

    expect(res.totalInvested).toBe(100_000 + 5_000 * 24)
    expect(res.futureValue).toBeGreaterThan(res.totalInvested)
    expect(res.postTaxFutureValue).toBeLessThan(res.futureValue)
    expect(res.postTaxFutureValue).toBeGreaterThan(res.totalInvested)
  })

  it('maintains cash-flow parity and computes break-even in hybrid mode', () => {
    const result = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 5_000 },
      {
        mode: 'hybrid',
        amount: 1_000_000,
        sipAmount: 10_000,
        tenureMonths: 60,
        returnRate: 12,
        taxMode: 'equity_auto',
        taxRate: 12.5,
        ltcgExemption: 125_000,
      },
    )

    expect(result.investment.totalInvested).toBe(1_600_000)
    expect(result.breakEvenReturnRate).not.toBeNull()
    expect(result.sipAlternativeValue).toBeGreaterThan(1_600_000)
  })

  it('retains avoided upfront fee in Path A when using pure SIP mode', () => {
    const withFee = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 10_000 },
      { mode: 'sip', amount: 0, sipAmount: 10_000, tenureMonths: 60, returnRate: 12 },
    )
    const withoutFee = compareOptions(
      { amount: 1_000_000, tenureMonths: 60, interestRate: 9, processingFee: 0 },
      { mode: 'sip', amount: 0, sipAmount: 10_000, tenureMonths: 60, returnRate: 12 },
    )

    const expectedFeeFv = 10_000 * Math.pow(1 + 0.12 / 12, 60)
    expect(withFee.sipAlternativeValue - withoutFee.sipAlternativeValue).toBeCloseTo(
      expectedFeeFv,
      2,
    )
  })
})
