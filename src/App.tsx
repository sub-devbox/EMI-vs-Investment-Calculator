import { useMemo, useState } from 'react'
import { Scale } from 'lucide-react'
import { InvestmentBreakdown } from '@/components/InvestmentBreakdown'
import { InvestmentForm } from '@/components/InvestmentForm'
import { InvestmentHeroCard } from '@/components/InvestmentHeroCard'
import { LoanBreakdown } from '@/components/LoanBreakdown'
import { LoanForm } from '@/components/LoanForm'
import { LoanHeroCard } from '@/components/LoanHeroCard'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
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
  const portfolioSummary = useMemo(
    () => calculatePortfolioSummary(plan),
    [plan],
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
                Loan &amp; Investment Planner
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Loan EMI breakdown and multi-bucket investment plan.
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 py-3 sm:px-6 sm:py-5">
        <Tabs defaultValue="loan" className="space-y-3 sm:space-y-4">
          <TabsList className="grid w-full grid-cols-2 sm:w-fit">
            <TabsTrigger value="loan">Loan &amp; EMI</TabsTrigger>
            <TabsTrigger value="investment">Investment Plan</TabsTrigger>
          </TabsList>

          <TabsContent value="loan" className="mt-0">
            <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
              <div className="space-y-3 sm:space-y-4 lg:col-span-5">
                <LoanHeroCard
                  summary={loanSummary}
                  tenureMonths={inputs.tenureMonths}
                  interestRate={inputs.interestRate}
                />
                <LoanForm
                  inputs={inputs}
                  onChange={handleLoanChange}
                  onReset={handleLoanReset}
                />
              </div>

              <div className="lg:col-span-7">
                <LoanBreakdown summary={loanSummary} />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="investment" className="mt-0">
            <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
              <div className="space-y-3 sm:space-y-4 lg:col-span-5">
                <InvestmentHeroCard
                  summary={portfolioSummary}
                  tenureMonths={plan.tenureMonths}
                  loanAmount={loanSummary.loanAmount}
                />
                <InvestmentForm
                  plan={plan}
                  loanTenureMonths={inputs.tenureMonths}
                  onChange={handlePlanChange}
                  onReset={handlePlanReset}
                />
              </div>

              <div className="lg:col-span-7">
                <InvestmentBreakdown summary={portfolioSummary} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default App
