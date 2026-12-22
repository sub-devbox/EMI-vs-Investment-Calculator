import { useId, useRef, useState } from 'react'
import { Landmark, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  formatCurrency,
  formatRawNumberWithCommas,
  formatWithCommas,
  getCurrencySymbol,
} from '@/lib/format'
import type { LoanInputs } from '@/lib/loanStorage'

interface LoanFormProps {
  inputs: LoanInputs
  onChange: (next: LoanInputs) => void
  onReset: () => void
}

type TenureUnit = 'years' | 'months'

interface NumericFieldProps {
  id: string
  label: string
  value: number
  onCommit: (val: number) => void
  min?: number
  max?: number
  prefix?: string
  suffix?: string
  integerOnly?: boolean
  useCommas?: boolean
  helperText?: string
  headerAction?: React.ReactNode
  className?: string
}

function NumericField({
  id,
  label,
  value,
  onCommit,
  min = 0,
  max,
  prefix,
  suffix,
  integerOnly = false,
  useCommas = false,
  helperText,
  headerAction,
  className = '',
}: NumericFieldProps) {
  const formatDisplay = (num: number) =>
    useCommas ? formatWithCommas(num) : String(num)

  const [draft, setDraft] = useState(() => formatDisplay(value))
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const displayValue = isFocused ? draft : formatDisplay(value)

  const clampValue = (num: number) => {
    let next = Math.max(min, num)
    if (max !== undefined) next = Math.min(max, next)
    if (integerOnly) next = Math.round(next)
    return next
  }

  const handleFocus = () => {
    setDraft(formatDisplay(value))
    setIsFocused(true)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const cursorPos = e.target.selectionStart ?? raw.length

    let nextDraft = raw
    if (useCommas) {
      const nonCommaBeforeCursor = raw
        .slice(0, cursorPos)
        .replace(/,/g, '').length
      nextDraft = formatRawNumberWithCommas(raw)

      requestAnimationFrame(() => {
        const el = inputRef.current
        if (!el) return
        let seen = 0
        let pos = 0
        while (pos < nextDraft.length && seen < nonCommaBeforeCursor) {
          if (nextDraft[pos] !== ',') seen++
          pos++
        }
        el.setSelectionRange(pos, pos)
      })
    }

    setDraft(nextDraft)
    const stripped = nextDraft.replace(/,/g, '').trim()
    if (stripped === '') return
    const parsed = Number(stripped)
    if (Number.isFinite(parsed) && parsed >= min) {
      onCommit(clampValue(parsed))
    }
  }

  const handleBlur = () => {
    setIsFocused(false)
    const stripped = draft.replace(/,/g, '').trim()
    const parsed = Number(stripped)
    if (!Number.isFinite(parsed) || stripped === '') return
    onCommit(clampValue(parsed))
  }

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex min-h-6 items-center justify-between gap-1.5">
        <Label
          htmlFor={id}
          className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
        >
          {label}
        </Label>
        {headerAction}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-2.5 text-xs font-medium text-muted-foreground">
            {prefix}
          </span>
        )}
        <Input
          ref={inputRef}
          id={id}
          name={id}
          type="text"
          inputMode={integerOnly ? 'numeric' : 'decimal'}
          value={displayValue}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          className={`h-9 text-sm font-medium tabular-nums ${prefix ? 'pl-6' : ''} ${suffix ? 'pr-7' : ''}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-2.5 text-xs font-medium text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
      {helperText && (
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {helperText}
        </p>
      )}
    </div>
  )
}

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
