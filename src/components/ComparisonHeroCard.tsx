import {
  ArrowDownRight,
  ArrowUpRight,
  Info,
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
  monthlySipTotal: number
}

export function ComparisonHeroCard({
  comparison,
  loanSummary,
  lumpSumAllocated,
  monthlySipTotal,
}: ComparisonHeroCardProps) {
  const {
    winner,
    netAdvantage,
    loanInvestFinalValue,
    cashSavedEmiFinalValue,
    totalLoanCost,
    totalInvestmentGain,
    netGainMinusCost,
    effectivePostTaxAnnualRate,
    uninvestedPrincipal,
  } = comparison

  const hasFullCashParity = uninvestedPrincipal <= 0 && loanSummary.loanAmount > 0

  const config = hasFullCashParity
    ? winner === 'loan_invest'
      ? {
          badge: 'Loan + Invest Wins',
          badgeClass:
            'bg-emerald-600/15 text-emerald-700 border-emerald-600/30 dark:text-emerald-400',
          cardClass: 'border-emerald-500/40 bg-emerald-500/5',
          headline: `+${formatCurrency(Math.abs(netAdvantage))} post-tax advantage`,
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
            headline: `Cash saves ${formatCurrency(Math.abs(netAdvantage))} post-tax`,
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
    : netGainMinusCost > 0
      ? {
          badge: 'Net Profit (Gain > Loan Cost)',
          badgeClass:
            'bg-emerald-600/15 text-emerald-700 border-emerald-600/30 dark:text-emerald-400',
          cardClass: 'border-emerald-500/40 bg-emerald-500/5',
          headline: `+${formatCurrency(netGainMinusCost)} net profit`,
          icon: (
            <ArrowUpRight className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ),
        }
      : netGainMinusCost < 0
        ? {
            badge: 'Net Loss (Loan Cost > Gain)',
            badgeClass:
              'bg-rose-600/15 text-rose-700 border-rose-600/30 dark:text-rose-400',
            cardClass: 'border-rose-500/40 bg-rose-500/5',
            headline: `-${formatCurrency(Math.abs(netGainMinusCost))} net loss`,
            icon: (
              <ArrowDownRight className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
            ),
          }
        : {
            badge: 'Break-Even',
            badgeClass: 'bg-muted text-foreground border-border',
            cardClass: 'border-border',
            headline: 'Gain equals Loan Cost',
            icon: <Scale className="size-4 shrink-0 text-muted-foreground" />,
          }

  return (
    <Card className={`${config.cardClass} py-3 shadow-xs sm:py-4`}>
      <CardHeader className="px-3 pb-2 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className={config.badgeClass}>
            {config.badge}
          </Badge>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            Eff. post-tax return: {effectivePostTaxAnnualRate.toFixed(1)}% p.a.
          </span>
        </div>
        <CardTitle className="flex items-center gap-1.5 pt-1 text-lg font-bold tracking-tight tabular-nums sm:text-2xl">
          {config.icon}
          <span className="min-w-0">{config.headline}</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-2.5 px-3 sm:px-4">
        <div
          className={`grid gap-2 border-t pt-2.5 ${
            monthlySipTotal > 0 ? 'grid-cols-3' : 'grid-cols-1'
          }`}
        >
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">Monthly EMI</p>
            <p className="text-xs font-semibold text-rose-600 tabular-nums sm:text-sm dark:text-rose-400">
              <span className="sm:hidden">
                {formatCompactCurrency(loanSummary.emi)}/mo
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(loanSummary.emi)}/mo
              </span>
            </p>
          </div>
          {monthlySipTotal > 0 && (
            <>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">Monthly SIP</p>
                <p className="text-xs font-semibold text-emerald-600 tabular-nums sm:text-sm dark:text-emerald-400">
                  <span className="sm:hidden">
                    {formatCompactCurrency(monthlySipTotal)}/mo
                  </span>
                  <span className="hidden sm:inline">
                    {formatCurrency(monthlySipTotal)}/mo
                  </span>
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground">
                  Total Monthly
                </p>
                <p className="text-xs font-semibold tabular-nums sm:text-sm">
                  <span className="sm:hidden">
                    {formatCompactCurrency(loanSummary.emi + monthlySipTotal)}/mo
                  </span>
                  <span className="hidden sm:inline">
                    {formatCurrency(loanSummary.emi + monthlySipTotal)}/mo
                  </span>
                </p>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 border-t pt-2.5">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              Loan Cost (Int+Fee)
            </p>
            <p className="text-xs font-semibold text-rose-600 tabular-nums sm:text-sm dark:text-rose-400">
              <span className="sm:hidden">
                {formatCompactCurrency(totalLoanCost)}
              </span>
              <span className="hidden sm:inline">
                {formatCurrency(totalLoanCost)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              Inv. Gain (Post-Tax)
            </p>
            <p className="text-xs font-semibold text-emerald-600 tabular-nums sm:text-sm dark:text-emerald-400">
              <span className="sm:hidden">
                +{formatCompactCurrency(totalInvestmentGain)}
              </span>
              <span className="hidden sm:inline">
                +{formatCurrency(totalInvestmentGain)}
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">
              {hasFullCashParity ? 'Net P/L (Gain−Cost)' : 'Portfolio Value'}
            </p>
            <p
              className={`text-xs font-semibold tabular-nums sm:text-sm ${
                hasFullCashParity
                  ? netGainMinusCost >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                  : ''
              }`}
            >
              {hasFullCashParity ? (
                <>
                  <span className="sm:hidden">
                    {netGainMinusCost > 0 ? '+' : ''}
                    {formatCompactCurrency(netGainMinusCost)}
                  </span>
                  <span className="hidden sm:inline">
                    {netGainMinusCost > 0 ? '+' : ''}
                    {formatCurrency(netGainMinusCost)}
                  </span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">
                    {formatCompactCurrency(loanInvestFinalValue)}
                  </span>
                  <span className="hidden sm:inline">
                    {formatCurrency(loanInvestFinalValue)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2 text-[11px] text-muted-foreground tabular-nums">
          {hasFullCashParity ? (
            <>
              <span>
                Loan + Invest:{' '}
                <strong className="font-medium text-foreground">
                  {formatCurrency(loanInvestFinalValue)}
                </strong>
              </span>
              <span>
                Cash + Saved EMI:{' '}
                <strong className="font-medium text-foreground">
                  {formatCurrency(cashSavedEmiFinalValue)}
                </strong>
              </span>
            </>
          ) : loanSummary.loanAmount <= 0 ? (
            <span className="flex items-center gap-1.5">
              <Info className="size-3.5 shrink-0" />
              <span>
                No loan taken (100% down payment) — showing investment gain vs.
                processing fee.
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5">
              <Info className="size-3.5 shrink-0" />
              <span>
                Showing Gain vs. Loan Cost (lump sum{' '}
                {formatCompactCurrency(lumpSumAllocated)} &lt; loan{' '}
                {formatCompactCurrency(loanSummary.loanAmount)}; add{' '}
                {formatCompactCurrency(uninvestedPrincipal)} lump sum to compare
                against Paying Cash).
              </span>
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
