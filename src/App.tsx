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
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Scale className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">
                Cash vs. Loan &amp; Investment Calculator
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Purchase &amp; loan EMI breakdown with local storage.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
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

        <LoanBreakdown summary={summary} />
      </main>
    </div>
  )
}

export default App
