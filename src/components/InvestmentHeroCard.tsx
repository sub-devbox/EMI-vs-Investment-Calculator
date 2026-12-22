import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { PortfolioSummary } from '@/lib/investmentCalculator'

interface InvestmentHeroCardProps {
  summary: PortfolioSummary
  tenureMonths: number
  loanAmount: number
}

export function InvestmentHeroCard({
  summary,
  tenureMonths,
  loanAmount,
}: InvestmentHeroCardProps) {
  return (
    <Card className="border-emerald-500/30 bg-emerald-500/5 py-3 shadow-xs sm:py-4">
      <CardHeader className="px-3 pb-2 sm:px-4">
        <CardDescription className="text-[11px] font-medium tracking-wide uppercase">
          Post-Tax Portfolio Value
        </CardDescription>
        <CardTitle className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums sm:text-3xl dark:text-emerald-400">
          <span>{formatCurrency(summary.totalFutureValue)}</span>
          <span className="text-xs font-normal text-muted-foreground">
            over {tenureMonths}m
            {summary.totalTax > 0 &&
              ` · Tax: ${formatCompactCurrency(summary.totalTax)}`}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="px-3 sm:px-4">
        <div className="grid grid-cols-3 gap-2 border-t pt-2.5">
          <div>
            <p className="text-[11px] text-muted-foreground">Invested</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              <span className="sm:hidden">
                {formatCompactCurrency(summary.totalInvested)}
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(summary.totalInvested)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Post-Tax Gain</p>
            <p className="text-xs font-semibold text-emerald-600 tabular-nums sm:text-sm dark:text-emerald-400">
              <span className="sm:hidden">
                +{formatCompactCurrency(summary.totalGain)}
              </span>
              <span className="hidden sm:inline">
                +{formatCurrency(summary.totalGain)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Lump Sum / Loan
            </p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">
              {formatCompactCurrency(summary.lumpSumAllocated)} /{' '}
              {formatCompactCurrency(loanAmount)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
