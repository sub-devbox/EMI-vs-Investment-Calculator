import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ComparisonSummary } from '@/lib/comparisonCalculator'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { PortfolioSummary } from '@/lib/investmentCalculator'
import type { LoanSummary } from '@/lib/loanCalculator'

interface UnifiedBreakdownProps {
  comparison: ComparisonSummary
  loanSummary: LoanSummary
  portfolio: PortfolioSummary
  granularity: 'yearly' | 'monthly'
  onGranularityChange: (next: 'yearly' | 'monthly') => void
}

type ViewMode = 'comparison' | 'portfolio' | 'loan'

const comparisonConfig = {
  investmentGain: { label: 'Inv. Gain (Post-Tax)', color: 'var(--chart-1)' },
  cumulativeLoanCost: { label: 'Loan Cost (Int+Fee)', color: 'var(--chart-2)' },
  gainMinusLoanCost: { label: 'Net P/L (Gain−Cost)', color: 'var(--chart-3)' },
} satisfies ChartConfig

function renderCurrencyTooltip(config: ChartConfig) {
  return (
    value: unknown,
    name: unknown,
    item: { color?: string; dataKey?: unknown },
  ) => {
    const key = String(item.dataKey ?? name ?? '')
    const label = config[key]?.label ?? String(name ?? key)
    return (
      <div className="flex flex-1 items-center justify-between gap-4 leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-muted-foreground">{label}</span>
        </div>
        <span className="font-mono font-medium text-foreground tabular-nums">
          {formatCurrency(Number(value))}
        </span>
      </div>
    )
  }
}

const portfolioConfig = {
  fd: { label: 'FD', color: 'var(--chart-4)' },
  bond: { label: 'Bond', color: 'var(--chart-3)' },
  sip: { label: 'SIP', color: 'var(--chart-2)' },
  lumpsum_mf: { label: 'Lump Sum MF', color: 'var(--chart-1)' },
} satisfies ChartConfig

const loanConfig = {
  principalPaid: { label: 'Principal', color: 'var(--chart-1)' },
  interestPaid: { label: 'Interest', color: 'var(--chart-2)' },
} satisfies ChartConfig

