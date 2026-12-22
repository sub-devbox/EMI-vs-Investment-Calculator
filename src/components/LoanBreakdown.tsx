import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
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
    label: 'Principal Paid',
    color: 'var(--chart-1)',
  },
  interestPaid: {
    label: 'Interest Paid',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig

export function LoanBreakdown({ summary }: LoanBreakdownProps) {
  const [granularity, setGranularity] = useState<'yearly' | 'monthly'>('yearly')

  const chartData = summary.yearlyBreakdown.map((row) => ({
    yearLabel: `Yr ${row.year}`,
    principalPaid: Math.round(row.principalPaid),
    interestPaid: Math.round(row.interestPaid),
  }))

  return (
    <div className="space-y-6">
      <Card className="shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Yearly Principal vs. Interest Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            How each year&apos;s payments split between loan principal and
            interest.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <BarChart
              data={chartData}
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
                width={64}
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
                radius={[0, 0, 4, 4]}
              />
              <Bar
                dataKey="interestPaid"
                stackId="emi"
                fill="var(--color-interestPaid)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
          <div>
            <CardTitle className="text-base">Amortization Schedule</CardTitle>
            <CardDescription className="text-xs">
              {granularity === 'yearly' ? 'Annual' : 'Monthly'} payment
              breakdown and remaining balance.
            </CardDescription>
          </div>
          <Tabs
            value={granularity}
            onValueChange={(v) => setGranularity(v as 'yearly' | 'monthly')}
          >
            <TabsList>
              <TabsTrigger value="yearly">
                Yearly ({summary.yearlyBreakdown.length})
              </TabsTrigger>
              <TabsTrigger value="monthly">
                Monthly ({summary.monthlyBreakdown.length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent>
          <div
            tabIndex={0}
            role="region"
            aria-label={`${granularity === 'yearly' ? 'Yearly' : 'Monthly'} loan amortization table`}
            className="max-h-96 overflow-auto rounded-md border"
          >
            <Table>
              <TableHeader className="sticky top-0 bg-card">
                <TableRow>
                  <TableHead>
                    {granularity === 'yearly' ? 'Year' : 'Month'}
                  </TableHead>
                  <TableHead className="text-right">Principal</TableHead>
                  <TableHead className="text-right">Interest</TableHead>
                  <TableHead className="text-right">
                    Cumulative Outflow
                  </TableHead>
                  <TableHead className="text-right">Remaining Loan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {granularity === 'yearly'
                  ? summary.yearlyBreakdown.map((row) => (
                      <TableRow key={row.year}>
                        <TableCell className="font-medium">
                          Year {row.year}
                        </TableCell>
                        <TableCell className="text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                          {formatCurrency(row.principalPaid)}
                        </TableCell>
                        <TableCell className="text-right text-rose-600 tabular-nums dark:text-rose-400">
                          {formatCurrency(row.interestPaid)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.cumulativeOutflow)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.remainingBalance)}
                        </TableCell>
                      </TableRow>
                    ))
                  : summary.monthlyBreakdown.map((row) => (
                      <TableRow key={row.month}>
                        <TableCell className="font-medium">
                          Month {row.month}
                        </TableCell>
                        <TableCell className="text-right text-emerald-600 tabular-nums dark:text-emerald-400">
                          {formatCurrency(row.principalPaid)}
                        </TableCell>
                        <TableCell className="text-right text-rose-600 tabular-nums dark:text-rose-400">
                          {formatCurrency(row.interestPaid)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatCurrency(row.cumulativeOutflow)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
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
