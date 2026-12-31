import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, RotateCcw, TrendingUp } from 'lucide-react'
import { NumericField } from '@/components/NumericField'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { formatCompactCurrency, getCurrencySymbol } from '@/lib/format'
import {
  BUCKET_META,
  type InvestmentBucket,
  type InvestmentBucketType,
  type InvestmentPlan,
} from '@/lib/investmentStorage'

interface InvestmentFormProps {
  plan: InvestmentPlan
  onChange: (next: InvestmentPlan) => void
  onReset: () => void
}

export function InvestmentForm({
  plan,
  onChange,
  onReset,
}: InvestmentFormProps) {
  const uid = useId()
  const [open, setOpen] = useState(true)
  const symbol = getCurrencySymbol()

  const lumpSumTotal = plan.buckets
    .filter((b) => b.enabled && !BUCKET_META[b.type].isMonthly)
    .reduce((sum, b) => sum + b.amount, 0)
  const sipTotal = plan.buckets
    .filter((b) => b.enabled && BUCKET_META[b.type].isMonthly)
    .reduce((sum, b) => sum + b.amount, 0)
  const activeCount = plan.buckets.filter((b) => b.enabled).length

  const updateBucket = (
    type: InvestmentBucketType,
    patch: Partial<InvestmentBucket>,
  ) => {
    onChange({
      ...plan,
      buckets: plan.buckets.map((b) =>
        b.type === type ? { ...b, ...patch } : b,
      ),
    })
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-0 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="size-3.5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold">
                Investment Allocations
              </CardTitle>
              <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                {formatCompactCurrency(lumpSumTotal)}
                {sipTotal > 0 ? ` + ${formatCompactCurrency(sipTotal)}/mo` : ''}{' '}
                · {plan.tenureMonths}m · {activeCount} active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {open && (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={onReset}
                className="h-9 gap-1 px-2.5 text-xs sm:h-7 sm:px-2"
              >
                <RotateCcw className="size-3" />
                Reset
              </Button>
            )}
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={
                    open
                      ? 'Collapse investment allocations'
                      : 'Expand investment allocations'
                  }
                  className="size-9 sm:size-7"
                />
              }
            >
              {open ? (
                <ChevronUp className="size-4" />
              ) : (
                <ChevronDown className="size-4" />
              )}
            </CollapsibleTrigger>
          </div>
        </CardHeader>

        <CollapsibleContent>
          <CardContent className="space-y-2 px-3 pt-3 sm:px-4">
            {plan.buckets.map((bucket) => {
              const meta = BUCKET_META[bucket.type]
              return (
                <div
                  key={bucket.type}
                  className={`rounded-lg border p-2.5 transition-colors ${
                    bucket.enabled
                      ? 'border-border bg-card'
                      : 'border-dashed bg-muted/30 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Label
                        htmlFor={`${uid}-${bucket.type}-toggle`}
                        className="cursor-pointer text-xs font-semibold"
                      >
                        {meta.label}
                      </Label>
                      {bucket.enabled && (
                        <span className="text-[10px] text-muted-foreground">
                          {meta.isAnnualTax ? 'Annual tax' : 'Redemption tax'}
                        </span>
                      )}
                    </div>
                    <Switch
                      id={`${uid}-${bucket.type}-toggle`}
                      checked={bucket.enabled}
                      onCheckedChange={(enabled) =>
                        updateBucket(bucket.type, { enabled })
                      }
                    />
                  </div>

                  {bucket.enabled && (
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <NumericField
                        id={`${uid}-${bucket.type}-amount`}
                        label={meta.isMonthly ? 'Monthly SIP' : 'Amount'}
                        value={bucket.amount}
                        prefix={symbol}
                        useCommas
                        className="col-span-2"
                        onCommit={(amount) =>
                          updateBucket(bucket.type, { amount })
                        }
                      />
                      <NumericField
                        id={`${uid}-${bucket.type}-rate`}
                        label="Return (p.a.)"
                        value={bucket.returnRate}
                        suffix="%"
                        max={50}
                        onCommit={(returnRate) =>
                          updateBucket(bucket.type, { returnRate })
                        }
                      />
                      <NumericField
                        id={`${uid}-${bucket.type}-tax`}
                        label="Tax Rate"
                        value={bucket.taxRate}
                        suffix="%"
                        max={50}
                        onCommit={(taxRate) =>
                          updateBucket(bucket.type, { taxRate })
                        }
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
