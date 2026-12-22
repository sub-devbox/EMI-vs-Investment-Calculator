import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatCurrency } from '@/lib/format'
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
    <Card className="border-primary/20 bg-primary/5 shadow-xs">
      <CardHeader className="pb-3">
        <CardDescription className="text-xs font-medium tracking-wide uppercase">
          Estimated Monthly EMI
        </CardDescription>
        <CardTitle className="text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">
          {formatCurrency(summary.emi)}
          <span className="ml-1.5 text-sm font-normal text-muted-foreground">
            / month for {tenureMonths} mos @ {interestRate}% p.a.
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent>
        <div className="grid gap-3 border-t pt-3 sm:grid-cols-3">
          <div>
            <p className="text-xs text-muted-foreground">Loan Principal</p>
            <p className="text-base font-semibold tabular-nums">
              {formatCurrency(summary.loanAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">
              Total Interest + Fee
            </p>
            <p className="text-base font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              {formatCurrency(summary.totalCost)}
            </p>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              Interest: {formatCurrency(summary.totalInterest)} · Fee:{' '}
              {formatCurrency(summary.processingFee)}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Loan Outflow</p>
            <p className="text-base font-semibold tabular-nums">
              {formatCurrency(summary.totalPayment)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
