import { ArrowDownRight, ArrowUpRight, Info, Scale } from 'lucide-react'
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
  const { loan, investment, netProfit, winner, breakEvenReturnRate, sipAlternativeValue } =
    result

  const absNet = formatCurrency(Math.abs(netProfit), currency)

  const verdictConfig =
    winner === 'loan_invest'
      ? {
          badge: 'Loan + Invest Wins',
          badgeClass:
            'bg-emerald-600/15 text-emerald-700 border-emerald-600/30 dark:text-emerald-400',
          borderClass: 'border-emerald-500/40 bg-emerald-500/5',
          headline: `Loan + Invest makes you ${absNet} richer`,
          icon: <ArrowUpRight className="size-5 text-emerald-600 dark:text-emerald-400" />,
        }
      : winner === 'cash'
        ? {
            badge: 'Paying Cash Wins',
            badgeClass:
              'bg-rose-600/15 text-rose-700 border-rose-600/30 dark:text-rose-400',
            borderClass: 'border-rose-500/40 bg-rose-500/5',
            headline: `Paying Cash saves you ${absNet}`,
            icon: <ArrowDownRight className="size-5 text-rose-600 dark:text-rose-400" />,
          }
        : {
            badge: 'Break-Even',
            badgeClass: 'bg-muted text-foreground border-border',
            borderClass: 'border-border',
            headline: 'Both options result in roughly the same outcome',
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
            {breakEvenReturnRate !== null && (
              <span className="text-xs text-muted-foreground tabular-nums">
                Break-even return:{' '}
                <strong className="font-medium text-foreground">
                  {breakEvenReturnRate.toFixed(2)}% p.a.
                </strong>
              </span>
            )}
          </div>
          <CardTitle className="flex items-center gap-2 pt-1 text-xl sm:text-2xl">
            {verdictConfig.icon}
            <span>{verdictConfig.headline}</span>
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-1.5 pt-1 text-sm">
            <span>
              Cash + Invest Saved EMI as SIP alternative:{' '}
              <strong className="font-medium text-foreground tabular-nums">
                {formatCurrency(sipAlternativeValue, currency)}
              </strong>
            </span>
            <Tooltip>
              <TooltipTrigger
                type="button"
                aria-label="About SIP alternative"
                className="inline-flex text-muted-foreground hover:text-foreground"
              >
                <Info className="size-3.5" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                Value if you pay cash upfront and invest the saved monthly EMI
                into a monthly SIP at the same expected return rate.
              </TooltipContent>
            </Tooltip>
          </CardDescription>
        </CardHeader>
      </Card>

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
            <CardDescription>Total Interest + Fee</CardDescription>
            <CardTitle className="text-2xl text-rose-600 tabular-nums dark:text-rose-400">
              {formatCurrency(loan.totalCost, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            Interest: {formatCurrency(loan.totalInterest, currency)} + Fee:{' '}
            {formatCurrency(loan.processingFee, currency)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Investment Final Value</CardDescription>
            <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatCurrency(investment.futureValue, currency)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground tabular-nums">
            Investment gain: +{formatCurrency(investment.totalGain, currency)}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Net Profit (Advantage)</CardDescription>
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
            Investment Gain − (Interest + Fee)
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
