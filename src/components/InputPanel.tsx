import { useId, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Landmark,
  Link2,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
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
import { type InvestmentMode, type TaxMode } from '@/lib/calculator'
import {
  formatCurrency,
  formatRawNumberWithCommas,
  formatWithCommas,
  getCurrencySymbol,
} from '@/lib/format'
import type { ScenarioData } from '@/lib/scenarioJson'

interface InputPanelProps {
  scenario: ScenarioData
  onChange: (next: ScenarioData) => void
}

type TenureUnit = 'years' | 'months'

const RETURN_PRESETS = [
  { label: 'FD 7%', rate: 7, taxMode: 'fd_annual' as TaxMode, taxRate: 30 },
  { label: 'Debt 9%', rate: 9, taxMode: 'debt_redemption' as TaxMode, taxRate: 30 },
  { label: 'Mutual Fund 12%', rate: 12, taxMode: 'equity_auto' as TaxMode, taxRate: 12.5 },
  { label: 'Stocks 15%', rate: 15, taxMode: 'equity_auto' as TaxMode, taxRate: 12.5 },
] as const

const TAX_MODE_LABELS: Record<TaxMode, string> = {
  none: 'No Tax (0%)',
  equity_auto: 'Equity / MF (Auto STCG/LTCG)',
  equity_ltcg: 'Equity / MF (Auto STCG/LTCG)',
  equity_stcg: 'Equity STCG (20%)',
  fd_annual: 'FD (Annual Tax Drag)',
  debt_redemption: 'Debt MF (Redemption Tax)',
  debt_slab: 'FD (Annual Tax Drag)',
  custom: 'Custom Tax Rate',
}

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
  disabled?: boolean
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
  disabled = false,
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
    if (!Number.isFinite(parsed) || stripped === '') {
      return
    }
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
          disabled={disabled}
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
      min={unit === 'years' ? 0.08 : 1}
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

function getFinancedAmount(loan: ScenarioData['loan']): number {
  const dp = Math.min(80, Math.max(0, loan.downPaymentPercent))
  return Math.round(loan.amount * (1 - dp / 100))
}

export function InputPanel({ scenario, onChange }: InputPanelProps) {
  const uid = useId()
  const [loanUnit, setLoanUnit] = useState<TenureUnit>('years')
  const [invUnit, setInvUnit] = useState<TenureUnit>('years')
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [syncAmountPref, setSyncAmountPref] = useState(true)
  const [syncTenurePref, setSyncTenurePref] = useState(true)

  const financedAmount = getFinancedAmount(scenario.loan)
  const isAmountSynced =
    syncAmountPref && scenario.investment.amount === financedAmount
  const isTenureSynced =
    syncTenurePref &&
    scenario.investment.tenureMonths === scenario.loan.tenureMonths
  const symbol = getCurrencySymbol()

  const updateLoan = (patch: Partial<ScenarioData['loan']>) => {
    const nextLoan = { ...scenario.loan, ...patch }
    if (
      nextLoan.foreclosureMonth !== null &&
      nextLoan.foreclosureMonth >= nextLoan.tenureMonths
    ) {
      nextLoan.foreclosureMonth = Math.max(1, nextLoan.tenureMonths - 1)
    }
    const nextFinanced = getFinancedAmount(nextLoan)
    const nextInvestment = {
      ...scenario.investment,
      ...(isAmountSynced ? { amount: nextFinanced } : {}),
      ...(isTenureSynced ? { tenureMonths: nextLoan.tenureMonths } : {}),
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
    setSyncAmountPref(checked)
    if (checked && scenario.investment.amount !== financedAmount) {
      updateInvestment({ amount: financedAmount })
    }
  }

  const handleMatchLoanTenureChange = (checked: boolean) => {
    setSyncTenurePref(checked)
    if (
      checked &&
      scenario.investment.tenureMonths !== scenario.loan.tenureMonths
    ) {
      updateInvestment({ tenureMonths: scenario.loan.tenureMonths })
    }
  }

  const effectiveFee =
    scenario.loan.processingFee * (scenario.loan.feeGstEnabled ? 1.18 : 1)
  const foreclosureActive = scenario.loan.foreclosureMonth !== null
  const liquidityActive = scenario.loan.initialCapital !== null
  const invMode =
    scenario.investment.mode === 'sip' ? 'lumpsum' : scenario.investment.mode
  const showSip = invMode === 'hybrid'

  const activeAdvancedCount = [
    foreclosureActive,
    liquidityActive,
    invMode !== 'lumpsum',
    !scenario.loan.feeGstEnabled,
  ].filter(Boolean).length

  return (
    <section aria-label="Calculator parameters" className="space-y-4">
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="border-t-2 border-t-rose-500/70 shadow-xs">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <Landmark className="size-4" />
              </div>
              <div>
                <CardTitle className="text-base">
                  Purchase &amp; Loan
                </CardTitle>
                <CardDescription className="text-xs">
                  Purchase price, down payment, tenure, and interest rate.
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <NumericField
                id={`${uid}-loan-amount`}
                label="Purchase Price"
                value={scenario.loan.amount}
                prefix={symbol}
                useCommas
                helperText={
                  scenario.loan.downPaymentPercent > 0
                    ? `Loan amount: ${formatCurrency(financedAmount)}`
                    : undefined
                }
                onCommit={(amount) => updateLoan({ amount })}
              />
              <NumericField
                id={`${uid}-down-payment`}
                label="Down Payment"
                value={scenario.loan.downPaymentPercent}
                suffix="%"
                max={80}
                helperText={
                  scenario.loan.downPaymentPercent > 0
                    ? `Upfront cash: ${formatCurrency(scenario.loan.amount - financedAmount)}`
                    : '0% (fully financed)'
                }
                onCommit={(downPaymentPercent) =>
                  updateLoan({ downPaymentPercent })
                }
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
            </div>

            <NumericField
              id={`${uid}-loan-fee`}
              label="Processing Fee"
              value={scenario.loan.processingFee}
              prefix={symbol}
              useCommas
              helperText={
                scenario.loan.feeGstEnabled && scenario.loan.processingFee > 0
                  ? `Includes 18% GST: ${formatCurrency(effectiveFee)}`
                  : undefined
              }
              onCommit={(processingFee) => updateLoan({ processingFee })}
            />
          </CardContent>
        </Card>

        <Card className="border-t-2 border-t-emerald-500/70 shadow-xs">
          <CardHeader className="pb-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="size-4" />
                </div>
                <div>
                  <CardTitle className="text-base">Investment</CardTitle>
                  <CardDescription className="text-xs">
                    Expected returns and tax on retained capital.
                  </CardDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-2.5 py-1.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <Link2 className="size-3" />
                  Match Loan
                </span>
                <div className="flex items-center gap-1.5">
                  <Switch
                    id={`${uid}-match-loan`}
                    size="sm"
                    checked={isAmountSynced}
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
                    checked={isTenureSynced}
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
                label={
                  invMode === 'hybrid'
                    ? 'Initial Lump Sum'
                    : 'Investment Amount'
                }
                value={scenario.investment.amount}
                prefix={symbol}
                useCommas
                disabled={isAmountSynced}
                onCommit={(amount) => {
                  setSyncAmountPref(false)
                  updateInvestment({ amount })
                }}
              />
              {showSip && (
                <NumericField
                  id={`${uid}-inv-sip`}
                  label="Monthly SIP Amount"
                  value={scenario.investment.sipAmount}
                  prefix={symbol}
                  useCommas
                  helperText={`Total SIP: ${formatCurrency(scenario.investment.sipAmount * scenario.investment.tenureMonths)}`}
                  onCommit={(sipAmount) => updateInvestment({ sipAmount })}
                />
              )}
              <TenureField
                id={`${uid}-inv-tenure`}
                label="Investment Tenure"
                tenureMonths={scenario.investment.tenureMonths}
                unit={invUnit}
                disabled={isTenureSynced}
                onUnitChange={setInvUnit}
                onChangeMonths={(tenureMonths) => {
                  setSyncTenurePref(false)
                  updateInvestment({ tenureMonths })
                }}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
              <NumericField
                id={`${uid}-inv-rate`}
                label="Expected Return (p.a.)"
                value={scenario.investment.returnRate}
                suffix="%"
                max={50}
                onCommit={(returnRate) => updateInvestment({ returnRate })}
              />

              <div className="space-y-1.5">
                <span className="flex items-center gap-1 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <Sparkles className="size-3" />
                  Quick Presets
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RETURN_PRESETS.map((preset) => {
                    const isActive =
                      scenario.investment.returnRate === preset.rate &&
                      scenario.investment.taxMode === preset.taxMode
                    return (
                      <Button
                        key={preset.label}
                        type="button"
                        variant={isActive ? 'default' : 'outline'}
                        size="xs"
                        className="h-8 px-2.5 text-xs"
                        onClick={() =>
                          updateInvestment({
                            returnRate: preset.rate,
                            taxMode: preset.taxMode,
                            taxRate: preset.taxRate,
                          })
                        }
                      >
                        {preset.label}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor={`${uid}-tax-mode`}
                className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
              >
                Tax Treatment
              </Label>
              <Select
                value={scenario.investment.taxMode}
                onValueChange={(value) => {
                  const taxMode = value as TaxMode
                  const defaultRate =
                    taxMode === 'none'
                      ? 0
                      : taxMode === 'equity_auto' || taxMode === 'equity_ltcg'
                        ? 12.5
                        : taxMode === 'equity_stcg'
                          ? 20
                          : taxMode === 'fd_annual' ||
                              taxMode === 'debt_redemption' ||
                              taxMode === 'debt_slab'
                            ? 30
                            : scenario.investment.taxRate
                  updateInvestment({ taxMode, taxRate: defaultRate })
                }}
              >
                <SelectTrigger id={`${uid}-tax-mode`} className="h-10 w-full">
                  <SelectValue>
                    {TAX_MODE_LABELS[scenario.investment.taxMode]}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Tax (0%)</SelectItem>
                  <SelectItem value="equity_auto">
                    Equity / MF (Auto STCG/LTCG)
                  </SelectItem>
                  <SelectItem value="equity_stcg">Equity STCG (20%)</SelectItem>
                  <SelectItem value="fd_annual">
                    FD (Annual Tax Drag)
                  </SelectItem>
                  <SelectItem value="debt_redemption">
                    Debt MF (Redemption Tax)
                  </SelectItem>
                  <SelectItem value="custom">Custom Tax Rate</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>
      </div>

      <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
        <Card className="bg-card/60">
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              <span className="text-sm font-medium">Advanced Options</span>
              {activeAdvancedCount > 0 && (
                <Badge variant="secondary" className="text-[11px]">
                  {activeAdvancedCount} active
                </Badge>
              )}
            </div>
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                />
              }
            >
              {advancedOpen ? (
                <>
                  Hide
                  <ChevronUp className="size-4" />
                </>
              ) : (
                <>
                  Customize
                  <ChevronDown className="size-4" />
                </>
              )}
            </CollapsibleTrigger>
          </div>

          <CollapsibleContent>
            <CardContent className="grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor={`${uid}-fee-gst`}
                    className="cursor-pointer text-xs font-medium"
                  >
                    18% GST on Fees
                  </Label>
                  <Switch
                    id={`${uid}-fee-gst`}
                    size="sm"
                    checked={scenario.loan.feeGstEnabled}
                    onCheckedChange={(feeGstEnabled) =>
                      updateLoan({ feeGstEnabled })
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor={`${uid}-foreclose-toggle`}
                    className="cursor-pointer text-xs font-medium"
                  >
                    Early Foreclosure
                  </Label>
                  <Switch
                    id={`${uid}-foreclose-toggle`}
                    size="sm"
                    disabled={scenario.loan.tenureMonths <= 1}
                    checked={foreclosureActive}
                    onCheckedChange={(checked) =>
                      updateLoan({
                        foreclosureMonth: checked
                          ? Math.max(
                              1,
                              Math.min(24, scenario.loan.tenureMonths - 1),
                            )
                          : null,
                      })
                    }
                  />
                </div>
                {foreclosureActive && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <NumericField
                      id={`${uid}-foreclose-month`}
                      label="Month"
                      value={scenario.loan.foreclosureMonth ?? 1}
                      min={1}
                      max={Math.max(1, scenario.loan.tenureMonths - 1)}
                      integerOnly
                      onCommit={(foreclosureMonth) =>
                        updateLoan({ foreclosureMonth })
                      }
                    />
                    <NumericField
                      id={`${uid}-foreclose-penalty`}
                      label="Penalty"
                      value={scenario.loan.foreclosurePenaltyPercent}
                      suffix="%"
                      max={10}
                      onCommit={(foreclosurePenaltyPercent) =>
                        updateLoan({ foreclosurePenaltyPercent })
                      }
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor={`${uid}-liquidity-toggle`}
                    className="cursor-pointer text-xs font-medium"
                  >
                    Safety Buffer Check
                  </Label>
                  <Switch
                    id={`${uid}-liquidity-toggle`}
                    size="sm"
                    checked={liquidityActive}
                    onCheckedChange={(checked) =>
                      updateLoan({
                        initialCapital: checked
                          ? Math.round(scenario.loan.amount * 1.2)
                          : null,
                        liquidityBuffer: checked
                          ? Math.round(scenario.loan.amount * 0.3)
                          : 0,
                      })
                    }
                  />
                </div>
                {liquidityActive ? (
                  <div className="grid grid-cols-2 gap-2">
                    <NumericField
                      id={`${uid}-initial-capital`}
                      label="Total Cash"
                      value={
                        scenario.loan.initialCapital ?? scenario.loan.amount
                      }
                      prefix={symbol}
                      useCommas
                      onCommit={(initialCapital) =>
                        updateLoan({ initialCapital })
                      }
                    />
                    <NumericField
                      id={`${uid}-liquidity-buffer`}
                      label="Min. Reserve"
                      value={scenario.loan.liquidityBuffer}
                      prefix={symbol}
                      useCommas
                      onCommit={(liquidityBuffer) =>
                        updateLoan({ liquidityBuffer })
                      }
                    />
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Warn if paying cash upfront drops your savings below a
                    minimum safety reserve.
                  </p>
                )}
              </div>

              <div className="space-y-3 rounded-lg border bg-muted/20 p-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    Investment Plan
                  </Label>
                  <Tabs
                    value={invMode}
                    onValueChange={(value) => {
                      const nextMode = value as InvestmentMode
                      const nextSip =
                        nextMode === 'hybrid' &&
                        scenario.investment.sipAmount === 0
                          ? 10_000
                          : scenario.investment.sipAmount
                      updateInvestment({ mode: nextMode, sipAmount: nextSip })
                    }}
                  >
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="lumpsum">Lump Sum</TabsTrigger>
                      <TabsTrigger value="hybrid">Lump Sum + SIP</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {(scenario.investment.taxMode === 'fd_annual' ||
                  scenario.investment.taxMode === 'debt_redemption' ||
                  scenario.investment.taxMode === 'debt_slab' ||
                  scenario.investment.taxMode === 'custom') && (
                  <NumericField
                    id={`${uid}-tax-rate`}
                    label="Tax Slab / Rate"
                    value={scenario.investment.taxRate}
                    suffix="%"
                    max={50}
                    onCommit={(taxRate) => updateInvestment({ taxRate })}
                  />
                )}

                {(scenario.investment.taxMode === 'equity_auto' ||
                  scenario.investment.taxMode === 'equity_ltcg') && (
                  <NumericField
                    id={`${uid}-ltcg-exemption`}
                    label="LTCG Exemption (>12m)"
                    value={scenario.investment.ltcgExemption}
                    prefix={symbol}
                    useCommas
                    onCommit={(ltcgExemption) =>
                      updateInvestment({ ltcgExemption })
                    }
                  />
                )}
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </section>
  )
}
