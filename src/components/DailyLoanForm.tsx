import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, HandCoins, RotateCcw } from 'lucide-react'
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
import type { DailyLoanInputs } from '@/lib/dailyLoanStorage'
import {
  formatCompactCurrency,
  formatCurrency,
  getCurrencySymbol,
} from '@/lib/format'

interface DailyLoanFormProps {
  inputs: DailyLoanInputs
  onChange: (next: DailyLoanInputs) => void
  onReset: () => void
}

const DAY_PRESETS = [60, 90, 100, 120, 180, 365]

export function DailyLoanForm({
  inputs,
  onChange,
  onReset,
}: DailyLoanFormProps) {
  const uid = useId()
  const [open, setOpen] = useState(true)
  const symbol = getCurrencySymbol()

  const netDisbursed = Math.max(0, inputs.loanAmount - inputs.upfrontDeduction)

  const update = (patch: Partial<DailyLoanInputs>) => {
    const next = { ...inputs, ...patch }
    next.upfrontDeduction = Math.min(
      next.loanAmount,
      Math.max(0, next.upfrontDeduction),
    )
    onChange(next)
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-0 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <HandCoins className="size-3.5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold">
                Daily Finance Inputs
              </CardTitle>
              <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                {formatCompactCurrency(netDisbursed)} ·{' '}
                {formatCurrency(inputs.dailyCollection)}/day ×{' '}
                {inputs.collectionDays}d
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
                      ? 'Collapse daily finance inputs'
                      : 'Expand daily finance inputs'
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
          <CardContent className="space-y-3 px-3 pt-3 sm:px-4">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <NumericField
                id={`${uid}-loan-amount`}
                label="Loan Amount"
                value={inputs.loanAmount}
                prefix={symbol}
                useCommas
                className="col-span-2"
                onCommit={(loanAmount) => update({ loanAmount })}
              />

              <NumericField
                id={`${uid}-upfront-deduction`}
                label="Upfront Deduction"
                value={inputs.upfrontDeduction}
                prefix={symbol}
                max={inputs.loanAmount}
                useCommas
                helperText={`Net given: ${formatCurrency(netDisbursed)}`}
                onCommit={(upfrontDeduction) => update({ upfrontDeduction })}
              />

              <NumericField
                id={`${uid}-daily-collection`}
                label="Daily Collection"
                value={inputs.dailyCollection}
                prefix={symbol}
                suffix="/day"
                useCommas
                helperText="7 days / week"
                onCommit={(dailyCollection) => update({ dailyCollection })}
              />

              <NumericField
                id={`${uid}-collection-days`}
                label="Collection Days"
                value={inputs.collectionDays}
                min={1}
                max={3650}
                integerOnly
                suffix="days"
                className="col-span-2"
                onCommit={(collectionDays) => update({ collectionDays })}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-1.5">
              <span className="text-[11px] text-muted-foreground">
                Quick days:
              </span>
              {DAY_PRESETS.map((days) => (
                <Button
                  key={days}
                  type="button"
                  variant={inputs.collectionDays === days ? 'default' : 'outline'}
                  size="xs"
                  onClick={() => update({ collectionDays: days })}
                  className="h-9 px-3 text-xs tabular-nums sm:h-7 sm:px-2 sm:text-[11px]"
                >
                  {days}d
                </Button>
              ))}
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