export function UnifiedBreakdown({
  comparison,
  loanSummary,
  portfolio,
  granularity,
  onGranularityChange,
}: UnifiedBreakdownProps) {
  const [view, setView] = useState<ViewMode>('comparison')

  const useMonthlyComparisonChart = comparison.yearlyTimeline.length <= 1
  const comparisonChartData = useMonthlyComparisonChart
    ? comparison.monthlyTimeline.map((row) => ({
        label: `M${row.month}`,
        investmentGain: Math.round(row.investmentGain),
        cumulativeLoanCost: Math.round(row.cumulativeLoanCost),
        gainMinusLoanCost: Math.round(row.gainMinusLoanCost),
      }))
    : comparison.yearlyTimeline.map((row) => ({
        label: `Y${row.year}`,
        investmentGain: Math.round(row.investmentGain),
        cumulativeLoanCost: Math.round(row.cumulativeLoanCost),
        gainMinusLoanCost: Math.round(row.gainMinusLoanCost),
      }))

  const useMonthlyPortfolioChart = portfolio.yearlyBreakdown.length <= 1
  const portfolioChartData = useMonthlyPortfolioChart
    ? portfolio.monthlyBreakdown.map((row) => ({
        label: `M${row.month}`,
        totalValue: Math.round(row.value),
        invested: Math.round(row.invested),
        gain: Math.round(row.gain),
      }))
    : null

  const portfolioYearlyChartData = portfolio.yearlyBreakdown.map((row) => ({
    label: `Y${row.year}`,
    fd: Math.round(row.byType.fd),
    bond: Math.round(row.byType.bond),
    sip: Math.round(row.byType.sip),
    lumpsum_mf: Math.round(row.byType.lumpsum_mf),
  }))

  const useMonthlyLoanChart = loanSummary.yearlyBreakdown.length <= 1
  const loanChartData = useMonthlyLoanChart
    ? loanSummary.monthlyBreakdown.map((row) => ({
        label: `M${row.month}`,
        principalPaid: Math.round(row.principalPaid),
        interestPaid: Math.round(row.interestPaid),
      }))
    : loanSummary.yearlyBreakdown.map((row) => ({
        label: `Y${row.year}`,
        principalPaid: Math.round(row.principalPaid),
        interestPaid: Math.round(row.interestPaid),
      }))

  return (
    <div className="space-y-3 sm:space-y-4">
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 px-3 pb-2 sm:px-4">
          <CardTitle className="text-sm font-semibold">
            {view === 'comparison'
              ? 'Investment Gain vs. Loan Cost'
              : view === 'portfolio'
                ? 'Post-Tax Portfolio by Plan'
                : useMonthlyLoanChart
                  ? 'Monthly Principal vs. Interest'
                  : 'Yearly Principal vs. Interest'}
          </CardTitle>
          <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
            <TabsList className="h-9 p-0.5 sm:h-7">
              <TabsTrigger value="comparison" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Compare
              </TabsTrigger>
              <TabsTrigger value="portfolio" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Portfolio
              </TabsTrigger>
              <TabsTrigger value="loan" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Loan
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="px-2 sm:px-4">
          {view === 'comparison' && (
            <div className="touch-pan-y">
            <ChartContainer
              config={comparisonConfig}
              className="h-52 w-full sm:h-60"
            >
              <AreaChart
                data={comparisonChartData}
                margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  minTickGap={18}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={50}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={renderCurrencyTooltip(comparisonConfig)}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="investmentGain"
                  stroke="var(--color-investmentGain)"
                  fill="var(--color-investmentGain)"
                  fillOpacity={0.16}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeLoanCost"
                  stroke="var(--color-cumulativeLoanCost)"
                  fill="var(--color-cumulativeLoanCost)"
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="gainMinusLoanCost"
                  stroke="var(--color-gainMinusLoanCost)"
                  fill="var(--color-gainMinusLoanCost)"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ChartContainer>
            </div>
          )}

          {view === 'portfolio' && useMonthlyPortfolioChart && (
            <div className="touch-pan-y">
            <ChartContainer
              config={{
                totalValue: { label: 'Portfolio Value', color: 'var(--chart-1)' },
                invested: { label: 'Invested', color: 'var(--chart-3)' },
                gain: { label: 'Post-Tax Gain', color: 'var(--chart-2)' },
              }}
              className="h-52 w-full sm:h-60"
            >
              <LineChart
                data={portfolioChartData ?? []}
                margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  minTickGap={18}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={50}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={renderCurrencyTooltip({
                        totalValue: {
                          label: 'Portfolio Value',
                          color: 'var(--chart-1)',
                        },
                        invested: { label: 'Invested', color: 'var(--chart-3)' },
                        gain: { label: 'Post-Tax Gain', color: 'var(--chart-2)' },
                      })}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="totalValue"
                  stroke="var(--color-totalValue)"
                  strokeWidth={2}
                  dot={(portfolioChartData?.length ?? 0) <= 1}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="invested"
                  stroke="var(--color-invested)"
                  strokeWidth={2}
                  dot={(portfolioChartData?.length ?? 0) <= 1}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="gain"
                  stroke="var(--color-gain)"
                  strokeWidth={2}
                  dot={(portfolioChartData?.length ?? 0) <= 1}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
            </div>
          )}

          {view === 'portfolio' && !useMonthlyPortfolioChart && (
            <div className="touch-pan-y">
            <ChartContainer
              config={portfolioConfig}
              className="h-52 w-full sm:h-60"
            >
              <LineChart
                data={portfolioYearlyChartData}
                margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  minTickGap={18}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={50}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={renderCurrencyTooltip(portfolioConfig)}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="fd"
                  stroke="var(--color-fd)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="bond"
                  stroke="var(--color-bond)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="sip"
                  stroke="var(--color-sip)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="lumpsum_mf"
                  stroke="var(--color-lumpsum_mf)"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
            </div>
          )}

          {view === 'loan' && (
            <div className="touch-pan-y">
            <ChartContainer
              config={loanConfig}
              className="h-52 w-full sm:h-60"
            >
              <LineChart
                data={loanChartData}
                margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                  minTickGap={18}
                  tick={{ fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={50}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={renderCurrencyTooltip(loanConfig)}
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Line
                  type="monotone"
                  dataKey="principalPaid"
                  stroke="var(--color-principalPaid)"
                  strokeWidth={2}
                  dot={loanChartData.length <= 1}
                  activeDot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="interestPaid"
                  stroke="var(--color-interestPaid)"
                  strokeWidth={2}
                  dot={loanChartData.length <= 1}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-2.5 sm:px-4">
          <CardTitle className="text-sm font-semibold">
            {view === 'comparison'
              ? 'Comparison Schedule'
              : view === 'portfolio'
                ? 'Post-Tax Portfolio Schedule'
                : 'Loan Amortization Schedule'}
          </CardTitle>
          <Tabs
            value={granularity}
            onValueChange={(v) =>
              onGranularityChange(v as 'yearly' | 'monthly')
            }
          >
            <TabsList className="h-9 p-0.5 sm:h-7">
              <TabsTrigger value="yearly" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Yearly
              </TabsTrigger>
              <TabsTrigger value="monthly" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Monthly
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="px-3 sm:px-4">
          {view === 'comparison' && (
            <Table
              className="text-xs"
              containerClassName="max-h-[55dvh] sm:max-h-80 overflow-auto overscroll-x-contain rounded-md border"
              containerProps={{
                tabIndex: 0,
                role: 'region',
                'aria-label': 'Comparison schedule',
              }}
            >
              <TableHeader className="sticky top-0 z-20 bg-card">
                <TableRow>
                  <TableHead className="sticky left-0 z-30 h-9 bg-card px-2 sm:h-8">
                    {granularity === 'yearly' ? 'Yr' : 'Mo'}
                  </TableHead>
                    <TableHead className="h-8 px-2 text-right whitespace-nowrap">
                      Loan Outflow
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right whitespace-nowrap">
                      Loan Cost
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right whitespace-nowrap">
                      Inv. Value
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right whitespace-nowrap">
                      Inv. Gain
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right whitespace-nowrap">
                      Net P/L
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(granularity === 'yearly'
                    ? comparison.yearlyTimeline.map((r) => ({
                        key: r.year,
                        label: `Y${r.year}`,
                        loanOutflow: r.cumulativeLoanOutflow,
                        loanCost: r.cumulativeLoanCost,
                        invValue: r.loanInvestValue,
                        invGain: r.investmentGain,
                        net: r.gainMinusLoanCost,
                      }))
                    : comparison.monthlyTimeline.map((r) => ({
                        key: r.month,
                        label: `M${r.month}`,
                        loanOutflow: r.cumulativeLoanOutflow,
                        loanCost: r.cumulativeLoanCost,
                        invValue: r.loanInvestValue,
                        invGain: r.investmentGain,
                        net: r.gainMinusLoanCost,
                      }))
                  ).map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 font-medium whitespace-nowrap sm:py-1.5">
                        {row.label}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(row.loanOutflow)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right text-rose-600 tabular-nums whitespace-nowrap dark:text-rose-400">
                        {formatCurrency(row.loanCost)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatCurrency(row.invValue)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right text-emerald-600 tabular-nums whitespace-nowrap dark:text-emerald-400">
                        +{formatCurrency(row.invGain)}
                      </TableCell>
                      <TableCell
                        className={`px-2 py-1.5 text-right font-medium tabular-nums whitespace-nowrap ${
                          row.net >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {row.net > 0 ? '+' : ''}
                        {formatCurrency(row.net)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {view === 'portfolio' && (
              <Table
                className="text-xs"
                containerClassName="max-h-[55dvh] sm:max-h-80 overflow-auto overscroll-x-contain rounded-md border"
                containerProps={{
                  tabIndex: 0,
                  role: 'region',
                  'aria-label': 'Post-tax portfolio schedule',
                }}
              >
                <TableHeader className="sticky top-0 z-20 bg-card">
                  <TableRow>
                    <TableHead className="sticky left-0 z-30 h-9 bg-card px-2 sm:h-8">
                      {granularity === 'yearly' ? 'Yr' : 'Mo'}
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">
                      Invested
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">Gain</TableHead>
                    <TableHead className="hidden h-8 px-2 text-right sm:table-cell">
                      Tax
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(granularity === 'yearly'
                    ? portfolio.yearlyBreakdown.map((r) => ({
                        key: r.year,
                        label: `Y${r.year}`,
                        invested: r.invested,
                        gain: r.gain,
                        tax: r.tax,
                        value: r.value,
                      }))
                    : portfolio.monthlyBreakdown.map((r) => ({
                        key: r.month,
                        label: `M${r.month}`,
                        invested: r.invested,
                        gain: r.gain,
                        tax: r.tax,
                        value: r.value,
                      }))
                  ).map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 font-medium whitespace-nowrap sm:py-1.5">
                        {row.label}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(row.invested)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right text-emerald-600 tabular-nums whitespace-nowrap dark:text-emerald-400">
                        +{formatCurrency(row.gain)}
                      </TableCell>
                      <TableCell className="hidden px-2 py-1.5 text-right text-rose-600 tabular-nums whitespace-nowrap sm:table-cell dark:text-rose-400">
                        {formatCurrency(row.tax)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatCurrency(row.value)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}

            {view === 'loan' && (
              <Table
                className="text-xs"
                containerClassName="max-h-[55dvh] sm:max-h-80 overflow-auto overscroll-x-contain rounded-md border"
                containerProps={{
                  tabIndex: 0,
                  role: 'region',
                  'aria-label': 'Loan amortization schedule',
                }}
              >
                <TableHeader className="sticky top-0 z-20 bg-card">
                  <TableRow>
                    <TableHead className="sticky left-0 z-30 h-9 bg-card px-2 sm:h-8">
                      {granularity === 'yearly' ? 'Yr' : 'Mo'}
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">
                      Principal
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">
                      Interest
                    </TableHead>
                    <TableHead className="hidden h-8 px-2 text-right sm:table-cell">
                      Outflow
                    </TableHead>
                    <TableHead className="h-8 px-2 text-right">
                      Balance
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(granularity === 'yearly'
                    ? loanSummary.yearlyBreakdown.map((r) => ({
                        key: r.year,
                        label: `Y${r.year}`,
                        principal: r.principalPaid,
                        interest: r.interestPaid,
                        outflow: r.cumulativeOutflow,
                        balance: r.remainingBalance,
                      }))
                    : loanSummary.monthlyBreakdown.map((r) => ({
                        key: r.month,
                        label: `M${r.month}`,
                        principal: r.principalPaid,
                        interest: r.interestPaid,
                        outflow: r.cumulativeOutflow,
                        balance: r.remainingBalance,
                      }))
                  ).map((row) => (
                    <TableRow key={row.key}>
                      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 font-medium whitespace-nowrap sm:py-1.5">
                        {row.label}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right text-emerald-600 tabular-nums whitespace-nowrap dark:text-emerald-400">
                        {formatCurrency(row.principal)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right text-rose-600 tabular-nums whitespace-nowrap dark:text-rose-400">
                        {formatCurrency(row.interest)}
                      </TableCell>
                      <TableCell className="hidden px-2 py-1.5 text-right tabular-nums whitespace-nowrap sm:table-cell">
                        {formatCurrency(row.outflow)}
                      </TableCell>
                      <TableCell className="px-2 py-1.5 text-right tabular-nums whitespace-nowrap">
                        {formatCurrency(row.balance)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
        </CardContent>
      </Card>
    </div>
  )
}
