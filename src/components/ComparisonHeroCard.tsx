import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Scale,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { ComparisonSummary } from '@/lib/comparisonCalculator'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { LoanSummary } from '@/lib/loanCalculator'

interface ComparisonHeroCardProps {
  comparison: ComparisonSummary
  loanSummary: LoanSummary
  lumpSumAllocated: number
}

export function ComparisonHeroCard({
  comparison,
  loanSummary,
  lumpSumAllocated,
}: ComparisonHeroCardProps) {
  const {
    winner,
    netAdvantage,
    loanInvestFinalValue,
    cashSavedEmiFinalValue,
    effectivePostTaxAnnualRate,
    uninvestedPrincipal,
  } = comparison

  const absNet = formatCurrency(Math.abs(netAdvantage))

  const config =
    winner === 'loan_invest'
      ? {
          badge: 'Loan + Invest Wins',
          badgeClass:
            'bg-emerald-600/15 text-emerald-700 border-emerald-600/30 dark:text-emerald-400',
          cardClass: 'border-emerald-500/40 bg-emerald-500/5',
          headline: `+${absNet} post-tax advantage`,
          icon: (
            <ArrowUpRight className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ),
        }
      : winner === 'cash'
        ? {
            badge: 'Pay Cash + Saved EMI Wins',
            badgeClass:
              'bg-rose-600/15 text-rose-700 border-rose-600/30 dark:text-rose-400',
            cardClass: 'border-rose-500/40 bg-rose-500/5',
            headline: `Cash saves ${absNet} post-tax`,
            icon: (
              <ArrowDownRight className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            ),
          }
        : {
            badge: 'Break-Even',
            badgeClass: 'bg-muted text-foreground border-border',
            cardClass: 'border-border',
            headline: 'Roughly equal post-tax outcome',
            icon: <Scale className="size-4 shrink-0 text-muted-foreground" />,
          }

  return (
    <div className="space-y-2.5">
      <Card className={`${config.cardClass} py-3 shadow-xs sm:py-4`}>
        <CardHeader className="px-3 pb-2 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="outline" className={config.badgeClass}>
              {config.badge}
            </Badge>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              Eff. post-tax return: {effectivePostTaxAnnualRate.toFixed(1)}%
              p.a.
            </span>
          </div>
          <CardTitle className="flex items-center gap-1.5 pt-1 text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
            {config.icon}
            <span>{config.headline}</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="px-3 sm:px-4">
          <div className="grid grid-cols-3 gap-2 border-t pt-2.5">
            <div>
              <p className="text-[11px] text-muted-foreground">Loan + Invest</p>
              <p className="text-xs font-semibold text-emerald-600 tabular-nums sm:text-sm dark:text-emerald-400">
                <span className="sm:hidden">
                  {formatCompactCurrency(loanInvestFinalValue)}
                </span>
                <span className="hidden sm:inline">
                  {formatCurrency(loanInvestFinalValue)}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">
                Cash + Saved EMI
              </p>
              <p className="text-xs font-semibold tabular-nums sm:text-sm">
                <span className="sm:hidden">
                  {formatCompactCurrency(cashSavedEmiFinalValue)}
                </span>
                <span className="hidden sm:inline">
                  {formatCurrency(cashSavedEmiFinalValue)}
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground">Monthly EMI</p>
              <p className="text-xs font-semibold text-rose-600 tabular-nums sm:text-sm dark:text-rose-400">
                {formatCurrency(loanSummary.emi)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {uninvestedPrincipal > 0 && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p>
            <strong>{formatCurrency(uninvestedPrincipal)}</strong> of your{' '}
            {formatCurrency(loanSummary.loanAmount)} loan principal is
            uninvested (lump sum allocated: {formatCurrency(lumpSumAllocated)}
            ), which skews the result toward Paying Cash.
          </p>
        </div>
      )}
    </div>
  )
}
