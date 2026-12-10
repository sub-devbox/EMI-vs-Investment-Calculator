import { useEffect, useId, useRef, useState } from 'react'
import { Landmark, TrendingUp } from 'lucide-react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  step?: string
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

      // Restore cursor position relative to non-comma characters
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
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-sm font-medium">
          {label}
        </Label>
        {headerAction}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-sm text-muted-foreground">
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
          className={`${prefix ? 'pl-8' : ''} ${suffix ? 'pr-8' : ''} tabular-nums`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 text-sm text-muted-foreground">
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
          <TabsList className="h-7">
            <TabsTrigger value="years" className="h-5 px-2 text-xs">
              Years
            </TabsTrigger>
            <TabsTrigger value="months" className="h-5 px-2 text-xs">
              Months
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Parameters</h2>
          <p className="text-sm text-muted-foreground">
            Adjust loan terms and investment expectations to compare outcomes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor={`${uid}-currency`} className="text-sm text-muted-foreground">
            Currency
          </Label>
          <Select
            value={scenario.currency}
            onValueChange={(value) =>
              onChange({ ...scenario, currency: value as CurrencyCode })
            }
          >
            <SelectTrigger id={`${uid}-currency`} className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">₹ INR</SelectItem>
              <SelectItem value="USD">$ USD</SelectItem>
              <SelectItem value="EUR">€ EUR</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Landmark className="size-4 text-muted-foreground" />
              Car Loan Details
            </CardTitle>
            <CardDescription>
              Reducing-balance EMI, interest rate, and upfront fee.
            </CardDescription>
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

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="size-4 text-muted-foreground" />
              Investment Details
            </CardTitle>
            <CardDescription>
              Lump-sum parked cash compounded monthly over the tenure.
            </CardDescription>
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
                headerAction={
                  <div className="flex items-center gap-1.5">
                    <Switch
                      id={`${uid}-match-loan`}
                      size="sm"
                      checked={matchLoan}
                      onCheckedChange={handleMatchLoanChange}
                    />
                    <Label
                      htmlFor={`${uid}-match-loan`}
                      className="cursor-pointer text-xs font-normal text-muted-foreground"
                    >
                      Match Loan
                    </Label>
                  </div>
                }
              />
              <div className="space-y-2">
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
                <div className="flex items-center gap-1.5">
                  <Switch
                    id={`${uid}-match-loan-tenure`}
                    size="sm"
                    checked={matchLoanTenure}
                    onCheckedChange={handleMatchLoanTenureChange}
                  />
                  <Label
                    htmlFor={`${uid}-match-loan-tenure`}
                    className="cursor-pointer text-xs font-normal text-muted-foreground"
                  >
                    Match Loan Tenure
                  </Label>
                </div>
              </div>
            </div>

            <NumericField
              id={`${uid}-inv-rate`}
              label="Expected Return (p.a.)"
              value={scenario.investment.returnRate}
              suffix="%"
              max={50}
              onCommit={(returnRate) => updateInvestment({ returnRate })}
            />

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs text-muted-foreground">Presets:</span>
              {RETURN_PRESETS.map((preset) => {
                const isActive = scenario.investment.returnRate === preset.rate
                return (
                  <Button
                    key={preset.label}
                    type="button"
                    variant={isActive ? 'default' : 'outline'}
                    size="xs"
                    onClick={() => updateInvestment({ returnRate: preset.rate })}
                  >
                    {preset.label}
                  </Button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
