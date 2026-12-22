import { useMemo, useState } from 'react'
import { Scale } from 'lucide-react'
import { ComparisonCharts } from '@/components/ComparisonCharts'
import { InputPanel } from '@/components/InputPanel'
import { ResultsSummary } from '@/components/ResultsSummary'
import { ScenarioActions } from '@/components/ScenarioActions'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Separator } from '@/components/ui/separator'
import { TooltipProvider } from '@/components/ui/tooltip'
import { compareOptions } from '@/lib/calculator'
import { formatCurrency } from '@/lib/format'
import { DEFAULT_SCENARIO, type ScenarioData } from '@/lib/scenarioJson'

export function App() {
  const [scenario, setScenario] = useState<ScenarioData>(DEFAULT_SCENARIO)

  const comparison = useMemo(
    () => compareOptions(scenario.loan, scenario.investment),
    [scenario.loan, scenario.investment],
  )

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground">
        <header className="border-b bg-card/60 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Scale className="size-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                  Cash vs. Loan &amp; Investment Calculator
                </h1>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Compare buying outright with cash vs. financing any major
                  purchase and investing retained capital.
                </p>
              </div>
            </div>
            <div className="print:hidden">
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
          <ScenarioActions
            scenario={scenario}
            comparison={comparison}
            onImport={setScenario}
            onReset={() => setScenario(DEFAULT_SCENARIO)}
          />

          <div className="print:hidden">
            <InputPanel scenario={scenario} onChange={setScenario} />
          </div>

          <section
            aria-label="Report parameters summary"
            className="hidden rounded-lg border p-4 print:grid print:grid-cols-2 print:gap-4"
          >
            <div>
              <h2 className="text-sm font-semibold">Purchase &amp; Loan Parameters</h2>
              <dl className="mt-1.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Purchase Price</dt>
                  <dd className="font-medium tabular-nums">
                    {formatCurrency(scenario.loan.amount)}
                  </dd>
                </div>
                {scenario.loan.downPaymentPercent > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Down Payment</dt>
                    <dd className="font-medium tabular-nums">
                      {scenario.loan.downPaymentPercent}% (
                      {formatCurrency(comparison.loan.downPayment)})
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tenure</dt>
                  <dd className="font-medium tabular-nums">
                    {scenario.loan.tenureMonths} months (
                    {(scenario.loan.tenureMonths / 12).toFixed(1)} yrs)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Interest Rate</dt>
                  <dd className="font-medium tabular-nums">
                    {scenario.loan.interestRate}% p.a.
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Processing Fee</dt>
                  <dd className="font-medium tabular-nums">
                    {formatCurrency(comparison.loan.effectiveFee)}
                    {scenario.loan.feeGstEnabled ? ' (incl. GST)' : ''}
                  </dd>
                </div>
                {scenario.loan.foreclosureMonth !== null && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Early Foreclosure</dt>
                    <dd className="font-medium tabular-nums">
                      Month {scenario.loan.foreclosureMonth} (
                      {scenario.loan.foreclosurePenaltyPercent}% penalty)
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div>
              <h2 className="text-sm font-semibold">Investment Parameters</h2>
              <dl className="mt-1.5 space-y-1 text-xs">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Investment Plan</dt>
                  <dd className="font-medium">
                    {scenario.investment.mode === 'sip'
                      ? 'Monthly SIP'
                      : scenario.investment.mode === 'hybrid'
                        ? 'Hybrid (Lump Sum + SIP)'
                        : 'Lump Sum'}
                  </dd>
                </div>
                {scenario.investment.mode !== 'sip' && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Lump-Sum Amount</dt>
                    <dd className="font-medium tabular-nums">
                      {formatCurrency(scenario.investment.amount)}
                    </dd>
                  </div>
                )}
                {scenario.investment.mode !== 'lumpsum' && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Monthly SIP</dt>
                    <dd className="font-medium tabular-nums">
                      {formatCurrency(scenario.investment.sipAmount)}/mo
                    </dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Tenure</dt>
                  <dd className="font-medium tabular-nums">
                    {scenario.investment.tenureMonths} months (
                    {(scenario.investment.tenureMonths / 12).toFixed(1)} yrs)
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Expected Return</dt>
                  <dd className="font-medium tabular-nums">
                    {scenario.investment.returnRate}% p.a.
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Currency</dt>
                  <dd className="font-medium">{scenario.currency}</dd>
                </div>
              </dl>
            </div>
          </section>

          <Separator className="print:hidden" />

          <ResultsSummary
            result={comparison}
            investmentLumpSum={
              scenario.investment.mode === 'sip'
                ? 0
                : scenario.investment.amount
            }
            investmentSip={
              scenario.investment.mode === 'lumpsum'
                ? 0
                : scenario.investment.sipAmount
            }
          />

          <ComparisonCharts result={comparison} />
        </main>
      </div>
    </TooltipProvider>
  )
}

export default App
