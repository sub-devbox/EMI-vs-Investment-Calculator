import { AlertTriangle, CalendarClock, Percent } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { DailyLoanSummary } from '@/lib/dailyLoanCalculator'
import { formatCurrency } from '@/lib/format'

interface DailyLoanHeroCardProps {
  summary: DailyLoanSummary
}

export function DailyLoanHeroCard({ summary }: DailyLoanHeroCardProps) {
  const {
    netDisbursed,
    upfrontDeduction,
    dailyCollection,
    collectionDays,
    totalRepayment,
    totalCost,
    flatPeriodRatePercent,
    effectiveAprPercent,
    isUnderpaid,
  } = summary

  return (
    <Card
      className={`py-3 shadow-xs sm:py-4 ${
        isUnderpaid
          ? 'border-amber-500/40 bg-amber-500/5'
          : 'border-primary/25 bg-primary/5'
      }`}
    >
      <CardHeader className="px-3 pb-2 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge
            variant="outline"
            className="border-primary/30 bg-primary/10 text-primary"
          >
            Daily Collection · 7 days/wk
          </Badge>
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
            <Percent className="size-3" />
            Effective APR: {effectiveAprPercent.toFixed(1)}% p.a.
          </span>
        </div>
        <CardTitle className="flex items-center gap-1.5 pt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
          <CalendarClock className="size-4 shrink-0 text-primary" />
          <span className="min-w-0">
            {formatCurrency(dailyCollection)}/day for {collectionDays} days
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-2.5 px-3 sm:px-4">
        <div className="grid grid-cols-2 gap-2.5 border-t pt-2.5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-muted-foreground">Net Disbursed</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              {formatCurrency(netDisbursed)}
            </p>
            {upfrontDeduction > 0 && (
              <p className="text-[10px] text-muted-foreground tabular-nums">
                Cut: {formatCurrency(upfrontDeduction)}
              </p>
            )}
          </div>

          <div>
            <p className="text-[11px] text-muted-foreground">Total Repayable</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              {formatCurrency(totalRepayment)}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-muted-foreground">
              Total Interest / Cost
            </p>
            <p
              className={`text-xs font-semibold tabular-nums sm:text-sm ${
                totalCost > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(totalCost)}
            </p>
            <p className="text-[10px] text-muted-foreground tabular-nums">
              {flatPeriodRatePercent.toFixed(1)}% flat ({collectionDays}d)
            </p>
          </div>

          <div>
            <p className="text-[11px] text-muted-foreground">
              Effective APR (Reducing)
            </p>
            <p className="text-xs font-semibold text-amber-600 tabular-nums sm:text-sm dark:text-amber-400">
              {effectiveAprPercent.toFixed(1)}% p.a.
            </p>
            <p className="text-[10px] text-muted-foreground tabular-nums">
              Daily reducing rate
            </p>
          </div>
        </div>

        {isUnderpaid && (
          <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>
              Total collection ({formatCurrency(totalRepayment)}) is less than
              net disbursed ({formatCurrency(netDisbursed)}). Remaining balance
              will not reach zero.
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
