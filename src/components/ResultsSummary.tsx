import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Info,
  Scale,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { ComparisonResult } from '@/lib/calculator'
import { formatCurrency } from '@/lib/format'
import type { CurrencyCode } from '@/lib/scenarioJson'

interface ResultsSummaryProps {
  result: ComparisonResult
  currency: CurrencyCode
}

export function ResultsSummary({ result, currency }: ResultsSummaryProps) {
  const {
    loan,
    investment,
    netProfit,
    winner,
    breakEvenReturnRate,
    sipAlternativeValue,
    liquidity,
  } = result

  const absNet = formatCurrency(Math.abs(netProfit), currency)

  const verdictConfig =
    winner === 'loan_invest'
      ? {
          badge: 'Loan + Invest Wins',
          badgeClass:
            'bg-emerald-600/15 text-emerald-700 border-emerald-600/30 dark:text-emerald-400',
          borderClass: 'border-emerald-500/40 bg-emerald-500/5',
          headline: `Loan + Invest gives you a ${absNet} post-tax advantage`,
          icon: (
            <ArrowUpRight className="size-5 text-emerald-600 dark:text-emerald-400" />
          ),
        }
      : winner === 'cash'
        ? {
            badge: 'Paying Cash + SIP Wins',
            badgeClass:
              'bg-rose-600/15 text-rose-700 border-rose-600/30 dark:text-rose-400',
            borderClass: 'border-rose-500/40 bg-rose-500/5',
            headline: `Paying Cash + Investing Saved EMI saves you ${absNet} post-tax`,
            icon: (
              <ArrowDownRight className="size-5 text-rose-600 dark:text-rose-400" />
            ),
          }
        : {
            badge: 'Break-Even',
            badgeClass: 'bg-muted text-foreground border-border',
            borderClass: 'border-border',
            headline: 'Both options yield roughly the same post-tax outcome',
            icon: <Scale className="size-5 text-muted-foreground" />,
          }

  return (
    <div className="space-y-4">
      <Card className={verdictConfig.borderClass}>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="outline" className={verdictConfig.badgeClass}>
              {verdictConfig.badge}
            </Badge>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
              {loan.effectiveIrrRate !== null && (
                <span>
                  Effective loan IRR:{' '}
                  <strong className="font-medium text-foreground">
                    {loan.effectiveIrrRate.toFixed(2)}% p.a.
                  </strong>
                </span>
              )}
              {breakEvenReturnRate !== null && (
                <span>
                  Post-tax break-even:{' '}
                  <strong className="font-medium text-foreground">
                    {breakEvenReturnRate.toFixed(2)}% p.a.
                  </strong>
                </span>
              )}
            </div>
          </div>
          <CardTitle className="flex items-center gap-2 pt-1 text-xl sm:text-2xl">
            {verdictConfig.icon}
            <span>{verdictConfig.headline}</span>
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-1.5 pt-1 text-sm">
            <span>
              Cash + Saved EMI SIP (Post-Tax):{' '}
              <strong className="font-medium text-foreground tabular-nums">
                {formatCurrency(sipAlternativeValue, currency)}
              </strong>
            </span>
            <Tooltip>
              <TooltipTrigger
                type="button"
                aria-label="About post-tax comparison"
                className="inline-flex text-muted-foreground hover:text-foreground"
              >
                <Info className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                Compares Path B (Loan + Post-Tax Lump-Sum Corpus) against Path A
                (Cash Purchase + Post-Tax Saved-EMI SIP &amp; Avoided Upfront Fee)
                under exact cash-flow parity.
              </TooltipContent>
            </Tooltip>
          </CardDescription>
        </CardHeader>
      </Card>

      {liquidity.breached && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">
              Liquidity Breach in Cash Path (Path A)
            </p>
            <p className="text-xs opacity-90">
              Paying cash upfront leaves{' '}
              <strong className="tabular-nums">
                {formatCurrency(liquidity.cashRemainingAfterPurchase, currency)}
              </strong>{' '}
              in reserves—short of your{' '}
              <strong className="tabular-nums">
                {formatCurrency(liquidity.liquidityBuffer, currency)}
              </strong>{' '}
              safety buffer by{' '}
              <strong className="tabular-nums">
                {formatCurrency(liquidity.shortfall, currency)}
              </strong>
              .
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Monthly EMI</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatCurrency(loan.emi, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            Total loan paid: {formatCurrency(loan.totalPayment, currency)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Total Interest + Fees</CardDescription>
            <CardTitle className="text-2xl text-rose-600 tabular-nums dark:text-rose-400">
              {formatCurrency(loan.totalCost, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            Interest: {formatCurrency(loan.totalInterest, currency)} + Fees:{' '}
            {formatCurrency(
              loan.effectiveFee + loan.foreclosurePenalty,
              currency,
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Post-Tax Investment Value</CardDescription>
            <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatCurrency(investment.postTaxFutureValue, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            Post-tax gain: +{formatCurrency(investment.postTaxGain, currency)}
            {investment.taxAmount > 0 &&
              ` (Tax: ${formatCurrency(investment.taxAmount, currency)})`}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Net Advantage (Post-Tax)</CardDescription>
            <CardTitle
              className={`text-2xl tabular-nums ${
                netProfit > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : netProfit < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : ''
              }`}
            >
              {netProfit > 0 ? '+' : ''}
              {formatCurrency(netProfit, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Post-Tax Path B (Loan) − Path A (Cash)
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
