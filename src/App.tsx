import { useMemo, useState } from 'react'
import { Scale } from 'lucide-react'
import { ComparisonHeroCard } from '@/components/ComparisonHeroCard'
import { InvestmentForm } from '@/components/InvestmentForm'
import { LoanForm } from '@/components/LoanForm'
import { ThemeToggle } from '@/components/ThemeToggle'
import { UnifiedBreakdown } from '@/components/UnifiedBreakdown'
import { calculateComparison } from '@/lib/comparisonCalculator'
import { calculatePortfolioSummary } from '@/lib/investmentCalculator'
import {
  loadInvestmentPlan,
  resetInvestmentPlan,
  saveInvestmentPlan,
  type InvestmentPlan,
} from '@/lib/investmentStorage'
import { calculateLoanSummary } from '@/lib/loanCalculator'
import {
  loadLoanInputs,
  resetLoanInputs,
  saveLoanInputs,
  type LoanInputs,
} from '@/lib/loanStorage'

export function App() {
  const [inputs, setInputs] = useState<LoanInputs>(() => loadLoanInputs())
  const [plan, setPlan] = useState<InvestmentPlan>(() => loadInvestmentPlan())

  const loanSummary = useMemo(() => calculateLoanSummary(inputs), [inputs])
  const syncedPlan = useMemo(
    () => ({ ...plan, tenureMonths: inputs.tenureMonths }),
    [plan, inputs.tenureMonths],
  )
  const portfolioSummary = useMemo(
    () => calculatePortfolioSummary(syncedPlan),
    [syncedPlan],
  )
  const comparison = useMemo(
    () =>
      calculateComparison(inputs, loanSummary, syncedPlan, portfolioSummary),
    [inputs, loanSummary, syncedPlan, portfolioSummary],
  )

  const handleLoanChange = (next: LoanInputs) => {
    setInputs(next)
    saveLoanInputs(next)
  }

  const handleLoanReset = () => {
    setInputs(resetLoanInputs())
  }

  const handlePlanChange = (next: InvestmentPlan) => {
    setPlan(next)
    saveInvestmentPlan(next)
  }

  const handlePlanReset = () => {
    setPlan(resetInvestmentPlan())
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
                Cash vs. Loan &amp; Investment
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Compare paying cash vs. taking a loan and investing across FD,
                Bonds, SIP &amp; MF.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-3 px-3 py-3 sm:space-y-4 sm:px-6 sm:py-5">
        <ComparisonHeroCard
          comparison={comparison}
          loanSummary={loanSummary}
          lumpSumAllocated={portfolioSummary.lumpSumAllocated}
          monthlySipTotal={portfolioSummary.monthlySipTotal}
        />

        <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
          <div className="space-y-3 sm:space-y-4 lg:col-span-5">
            <LoanForm
              inputs={inputs}
              onChange={handleLoanChange}
              onReset={handleLoanReset}
            />
            <InvestmentForm
              plan={syncedPlan}
              onChange={handlePlanChange}
              onReset={handlePlanReset}
            />
          </div>

          <div className="lg:col-span-7">
            <UnifiedBreakdown
              comparison={comparison}
              loanSummary={loanSummary}
              portfolio={portfolioSummary}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
