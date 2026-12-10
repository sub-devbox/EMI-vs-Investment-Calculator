import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from 'recharts'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ComparisonResult } from '@/lib/calculator'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { CurrencyCode } from '@/lib/scenarioJson'

interface ComparisonChartsProps {
  result: ComparisonResult
  currency: CurrencyCode
}

const timelineChartConfig = {
  investmentCorpus: {
    label: 'Post-Tax Lump Sum',
    color: 'var(--chart-1)',
  },
  cumulativeLoanOutflow: {
    label: 'Cumulative Loan Outflow',
    color: 'var(--chart-2)',
  },
  sipCorpus: {
    label: 'Post-Tax Saved EMI SIP',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig

const summaryChartConfig = {
  amount: {
    label: 'Amount',
    color: 'var(--chart-1)',
  },
} satisfies ChartConfig

export function ComparisonCharts({ result, currency }: ComparisonChartsProps) {
  const [tableOpen, setTableOpen] = useState(false)
  const [tableGranularity, setTableGranularity] = useState<'yearly' | 'monthly'>('yearly')

  const timelineData = result.timeline.map((pt) => ({
    yearLabel: `Yr ${pt.year}`,
    year: pt.year,
    investmentCorpus: Math.round(pt.investmentCorpus),
    cumulativeLoanOutflow: Math.round(pt.cumulativeLoanOutflow),
    sipCorpus: Math.round(pt.sipCorpus),
    investmentGain: Math.round(pt.investmentGain),
    loanCostToDate: Math.round(pt.loanCostToDate),
  }))

  const summaryBarData = [
    {
      metric: 'Loan Cost',
      amount: Math.round(result.loan.totalCost),
      fill: 'var(--chart-2)',
    },
    {
      metric: 'Post-Tax Gain',
      amount: Math.round(result.investment.postTaxGain),
      fill: 'var(--chart-1)',
    },
    {
      metric: 'Net Advantage',
      amount: Math.round(result.netProfit),
      fill: result.netProfit >= 0 ? 'var(--chart-3)' : 'var(--chart-2)',
    },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Year-by-Year Growth vs. Loan Outflow
            </CardTitle>
            <CardDescription>
              Investment corpus compared against cumulative loan payments and
              saved-EMI SIP.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={timelineChartConfig}
              className="h-72 w-full"
            >
              <AreaChart
                data={timelineData}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="yearLabel"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(v: number) =>
                    formatCompactCurrency(v, currency)
                  }
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) =>
                        formatCurrency(Number(value), currency)
                      }
                    />
                  }
                />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  type="monotone"
                  dataKey="investmentCorpus"
                  stroke="var(--color-investmentCorpus)"
                  fill="var(--color-investmentCorpus)"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeLoanOutflow"
                  stroke="var(--color-cumulativeLoanOutflow)"
                  fill="var(--color-cumulativeLoanOutflow)"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="sipCorpus"
                  stroke="var(--color-sipCorpus)"
                  fill="var(--color-sipCorpus)"
                  fillOpacity={0.08}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Cost vs. Gain Summary</CardTitle>
            <CardDescription>
              Total loan interest + fee vs. investment gain and net profit.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={summaryChartConfig}
              className="h-72 w-full"
            >
              <BarChart
                data={summaryBarData}
                margin={{ top: 10, right: 8, left: 4, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="metric"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={68}
                  tickFormatter={(v: number) =>
                    formatCompactCurrency(v, currency)
                  }
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(value) =>
                        formatCurrency(Number(value), currency)
                      }
                    />
                  }
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {summaryBarData.map((entry) => (
                    <Cell key={entry.metric} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      <Collapsible open={tableOpen} onOpenChange={setTableOpen}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 py-3">
            <div>
              <CardTitle className="text-base">
                Breakdown Table
              </CardTitle>
              <CardDescription>
                Exact {tableGranularity === 'yearly' ? 'annual' : 'monthly'} figures across the full horizon.
              </CardDescription>
            </div>
            <CollapsibleTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 print:hidden"
                />
              }
            >
              {tableOpen ? (
                <>
                  Hide Table
                  <ChevronUp className="size-4" />
                </>
              ) : (
                <>
                  Show Table
                  <ChevronDown className="size-4" />
                </>
              )}
            </CollapsibleTrigger>
          </CardHeader>

          <CollapsibleContent>
            <CardContent className="space-y-3 pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <Tabs
                  value={tableGranularity}
                  onValueChange={(v) =>
                    setTableGranularity(v as 'yearly' | 'monthly')
                  }
                >
                  <TabsList>
                    <TabsTrigger value="yearly">
                      Yearly ({result.timeline.length})
                    </TabsTrigger>
                    <TabsTrigger value="monthly">
                      Monthly ({result.monthlyTimeline.length})
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label={`${tableGranularity === 'yearly' ? 'Year-by-year' : 'Month-by-month'} financial breakdown`}
                className="max-h-96 overflow-auto rounded-md border print:max-h-none print:overflow-visible"
              >
                <Table>
                  <TableHeader className="sticky top-0 bg-card">
                    <TableRow>
                      <TableHead>
                        {tableGranularity === 'yearly' ? 'Year' : 'Month'}
                      </TableHead>
                      <TableHead className="text-right">
                        Investment Corpus
                      </TableHead>
                      <TableHead className="text-right">
                        Investment Gain
                      </TableHead>
                      <TableHead className="text-right">
                        Loan Outflow
                      </TableHead>
                      <TableHead className="text-right">
                        Loan Cost (Int + Fee)
                      </TableHead>
                      {tableGranularity === 'monthly' && (
                        <TableHead className="text-right">
                          Remaining Loan
                        </TableHead>
                      )}
                      <TableHead className="text-right">
                        Saved EMI SIP
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tableGranularity === 'yearly'
                      ? timelineData.map((row) => (
                          <TableRow key={row.year}>
                            <TableCell className="font-medium">
                              Year {row.year}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.investmentCorpus, currency)}
                            </TableCell>
                            <TableCell className="text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                              +{formatCurrency(row.investmentGain, currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.cumulativeLoanOutflow, currency)}
                            </TableCell>
                            <TableCell className="text-right text-rose-600 tabular-nums dark:text-rose-400">
                              {formatCurrency(row.loanCostToDate, currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.sipCorpus, currency)}
                            </TableCell>
                          </TableRow>
                        ))
                      : result.monthlyTimeline.map((row) => (
                          <TableRow key={row.month}>
                            <TableCell className="font-medium">
                              Month {row.month}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.investmentCorpus, currency)}
                            </TableCell>
                            <TableCell className="text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                              +{formatCurrency(row.investmentGain, currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.cumulativeLoanOutflow, currency)}
                            </TableCell>
                            <TableCell className="text-right text-rose-600 tabular-nums dark:text-rose-400">
                              {formatCurrency(row.loanCostToDate, currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.remainingLoanBalance, currency)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {formatCurrency(row.sipCorpus, currency)}
                            </TableCell>
                          </TableRow>
                        ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </CollapsibleContent>

          {!tableOpen && (
            <CardContent className="hidden pt-0 print:block">
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead className="text-right">
                        Investment Corpus
                      </TableHead>
                      <TableHead className="text-right">
                        Investment Gain
                      </TableHead>
                      <TableHead className="text-right">Loan Outflow</TableHead>
                      <TableHead className="text-right">
                        Loan Cost (Int + Fee)
                      </TableHead>
                      <TableHead className="text-right">
                        Saved EMI SIP
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {timelineData.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="font-medium">
                          Year {row.year}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.investmentCorpus, currency)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          +{formatCurrency(row.investmentGain, currency)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.cumulativeLoanOutflow, currency)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.loanCostToDate, currency)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.sipCorpus, currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          )}
        </Card>
      </Collapsible>
    </div>
  )
}
