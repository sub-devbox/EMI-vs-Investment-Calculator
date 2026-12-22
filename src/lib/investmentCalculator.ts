import {
  BUCKET_META,
  type InvestmentBucket,
  type InvestmentBucketType,
  type InvestmentPlan,
} from '@/lib/investmentStorage'

export interface InvestmentMonthlyRow {
  month: number
  invested: number
  preTaxValue: number
  value: number
  tax: number
  gain: number
}

export interface InvestmentYearlyRow {
  year: number
  invested: number
  preTaxValue: number
  value: number
  tax: number
  gain: number
  byType: Record<InvestmentBucketType, number>
}

export interface BucketSummary {
  type: InvestmentBucketType
  enabled: boolean
  invested: number
  preTaxValue: number
  tax: number
  futureValue: number
  gain: number
}

export interface PortfolioSummary {
  totalInvested: number
  preTaxFutureValue: number
  totalTax: number
  totalFutureValue: number
  totalGain: number
  lumpSumAllocated: number
  monthlySipTotal: number
  buckets: BucketSummary[]
  monthlyBreakdown: InvestmentMonthlyRow[]
  yearlyBreakdown: InvestmentYearlyRow[]
}

function simulateBucket(
  bucket: InvestmentBucket,
  tenureMonths: number,
): {
  invested: number[]
  preTaxValues: number[]
  postTaxValues: number[]
  taxes: number[]
} {
  const invested: number[] = []
  const preTaxValues: number[] = []
  const postTaxValues: number[] = []
  const taxes: number[] = []

  if (!bucket.enabled || bucket.amount <= 0) {
    for (let m = 1; m <= tenureMonths; m++) {
      invested.push(0)
      preTaxValues.push(0)
      postTaxValues.push(0)
      taxes.push(0)
    }
    return { invested, preTaxValues, postTaxValues, taxes }
  }

  const meta = BUCKET_META[bucket.type]
  const isMonthly = meta.isMonthly
  const isAnnualTax = meta.isAnnualTax
  const returnRate = Math.max(0, bucket.returnRate)
  const taxRate = Math.min(50, Math.max(0, bucket.taxRate))

  const monthlyRate = returnRate / (12 * 100)
  const postTaxMonthlyRate =
    (returnRate * (1 - taxRate / 100)) / (12 * 100)

  let totalContrib = isMonthly ? 0 : bucket.amount
  let preTaxCorpus = isMonthly ? 0 : bucket.amount
  let annualPostTaxCorpus = isMonthly ? 0 : bucket.amount

  for (let m = 1; m <= tenureMonths; m++) {
    if (monthlyRate > 0) {
      preTaxCorpus *= 1 + monthlyRate
    }
    if (isAnnualTax && postTaxMonthlyRate > 0) {
      annualPostTaxCorpus *= 1 + postTaxMonthlyRate
    }

    if (isMonthly) {
      totalContrib += bucket.amount
      preTaxCorpus += bucket.amount
      annualPostTaxCorpus += bucket.amount
    }

    let postTaxCorpus: number
    let taxAmount: number
    if (isAnnualTax) {
      postTaxCorpus = annualPostTaxCorpus
      taxAmount = Math.max(0, preTaxCorpus - postTaxCorpus)
    } else {
      const preTaxGain = Math.max(0, preTaxCorpus - totalContrib)
      taxAmount = preTaxGain * (taxRate / 100)
      postTaxCorpus = preTaxCorpus - taxAmount
    }

    invested.push(totalContrib)
    preTaxValues.push(preTaxCorpus)
    postTaxValues.push(postTaxCorpus)
    taxes.push(taxAmount)
  }

  return { invested, preTaxValues, postTaxValues, taxes }
}

export function calculatePortfolioSummary(
  plan: InvestmentPlan,
): PortfolioSummary {
  const tenureMonths = Math.max(1, Math.round(plan.tenureMonths))

  const simulations = plan.buckets.map((bucket) => ({
    bucket,
    sim: simulateBucket(bucket, tenureMonths),
  }))

  const monthlyBreakdown: InvestmentMonthlyRow[] = []
  const yearlyBreakdown: InvestmentYearlyRow[] = []

  for (let m = 1; m <= tenureMonths; m++) {
    const idx = m - 1
    let invested = 0
    let preTaxValue = 0
    let value = 0
    let tax = 0
    const byType: Record<InvestmentBucketType, number> = {
      fd: 0,
      bond: 0,
      sip: 0,
      lumpsum_mf: 0,
    }

    for (const { bucket, sim } of simulations) {
      invested += sim.invested[idx]
      preTaxValue += sim.preTaxValues[idx]
      value += sim.postTaxValues[idx]
      tax += sim.taxes[idx]
      byType[bucket.type] = sim.postTaxValues[idx]
    }

    const gain = value - invested
    monthlyBreakdown.push({
      month: m,
      invested,
      preTaxValue,
      value,
      tax,
      gain,
    })

    if (m % 12 === 0 || m === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(m / 12),
        invested,
        preTaxValue,
        value,
        tax,
        gain,
        byType,
      })
    }
  }

  const last = monthlyBreakdown[monthlyBreakdown.length - 1]
  const buckets: BucketSummary[] = simulations.map(({ bucket, sim }) => {
    const invested = sim.invested[tenureMonths - 1]
    const preTaxValue = sim.preTaxValues[tenureMonths - 1]
    const futureValue = sim.postTaxValues[tenureMonths - 1]
    const tax = sim.taxes[tenureMonths - 1]
    return {
      type: bucket.type,
      enabled: bucket.enabled,
      invested,
      preTaxValue,
      tax,
      futureValue,
      gain: futureValue - invested,
    }
  })

  const lumpSumAllocated = plan.buckets
    .filter((b) => b.enabled && !BUCKET_META[b.type].isMonthly)
    .reduce((sum, b) => sum + b.amount, 0)

  const monthlySipTotal = plan.buckets
    .filter((b) => b.enabled && BUCKET_META[b.type].isMonthly)
    .reduce((sum, b) => sum + b.amount, 0)

  return {
    totalInvested: last.invested,
    preTaxFutureValue: last.preTaxValue,
    totalTax: last.tax,
    totalFutureValue: last.value,
    totalGain: last.gain,
    lumpSumAllocated,
    monthlySipTotal,
    buckets,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}
