import { useMemo, useState } from 'react'
import { FileSpreadsheet, FileText, HandCoins, Scale } from 'lucide-react'
import { ComparisonHeroCard } from '@/components/ComparisonHeroCard'
import {
  DailyLoanBreakdown,
  type DailyGranularity,
} from '@/components/DailyLoanBreakdown'
import { DailyLoanForm } from '@/components/DailyLoanForm'
import { DailyLoanHeroCard } from '@/components/DailyLoanHeroCard'
import { InvestmentForm } from '@/components/InvestmentForm'
import { LoanForm } from '@/components/LoanForm'
import { ThemeToggle } from '@/components/ThemeToggle'
import { UnifiedBreakdown } from '@/components/UnifiedBreakdown'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { calculateComparison } from '@/lib/comparisonCalculator'
import { calculateDailyLoanSummary } from '@/lib/dailyLoanCalculator'
import {
  loadDailyLoanInputs,
  resetDailyLoanInputs,
  saveDailyLoanInputs,
  type DailyLoanInputs,
} from '@/lib/dailyLoanStorage'
import {
  exportDailyLoanToExcel,
  exportDailyLoanToPdf,
  exportToExcel,
  exportToPdf,
  type ExportGranularity,
} from '@/lib/exportReport'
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

type AppMode = 'emi_vs_investment' | 'daily_finance'

export function App() {
  const [appMode, setAppMode] = useState<AppMode>('emi_vs_investment')
  const [inputs, setInputs] = useState<LoanInputs>(() => loadLoanInputs())
  const [plan, setPlan] = useState<InvestmentPlan>(() => loadInvestmentPlan())
  const [granularity, setGranularity] = useState<ExportGranularity>('yearly')
  const [dailyInputs, setDailyInputs] = useState<DailyLoanInputs>(() =>
    loadDailyLoanInputs(),
  )
  const [dailyGranularity, setDailyGranularity] =
    useState<DailyGranularity>('weekly')
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)

  const loanSummary = useMemo(() => calculateLoanSummary(inputs), [inputs])
  const dailySummary = useMemo(
    () => calculateDailyLoanSummary(dailyInputs),
    [dailyInputs],
  )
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

  const handleDailyChange = (next: DailyLoanInputs) => {
    setDailyInputs(next)
    saveDailyLoanInputs(next)
  }

  const handleDailyReset = () => {
    setDailyInputs(resetDailyLoanInputs())
  }

  const handleExportPdf = async () => {
    if (exporting) return
    setExporting('pdf')
    try {
      if (appMode === 'daily_finance') {
        await exportDailyLoanToPdf({
          inputs: dailyInputs,
          summary: dailySummary,
          granularity: dailyGranularity,
        })
      } else {
        await exportToPdf({
          inputs,
          plan: syncedPlan,
          loanSummary,
          portfolio: portfolioSummary,
          comparison,
          granularity,
        })
      }
    } finally {
      setExporting(null)
    }
  }

  const handleExportExcel = async () => {
    if (exporting) return
    setExporting('excel')
    try {
      if (appMode === 'daily_finance') {
        await exportDailyLoanToExcel({
          inputs: dailyInputs,
          summary: dailySummary,
          granularity: dailyGranularity,
        })
      } else {
        await exportToExcel({
          inputs,
          plan: syncedPlan,
          loanSummary,
          portfolio: portfolioSummary,
          comparison,
        })
      }
    } finally {
      setExporting(null)
    }
  }

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="border-b bg-card/60 pt-[env(safe-area-inset-top,0px)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Scale className="size-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight sm:text-lg">
                Cash vs. Loan &amp; Investment
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block">
                Compare paying cash vs. taking a loan and investing across FD,
                Bonds, SIP &amp; MF.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exporting !== null}
              onClick={handleExportPdf}
              aria-label="Export report as PDF"
              className="h-10 min-w-10 gap-1.5 px-2.5 text-xs sm:h-8 sm:min-w-0"
            >
              <FileText className="size-4 sm:size-3.5" />
              <span className="hidden sm:inline">
                {exporting === 'pdf' ? 'Exporting…' : 'PDF'}
              </span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={exporting !== null}
              onClick={handleExportExcel}
              aria-label="Export report as Excel"
              className="h-10 min-w-10 gap-1.5 px-2.5 text-xs sm:h-8 sm:min-w-0"
            >
              <FileSpreadsheet className="size-4 sm:size-3.5" />
              <span className="hidden sm:inline">
                {exporting === 'excel' ? 'Exporting…' : 'Excel'}
              </span>
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-3 px-3 pt-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] sm:space-y-4 sm:px-6 sm:py-5">
        <Tabs
          value={appMode}
          onValueChange={(v) => setAppMode(v as AppMode)}
          className="w-full"
        >
          <TabsList className="grid h-11 w-full max-w-md grid-cols-2 sm:h-9">
            <TabsTrigger value="emi_vs_investment" className="gap-1.5 text-xs sm:text-sm">
              <Scale className="size-3.5" />
              EMI vs. Investment
            </TabsTrigger>
            <TabsTrigger value="daily_finance" className="gap-1.5 text-xs sm:text-sm">
              <HandCoins className="size-3.5" />
              Daily Finance
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {appMode === 'emi_vs_investment' ? (
          <>
            <ComparisonHeroCard
              comparison={comparison}
              loanSummary={loanSummary}
              lumpSumAllocated={portfolioSummary.lumpSumAllocated}
              monthlySipTotal={portfolioSummary.monthlySipTotal}
            />

            <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
              <div className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-5">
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

              <div className="min-w-0 lg:col-span-7">
                <UnifiedBreakdown
                  comparison={comparison}
                  loanSummary={loanSummary}
                  portfolio={portfolioSummary}
                  granularity={granularity}
                  onGranularityChange={setGranularity}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <DailyLoanHeroCard summary={dailySummary} />

            <div className="grid gap-3 sm:gap-4 lg:grid-cols-12 lg:items-start">
              <div className="min-w-0 lg:col-span-5">
                <DailyLoanForm
                  inputs={dailyInputs}
                  onChange={handleDailyChange}
                  onReset={handleDailyReset}
                />
              </div>

              <div className="min-w-0 lg:col-span-7">
                <DailyLoanBreakdown
                  summary={dailySummary}
                  granularity={dailyGranularity}
                  onGranularityChange={setDailyGranularity}
                />
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App
