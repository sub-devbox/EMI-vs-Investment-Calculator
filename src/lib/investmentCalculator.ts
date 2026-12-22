import {
  BUCKET_META,
  type InvestmentBucket,
  type InvestmentBucketType,
  type InvestmentPlan,
} from '@/lib/investmentStorage'

export interface InvestmentMonthlyRow {
  month: number
  invested: number
  value: number
  gain: number
}

export interface InvestmentYearlyRow {
  year: number
  invested: number
  value: number
  gain: number
  byType: Record<InvestmentBucketType, number>
}

export interface BucketSummary {
  type: InvestmentBucketType
  enabled: boolean
  invested: number
  futureValue: number
  gain: number
}

export interface PortfolioSummary {
  totalInvested: number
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
): { invested: number[]; values: number[] } {
  const invested: number[] = []
  const values: number[] = []

  if (!bucket.enabled || bucket.amount <= 0) {
    for (let m = 1; m <= tenureMonths; m++) {
      invested.push(0)
      values.push(0)
    }
    return { invested, values }
  }

  const isMonthly = BUCKET_META[bucket.type].isMonthly
  const monthlyRate = Math.max(0, bucket.returnRate) / (12 * 100)

  let totalContrib = isMonthly ? 0 : bucket.amount
  let corpus = isMonthly ? 0 : bucket.amount

  for (let m = 1; m <= tenureMonths; m++) {
    if (monthlyRate > 0) {
      corpus *= 1 + monthlyRate
    }
    if (isMonthly) {
      totalContrib += bucket.amount
      corpus += bucket.amount
    }
    invested.push(totalContrib)
    values.push(corpus)
  }

  return { invested, values }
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
    let value = 0
    const byType: Record<InvestmentBucketType, number> = {
      fd: 0,
      bond: 0,
      sip: 0,
      lumpsum_mf: 0,
    }

    for (const { bucket, sim } of simulations) {
      invested += sim.invested[idx]
      value += sim.values[idx]
      byType[bucket.type] = sim.values[idx]
    }

    const gain = value - invested
    monthlyBreakdown.push({ month: m, invested, value, gain })

    if (m % 12 === 0 || m === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(m / 12),
        invested,
        value,
        gain,
        byType,
      })
    }
  }

  const last = monthlyBreakdown[monthlyBreakdown.length - 1]
  const buckets: BucketSummary[] = simulations.map(({ bucket, sim }) => {
    const invested = sim.invested[tenureMonths - 1]
    const futureValue = sim.values[tenureMonths - 1]
    return {
      type: bucket.type,
      enabled: bucket.enabled,
      invested,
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
    totalFutureValue: last.value,
    totalGain: last.gain,
    lumpSumAllocated,
    monthlySipTotal,
    buckets,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}
