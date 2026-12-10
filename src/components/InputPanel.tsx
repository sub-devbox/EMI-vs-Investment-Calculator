import { useEffect, useId, useRef, useState } from 'react'
import { Landmark, Link2, Sparkles, TrendingUp } from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  formatRawNumberWithCommas,
  formatWithCommas,
  getCurrencySymbol,
} from '@/lib/format'
import type { CurrencyCode, ScenarioData } from '@/lib/scenarioJson'

interface InputPanelProps {
  scenario: ScenarioData
  onChange: (next: ScenarioData) => void
}

type TenureUnit = 'years' | 'months'

const RETURN_PRESETS = [
  { label: 'FD 7%', rate: 7 },
  { label: 'Debt 9%', rate: 9 },
  { label: 'Mutual Fund 12%', rate: 12 },
  { label: 'Stocks 15%', rate: 15 },
] as const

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
  commaCurrency?: CurrencyCode
  disabled?: boolean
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
  commaCurrency,
  disabled = false,
  headerAction,
}: NumericFieldProps) {
  const formatDisplay = (num: number) =>
    commaCurrency ? formatWithCommas(num, commaCurrency) : String(num)

  const [draft, setDraft] = useState(() => formatDisplay(value))
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!isFocused) {
      setDraft(formatDisplay(value))
    }
  }, [value, isFocused, commaCurrency])

  const clampValue = (num: number) => {
    let next = Math.max(min, num)
    if (max !== undefined) next = Math.min(max, next)
    if (integerOnly) next = Math.round(next)
    return next
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    const cursorPos = e.target.selectionStart ?? raw.length

    let nextDraft = raw
    if (commaCurrency) {
      const nonCommaBeforeCursor = raw
        .slice(0, cursorPos)
        .replace(/,/g, '').length
      nextDraft = formatRawNumberWithCommas(raw, commaCurrency)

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
    if (!Number.isFinite(parsed) || stripped === '') {
      setDraft(formatDisplay(value))
      return
    }
    const clamped = clampValue(parsed)
    onCommit(clamped)
    setDraft(formatDisplay(clamped))
  }

  return (
    <div className="space-y-1.5">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <Label htmlFor={id} className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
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
          disabled={disabled}
          inputMode={integerOnly ? 'numeric' : 'decimal'}
          value={draft}
          onFocus={() => setIsFocused(true)}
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
    </div>
  )
}

interface TenureFieldProps {
  id: string
  label: string
  tenureMonths: number
  unit: TenureUnit
  disabled?: boolean
  onUnitChange: (unit: TenureUnit) => void
  onChangeMonths: (months: number) => void
}

