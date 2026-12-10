import { useMemo, useState } from 'react'
import { Car } from 'lucide-react'
import { ComparisonCharts } from '@/components/ComparisonCharts'
import { InputPanel } from '@/components/InputPanel'
import { ResultsSummary } from '@/components/ResultsSummary'
import { ScenarioActions } from '@/components/ScenarioActions'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Separator } from '@/components/ui/separator'
import { TooltipProvider } from '@/components/ui/tooltip'
import { compareOptions } from '@/lib/calculator'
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
                <Car className="size-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                  Car Cash vs. Loan &amp; Investment Calculator
                </h1>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Compare paying cash upfront vs. taking an EMI loan and
                  investing your parked cash.
                </p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
          <ScenarioActions
            scenario={scenario}
            onImport={setScenario}
            onReset={() => setScenario(DEFAULT_SCENARIO)}
          />

          <InputPanel scenario={scenario} onChange={setScenario} />

          <Separator />

          <ResultsSummary result={comparison} currency={scenario.currency} />

          <ComparisonCharts
            result={comparison}
            currency={scenario.currency}
          />
        </main>
      </div>
    </TooltipProvider>
  )
}

export default App
