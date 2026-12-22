import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { LoanSummary } from '@/lib/loanCalculator'

interface LoanHeroCardProps {
  summary: LoanSummary
  tenureMonths: number
  interestRate: number
}

export function LoanHeroCard({
  summary,
  tenureMonths,
  interestRate,
}: LoanHeroCardProps) {
  return (
    <Card className="border-primary/20 bg-primary/5 py-3 shadow-xs sm:py-4">
      <CardHeader className="px-3 pb-2 sm:px-4">
        <CardDescription className="text-[11px] font-medium tracking-wide uppercase">
          Monthly EMI
        </CardDescription>
        <CardTitle className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
          <span>{formatCurrency(summary.emi)}</span>
          <span className="text-xs font-normal text-muted-foreground">
            /mo · {tenureMonths}m @ {interestRate}%
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="px-3 sm:px-4">
        <div className="grid grid-cols-3 gap-2 border-t pt-2.5">
          <div>
            <p className="text-[11px] text-muted-foreground">Principal</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              <span className="sm:hidden">
                {formatCompactCurrency(summary.loanAmount)}
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(summary.loanAmount)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Interest + Fee</p>
            <p className="text-xs font-semibold text-rose-600 tabular-nums sm:text-sm dark:text-rose-400">
              <span className="sm:hidden">
                {formatCompactCurrency(summary.totalCost)}
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(summary.totalCost)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Total Outflow</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              <span className="sm:hidden">
                {formatCompactCurrency(summary.totalPayment)}
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(summary.totalPayment)}
              </span>
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