function TenureField({
  id,
  label,
  tenureMonths,
  unit,
  disabled = false,
  onUnitChange,
  onChangeMonths,
}: TenureFieldProps) {
  const displayValue =
    unit === 'years'
      ? Number((tenureMonths / 12).toFixed(2))
      : tenureMonths

  return (
    <NumericField
      id={id}
      label={label}
      value={displayValue}
      min={unit === 'years' ? 0.5 : 1}
      max={unit === 'years' ? 40 : 480}
      integerOnly={unit === 'months'}
      disabled={disabled}
      onCommit={(val) => {
        const months =
          unit === 'years' ? Math.max(1, Math.round(val * 12)) : Math.max(1, val)
        onChangeMonths(months)
      }}
      headerAction={
        <Tabs
          value={unit}
          onValueChange={(v) => onUnitChange(v as TenureUnit)}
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
  )
}

export function InputPanel({ scenario, onChange }: InputPanelProps) {
  const uid = useId()
  const [loanUnit, setLoanUnit] = useState<TenureUnit>('years')
  const [invUnit, setInvUnit] = useState<TenureUnit>('years')
  const [matchLoan, setMatchLoan] = useState(
    () => scenario.investment.amount === scenario.loan.amount,
  )
  const [matchLoanTenure, setMatchLoanTenure] = useState(
    () => scenario.investment.tenureMonths === scenario.loan.tenureMonths,
  )
  const symbol = getCurrencySymbol(scenario.currency)

  useEffect(() => {
    if (matchLoan && scenario.investment.amount !== scenario.loan.amount) {
      setMatchLoan(false)
    }
  }, [matchLoan, scenario.investment.amount, scenario.loan.amount])

  useEffect(() => {
    if (
      matchLoanTenure &&
      scenario.investment.tenureMonths !== scenario.loan.tenureMonths
    ) {
      setMatchLoanTenure(false)
    }
  }, [
    matchLoanTenure,
    scenario.investment.tenureMonths,
    scenario.loan.tenureMonths,
  ])

  const updateLoan = (patch: Partial<ScenarioData['loan']>) => {
    const nextLoan = { ...scenario.loan, ...patch }
    const nextInvestment = {
      ...scenario.investment,
      ...(matchLoan && patch.amount !== undefined
        ? { amount: patch.amount }
        : {}),
      ...(matchLoanTenure && patch.tenureMonths !== undefined
        ? { tenureMonths: patch.tenureMonths }
        : {}),
    }
    onChange({
      ...scenario,
      loan: nextLoan,
      investment: nextInvestment,
    })
  }

  const updateInvestment = (patch: Partial<ScenarioData['investment']>) => {
    onChange({
      ...scenario,
      investment: { ...scenario.investment, ...patch },
    })
  }

  const handleMatchLoanChange = (checked: boolean) => {
    setMatchLoan(checked)
    if (checked && scenario.investment.amount !== scenario.loan.amount) {
      updateInvestment({ amount: scenario.loan.amount })
    }
  }

  const handleMatchLoanTenureChange = (checked: boolean) => {
    setMatchLoanTenure(checked)
    if (
      checked &&
      scenario.investment.tenureMonths !== scenario.loan.tenureMonths
    ) {
      updateInvestment({ tenureMonths: scenario.loan.tenureMonths })
    }
  }

  return (
    <section aria-label="Calculator parameters" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/60 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">
            Scenario Parameters
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Configure your car loan and investment assumptions side by side.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Currency
          </span>
          <Tabs
            value={scenario.currency}
            onValueChange={(value) =>
              onChange({ ...scenario, currency: value as CurrencyCode })
            }
          >
            <TabsList className="h-8">
              <TabsTrigger value="INR" className="px-2.5 text-xs font-medium">
                ₹ INR
              </TabsTrigger>
              <TabsTrigger value="USD" className="px-2.5 text-xs font-medium">
                $ USD
              </TabsTrigger>
              <TabsTrigger value="EUR" className="px-2.5 text-xs font-medium">
                € EUR
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="border-t-2 border-t-rose-500/70 shadow-xs">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Landmark className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">Car Loan Details</CardTitle>
                <CardDescription className="text-xs">
                  Reducing-balance EMI, interest rate, and upfront fee.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="grid gap-4 sm:grid-cols-2">
            <NumericField
              id={`${uid}-loan-amount`}
              label="Loan Amount"
              value={scenario.loan.amount}
              prefix={symbol}
              commaCurrency={scenario.currency}
              onCommit={(amount) => updateLoan({ amount })}
            />
            <TenureField
              id={`${uid}-loan-tenure`}
              label="Loan Tenure"
              tenureMonths={scenario.loan.tenureMonths}
              unit={loanUnit}
              onUnitChange={setLoanUnit}
              onChangeMonths={(tenureMonths) => updateLoan({ tenureMonths })}
            />
            <NumericField
              id={`${uid}-loan-rate`}
              label="Interest Rate (p.a.)"
              value={scenario.loan.interestRate}
              suffix="%"
              max={50}
              onCommit={(interestRate) => updateLoan({ interestRate })}
            />
            <NumericField
              id={`${uid}-loan-fee`}
              label="Processing Fee"
              value={scenario.loan.processingFee}
              prefix={symbol}
              commaCurrency={scenario.currency}
              onCommit={(processingFee) => updateLoan({ processingFee })}
            />
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-emerald-500/70 shadow-xs">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="size-4" />
                </div>
                <div>
                  <CardTitle className="text-base">Investment Details</CardTitle>
                  <CardDescription className="text-xs">
                    Lump-sum parked cash compounded monthly.
                  </CardDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-2.5 py-1.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Link2 className="size-3" />
                  Sync
                </span>
                <div className="flex items-center gap-1.5">
                  <Switch
                    id={`${uid}-match-loan`}
                    size="sm"
                    checked={matchLoan}
                    onCheckedChange={handleMatchLoanChange}
                  />
                  <Label
                    htmlFor={`${uid}-match-loan`}
                    className="cursor-pointer text-xs font-medium"
                  >
                    Amount
                  </Label>
                </div>
                <div className="flex items-center gap-1.5">
                  <Switch
                    id={`${uid}-match-loan-tenure`}
                    size="sm"
                    checked={matchLoanTenure}
                    onCheckedChange={handleMatchLoanTenureChange}
                  />
                  <Label
                    htmlFor={`${uid}-match-loan-tenure`}
                    className="cursor-pointer text-xs font-medium"
                  >
                    Tenure
                  </Label>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <NumericField
                id={`${uid}-inv-amount`}
                label="Investment Amount"
                value={scenario.investment.amount}
                prefix={symbol}
                commaCurrency={scenario.currency}
                disabled={matchLoan}
                onCommit={(amount) => updateInvestment({ amount })}
              />
              <TenureField
                id={`${uid}-inv-tenure`}
                label="Investment Tenure"
                tenureMonths={scenario.investment.tenureMonths}
                unit={invUnit}
                disabled={matchLoanTenure}
                onUnitChange={setInvUnit}
                onChangeMonths={(tenureMonths) =>
                  updateInvestment({ tenureMonths })
                }
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <NumericField
                id={`${uid}-inv-rate`}
                label="Expected Return (p.a.)"
                value={scenario.investment.returnRate}
                suffix="%"
                max={50}
                onCommit={(returnRate) => updateInvestment({ returnRate })}
              />

              <div className="space-y-1.5">
                <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                  <Sparkles className="size-3" />
                  Quick Presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RETURN_PRESETS.map((preset) => {
                    const isActive =
                      scenario.investment.returnRate === preset.rate
                    return (
                      <Button
                        key={preset.label}
                        type="button"
                        variant={isActive ? 'default' : 'outline'}
                        size="xs"
                        className="h-8 px-2.5 text-xs"
                        onClick={() =>
                          updateInvestment({ returnRate: preset.rate })
                        }
                      >
                        {preset.label}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
