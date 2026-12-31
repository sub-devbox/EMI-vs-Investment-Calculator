import { useId, useState } from 'react'
import { ChevronDown, ChevronUp, Landmark, RotateCcw } from 'lucide-react'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  formatCompactCurrency,
  formatCurrency,
  getCurrencySymbol,
} from '@/lib/format'
import type { InterestType, LoanInputs } from '@/lib/loanStorage'

interface LoanFormProps {
  inputs: LoanInputs
  onChange: (next: LoanInputs) => void
  onReset: () => void
}

type TenureUnit = 'years' | 'months'

export function LoanForm({ inputs, onChange, onReset }: LoanFormProps) {
  const uid = useId()
  const [open, setOpen] = useState(true)
  const [tenureUnit, setTenureUnit] = useState<TenureUnit>('years')
  const symbol = getCurrencySymbol()

  const loanPrincipal = Math.max(0, inputs.purchasePrice - inputs.downPayment)
  const tenureDisplay =
    tenureUnit === 'years'
      ? Number((inputs.tenureMonths / 12).toFixed(2))
      : inputs.tenureMonths

  const update = (patch: Partial<LoanInputs>) => {
    const next = { ...inputs, ...patch }
    next.downPayment = Math.min(next.purchasePrice, Math.max(0, next.downPayment))
    onChange(next)
  }

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-0 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Landmark className="size-3.5" />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-sm font-semibold">Loan Inputs</CardTitle>
              <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                {formatCompactCurrency(loanPrincipal)} · {inputs.tenureMonths}m @{' '}
                {inputs.interestRate}%{' '}
                {inputs.interestType === 'flat' ? 'flat' : 'reducing'}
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
                  aria-label={open ? 'Collapse loan inputs' : 'Expand loan inputs'}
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
          <CardContent className="px-3 pt-3 sm:px-4">
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <NumericField
                id={`${uid}-purchase-price`}
                label="Purchase Price"
                value={inputs.purchasePrice}
                prefix={symbol}
                useCommas
                className="col-span-2"
                onCommit={(purchasePrice) => update({ purchasePrice })}
              />

              <NumericField
                id={`${uid}-down-payment`}
                label="Down Payment"
                value={inputs.downPayment}
                prefix={symbol}
                max={inputs.purchasePrice}
                useCommas
                helperText={`Loan: ${formatCurrency(loanPrincipal)}`}
                onCommit={(downPayment) => update({ downPayment })}
              />

              <NumericField
                id={`${uid}-processing-fee`}
                label="Processing Fee"
                value={inputs.processingFee}
                prefix={symbol}
                useCommas
                onCommit={(processingFee) => update({ processingFee })}
              />

              <NumericField
                id={`${uid}-tenure`}
                label="Tenure"
                value={tenureDisplay}
                min={tenureUnit === 'years' ? 0.08 : 1}
                max={tenureUnit === 'years' ? 40 : 480}
                integerOnly={tenureUnit === 'months'}
                className="col-span-2 sm:col-span-1"
                onCommit={(val) => {
                  const tenureMonths =
                    tenureUnit === 'years'
                      ? Math.max(1, Math.round(val * 12))
                      : Math.max(1, val)
                  update({ tenureMonths })
                }}
                headerAction={
                  <Tabs
                    value={tenureUnit}
                    onValueChange={(v) => setTenureUnit(v as TenureUnit)}
                  >
                    <TabsList className="h-7 p-0.5 sm:h-6">
                      <TabsTrigger
                        value="years"
                        className="h-6 px-2 text-xs sm:h-5 sm:px-1.5 sm:text-[11px]"
                      >
                        Yrs
                      </TabsTrigger>
                      <TabsTrigger
                        value="months"
                        className="h-6 px-2 text-xs sm:h-5 sm:px-1.5 sm:text-[11px]"
                      >
                        Mos
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                }
              />

              <NumericField
                id={`${uid}-interest-rate`}
                label="Interest"
                value={inputs.interestRate}
                suffix="%"
                max={50}
                className="col-span-2 sm:col-span-1"
                onCommit={(interestRate) => update({ interestRate })}
                headerAction={
                  <Tabs
                    value={inputs.interestType}
                    onValueChange={(v) =>
                      update({ interestType: v as InterestType })
                    }
                  >
                    <TabsList className="h-7 p-0.5 sm:h-6">
                      <TabsTrigger
                        value="reducing"
                        className="h-6 px-2 text-xs sm:h-5 sm:px-1.5 sm:text-[11px]"
                      >
                        Reducing
                      </TabsTrigger>
                      <TabsTrigger
                        value="flat"
                        className="h-6 px-2 text-xs sm:h-5 sm:px-1.5 sm:text-[11px]"
                      >
                        Flat
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                }
              />
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
