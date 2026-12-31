import type { DailyLoanInputs } from '@/lib/dailyLoanStorage'

export interface DailyScheduleRow {
  day: number
  collection: number
  principalPaid: number
  interestPaid: number
  cumulativeCollected: number
  remainingBalance: number
}

export interface WeeklyScheduleRow {
  week: number
  dayRange: string
  daysCount: number
  totalCollected: number
  principalPaid: number
  interestPaid: number
  cumulativeCollected: number
  remainingBalance: number
}

export interface DailyLoanSummary {
  loanAmount: number
  upfrontDeduction: number
  netDisbursed: number
  dailyCollection: number
  collectionDays: number
  totalRepayment: number
  totalCost: number
  flatPeriodRatePercent: number
  flatAnnualizedRatePercent: number
  dailyIrr: number
  effectiveAprPercent: number
  effectiveApyPercent: number
  isUnderpaid: boolean
  dailyBreakdown: DailyScheduleRow[]
  weeklyBreakdown: WeeklyScheduleRow[]
}

/**
 * Solves for the daily reducing interest rate r_d such that:
 *   netDisbursed = sum_{t=1..days} dailyCollection / (1 + r_d)^t
 */
function solveDailyReducingRate(
  netDisbursed: number,
  dailyCollection: number,
  days: number,
): number {
  const totalRepayment = dailyCollection * days
  if (netDisbursed <= 0 || dailyCollection <= 0 || totalRepayment <= netDisbursed) {
    return 0
  }

  const pvAt = (r: number): number => {
    if (r === 0) return totalRepayment
    return dailyCollection * ((1 - Math.pow(1 + r, -days)) / r)
  }

  let low = 0
  let high = 0.5 // up to 50% per day
  while (pvAt(high) > netDisbursed && high < 10) {
    high *= 2
  }

  for (let i = 0; i < 64; i++) {
    const mid = (low + high) / 2
    if (pvAt(mid) > netDisbursed) {
      low = mid
    } else {
      high = mid
    }
  }

  return (low + high) / 2
}

export function calculateDailyLoanSummary(
  inputs: DailyLoanInputs,
): DailyLoanSummary {
  const loanAmount = Math.max(0, inputs.loanAmount)
  const upfrontDeduction = Math.min(loanAmount, Math.max(0, inputs.upfrontDeduction))
  const netDisbursed = Math.max(0, loanAmount - upfrontDeduction)
  const dailyCollection = Math.max(0, inputs.dailyCollection)
  const collectionDays = Math.max(1, Math.round(inputs.collectionDays))

  const totalRepayment = dailyCollection * collectionDays
  const totalCost = totalRepayment - netDisbursed
  const isUnderpaid = netDisbursed > 0 && totalRepayment < netDisbursed

  const flatPeriodRatePercent =
    netDisbursed > 0 ? (totalCost / netDisbursed) * 100 : 0
  const flatAnnualizedRatePercent =
    collectionDays > 0 ? flatPeriodRatePercent * (365 / collectionDays) : 0

  const dailyIrr = solveDailyReducingRate(
    netDisbursed,
    dailyCollection,
    collectionDays,
  )
  const effectiveAprPercent = dailyIrr * 365 * 100
  const effectiveApyPercent = (Math.pow(1 + dailyIrr, 365) - 1) * 100

  const dailyBreakdown: DailyScheduleRow[] = []
  const weeklyBreakdown: WeeklyScheduleRow[] = []

  let balance = netDisbursed
  let cumulativeCollected = 0
  let weekCollected = 0
  let weekPrincipal = 0
  let weekInterest = 0
  let weekStartDay = 1

  for (let day = 1; day <= collectionDays; day++) {
    let interestPaid = 0
    let principalPaid = 0

    if (isUnderpaid || netDisbursed === 0) {
      principalPaid = Math.min(balance, dailyCollection)
      balance = Math.max(0, balance - principalPaid)
    } else if (dailyIrr === 0) {
      principalPaid =
        day === collectionDays ? balance : Math.min(balance, dailyCollection)
      balance = Math.max(0, balance - principalPaid)
    } else {
      interestPaid = balance * dailyIrr
      principalPaid =
        day === collectionDays ? balance : Math.min(balance, dailyCollection - interestPaid)
      balance = Math.max(0, balance - principalPaid)
    }

    cumulativeCollected += dailyCollection
    weekCollected += dailyCollection
    weekPrincipal += principalPaid
    weekInterest += interestPaid

    dailyBreakdown.push({
      day,
      collection: dailyCollection,
      principalPaid,
      interestPaid,
      cumulativeCollected,
      remainingBalance: balance,
    })

    if (day % 7 === 0 || day === collectionDays) {
      const week = Math.ceil(day / 7)
      weeklyBreakdown.push({
        week,
        dayRange:
          weekStartDay === day ? `D${day}` : `D${weekStartDay}–D${day}`,
        daysCount: day - weekStartDay + 1,
        totalCollected: weekCollected,
        principalPaid: weekPrincipal,
        interestPaid: weekInterest,
        cumulativeCollected,
        remainingBalance: balance,
      })
      weekCollected = 0
      weekPrincipal = 0
      weekInterest = 0
      weekStartDay = day + 1
    }
  }

  return {
    loanAmount,
    upfrontDeduction,
    netDisbursed,
    dailyCollection,
    collectionDays,
    totalRepayment,
    totalCost,
    flatPeriodRatePercent,
    flatAnnualizedRatePercent,
    dailyIrr,
    effectiveAprPercent,
    effectiveApyPercent,
    isUnderpaid,
    dailyBreakdown,
    weeklyBreakdown,
  }
}
