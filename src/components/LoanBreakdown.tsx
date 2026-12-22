import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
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
import { formatCompactCurrency, formatCurrency } from '@/lib/format'
import type { LoanSummary } from '@/lib/loanCalculator'

interface LoanBreakdownProps {
  summary: LoanSummary
}

const chartConfig = {
  principalPaid: {
    label: 'Principal',
    color: 'var(--chart-1)',
  },
  interestPaid: {
    label: 'Interest',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig

export function LoanBreakdown({ summary }: LoanBreakdownProps) {
  const [granularity, setGranularity] = useState<'yearly' | 'monthly'>('yearly')

  const chartData = summary.yearlyBreakdown.map((row) => ({
    yearLabel: `Y${row.year}`,
    principalPaid: Math.round(row.principalPaid),
    interestPaid: Math.round(row.interestPaid),
  }))

  return (
    <div className="space-y-3 sm:space-y-4">
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="px-3 pb-2 sm:px-4">
          <CardTitle className="text-sm font-semibold">
            Yearly Principal vs. Interest
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 sm:px-4">
          <ChartContainer config={chartConfig} className="h-48 w-full sm:h-56">
            <BarChart
              data={chartData}
              margin={{ top: 6, right: 6, left: 0, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="yearLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={6}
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
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="principalPaid"
                stackId="emi"
                fill="var(--color-principalPaid)"
                radius={[0, 0, 3, 3]}
              />
              <Bar
                dataKey="interestPaid"
                stackId="emi"
                fill="var(--color-interestPaid)"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-2.5 sm:px-4">
          <CardTitle className="text-sm font-semibold">Schedule</CardTitle>
          <Tabs
            value={granularity}
            onValueChange={(v) => setGranularity(v as 'yearly' | 'monthly')}
          >
            <TabsList className="h-7 p-0.5">
              <TabsTrigger value="yearly" className="h-6 px-2 text-xs">
                Yearly ({summary.yearlyBreakdown.length})
              </TabsTrigger>
              <TabsTrigger value="monthly" className="h-6 px-2 text-xs">
                Monthly ({summary.monthlyBreakdown.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="px-3 sm:px-4">
          <div
            tabIndex={0}
            role="region"
            aria-label={`${granularity === 'yearly' ? 'Yearly' : 'Monthly'} loan amortization table`}
            className="max-h-72 overflow-auto rounded-md border"
          >
            <Table className="text-xs">
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead className="h-8 px-2">
                    {granularity === 'yearly' ? 'Yr' : 'Mo'}
                  </TableHead>
                  <TableHead className="h-8 px-2 text-right">Principal</TableHead>
                  <TableHead className="h-8 px-2 text-right">Interest</TableHead>
                  <TableHead className="hidden h-8 px-2 text-right sm:table-cell">
                    Outflow
                  </TableHead>
                  <TableHead className="h-8 px-2 text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {granularity === 'yearly'
                  ? summary.yearlyBreakdown.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="px-2 py-1.5 font-medium whitespace-nowrap">
                          Y{row.year}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-emerald-600 tabular-nums whitespace-nowrap dark:text-emerald-400">
                          {formatCurrency(row.principalPaid)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-rose-600 tabular-nums whitespace-nowrap dark:text-rose-400">
                          {formatCurrency(row.interestPaid)}
                        </TableCell>
                        <TableCell className="hidden px-2 py-1.5 text-right tabular-nums whitespace-nowrap sm:table-cell">
                          {formatCurrency(row.cumulativeOutflow)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(row.remainingBalance)}
                        </TableCell>
                      </TableRow>
                    ))
                  : summary.monthlyBreakdown.map((row) => (
                      <TableRow key={row.month}>
                        <TableCell className="px-2 py-1.5 font-medium whitespace-nowrap">
                          M{row.month}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-emerald-600 tabular-nums whitespace-nowrap dark:text-emerald-400">
                          {formatCurrency(row.principalPaid)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right text-rose-600 tabular-nums whitespace-nowrap dark:text-rose-400">
                          {formatCurrency(row.interestPaid)}
                        </TableCell>
                        <TableCell className="hidden px-2 py-1.5 text-right tabular-nums whitespace-nowrap sm:table-cell">
                          {formatCurrency(row.cumulativeOutflow)}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-right tabular-nums whitespace-nowrap">
                          {formatCurrency(row.remainingBalance)}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
