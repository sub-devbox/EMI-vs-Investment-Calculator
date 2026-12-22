import { useMemo, useState } from 'react'
import { Scale } from 'lucide-react'
import { LoanBreakdown } from '@/components/LoanBreakdown'
import { LoanForm } from '@/components/LoanForm'
import { LoanHeroCard } from '@/components/LoanHeroCard'
import { ThemeToggle } from '@/components/ThemeToggle'
import { calculateLoanSummary } from '@/lib/loanCalculator'
import {
  loadLoanInputs,
  resetLoanInputs,
  saveLoanInputs,
  type LoanInputs,
} from '@/lib/loanStorage'

export function App() {
  const [inputs, setInputs] = useState<LoanInputs>(() => loadLoanInputs())
  const summary = useMemo(() => calculateLoanSummary(inputs), [inputs])

  const handleChange = (next: LoanInputs) => {
    setInputs(next)
    saveLoanInputs(next)
  }

  const handleReset = () => {
    setInputs(resetLoanInputs())
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b bg-card/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Scale className="size-4" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight sm:text-lg">
                Loan &amp; EMI Calculator
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Purchase &amp; loan EMI breakdown saved locally.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-5">
        <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 sm:space-y-4 lg:col-span-5">
            <LoanHeroCard
              summary={summary}
              tenureMonths={inputs.tenureMonths}
              interestRate={inputs.interestRate}
            />
            <LoanForm
              inputs={inputs}
              onChange={handleChange}
              onReset={handleReset}
            />
          </div>

          <div className="lg:col-span-7">
            <LoanBreakdown summary={summary} />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
