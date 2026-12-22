import { useId, useRef, useState } from 'react'
import { Landmark, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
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
    <div className="space-y-1.5">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          {label}
        </Label>
        {headerAction}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-sm font-medium text-muted-foreground">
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
          className={`h-10 font-medium tabular-nums ${prefix ? 'pl-8' : ''} ${suffix ? 'pr-8' : ''}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 text-sm font-medium text-muted-foreground">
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
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Landmark className="size-4" />
          </div>
          <div>
            <CardTitle className="text-base">Purchase &amp; Loan Inputs</CardTitle>
            <CardDescription className="text-xs">
              Values are saved automatically in your browser.
            </CardDescription>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="gap-1.5"
        >
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <NumericField
            id={`${uid}-purchase-price`}
            label="Purchase Price"
            value={inputs.purchasePrice}
            prefix={symbol}
            useCommas
            onCommit={(purchasePrice) => update({ purchasePrice })}
          />

          <NumericField
            id={`${uid}-down-payment`}
            label="Down Payment"
            value={inputs.downPayment}
            prefix={symbol}
            max={inputs.purchasePrice}
            useCommas
            helperText={`Loan amount: ${formatCurrency(loanPrincipal)}`}
            onCommit={(downPayment) => update({ downPayment })}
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
                <TabsList className="h-7 p-0.5">
                  <TabsTrigger value="years" className="h-6 px-2 text-xs">
                    Yrs
                  </TabsTrigger>
                  <TabsTrigger value="months" className="h-6 px-2 text-xs">
                    Mos
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            }
          />

          <NumericField
            id={`${uid}-interest-rate`}
            label="Interest Rate (p.a.)"
            value={inputs.interestRate}
            suffix="%"
            max={50}
            onCommit={(interestRate) => update({ interestRate })}
          />

          <NumericField
            id={`${uid}-processing-fee`}
            label="Processing Fee"
            value={inputs.processingFee}
            prefix={symbol}
            useCommas
            onCommit={(processingFee) => update({ processingFee })}
          />
        </div>
      </CardContent>
    </Card>
  )
}
