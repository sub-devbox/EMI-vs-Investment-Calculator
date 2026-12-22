import { useId, useState } from 'react'
import { Landmark, RotateCcw } from 'lucide-react'
import { NumericField } from '@/components/NumericField'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatCurrency, getCurrencySymbol } from '@/lib/format'
import type { LoanInputs } from '@/lib/loanStorage'

interface LoanFormProps {
  inputs: LoanInputs
  onChange: (next: LoanInputs) => void
  onReset: () => void
}

type TenureUnit = 'years' | 'months'

export function LoanForm({ inputs, onChange, onReset }: LoanFormProps) {
  const uid = useId()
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
    <Card className="py-3 shadow-xs sm:py-4">
      <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-2.5 sm:px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Landmark className="size-3.5" />
          </div>
          <CardTitle className="text-sm font-semibold">Loan Inputs</CardTitle>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={onReset}
          className="h-7 gap-1 px-2 text-xs"
        >
          <RotateCcw className="size-3" />
          Reset
        </Button>
      </CardHeader>

      <CardContent className="px-3 sm:px-4">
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
                <TabsList className="h-6 p-0.5">
                  <TabsTrigger value="years" className="h-5 px-1.5 text-[11px]">
                    Yrs
                  </TabsTrigger>
                  <TabsTrigger value="months" className="h-5 px-1.5 text-[11px]">
                    Mos
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            }
          />

          <NumericField
            id={`${uid}-interest-rate`}
            label="Interest (p.a.)"
            value={inputs.interestRate}
            suffix="%"
            max={50}
            onCommit={(interestRate) => update({ interestRate })}
          />
        </div>
      </CardContent>
    </Card>
  )
}
