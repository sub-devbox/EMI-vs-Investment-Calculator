import { useState } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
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
import type { DailyLoanSummary } from '@/lib/dailyLoanCalculator'
import { formatCompactCurrency, formatCurrency } from '@/lib/format'

export type DailyGranularity = 'weekly' | 'daily'

interface DailyLoanBreakdownProps {
  summary: DailyLoanSummary
  granularity?: DailyGranularity
  onGranularityChange?: (next: DailyGranularity) => void
}

const chartConfig = {
  cumulativeCollected: { label: 'Collected', color: 'var(--chart-1)' },
  remainingBalance: { label: 'Remaining Balance', color: 'var(--chart-2)' },
} satisfies ChartConfig

export function DailyLoanBreakdown({
  summary,
  granularity: controlledGranularity,
  onGranularityChange,
}: DailyLoanBreakdownProps) {
  const [internalGranularity, setInternalGranularity] =
    useState<DailyGranularity>('weekly')
  const granularity = controlledGranularity ?? internalGranularity
  const setGranularity = (next: DailyGranularity) => {
    setInternalGranularity(next)
    onGranularityChange?.(next)
  }

  const useDailyChart = summary.collectionDays <= 14
  const chartData = useDailyChart
    ? summary.dailyBreakdown.map((row) => ({
        label: `D${row.day}`,
        cumulativeCollected: Math.round(row.cumulativeCollected),
        remainingBalance: Math.round(row.remainingBalance),
      }))
    : summary.weeklyBreakdown.map((row) => ({
        label: `W${row.week}`,
        cumulativeCollected: Math.round(row.cumulativeCollected),
        remainingBalance: Math.round(row.remainingBalance),
      }))

  return (
    <div className="space-y-3 sm:space-y-4">
      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-2 sm:px-4">
          <CardTitle className="text-sm font-semibold">
            Collection vs. Remaining Balance
          </CardTitle>
          <span className="text-[11px] text-muted-foreground">
            {useDailyChart ? 'Daily' : 'Weekly'} progression
          </span>
        </CardHeader>
        <CardContent className="px-2 sm:px-4">
          <div className="touch-pan-y">
          <ChartContainer config={chartConfig} className="h-[220px] w-full">
            <AreaChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                minTickGap={18}
                fontSize={11}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                fontSize={11}
                width={52}
                tickFormatter={(v) => formatCompactCurrency(Number(v))}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name, item) => {
                      const key = String(item.dataKey ?? name ?? '')
                      const label =
                        chartConfig[key as keyof typeof chartConfig]?.label ??
                        String(name ?? key)
                      return (
                        <div className="flex flex-1 items-center justify-between gap-4 leading-none">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-muted-foreground">
                              {label}
                            </span>
                          </div>
                          <span className="font-mono font-medium text-foreground tabular-nums">
                            {formatCurrency(Number(value))}
                          </span>
                        </div>
                      )
                    }}
                  />
                }
              />
              <ChartLegend content={<ChartLegendContent />} />
              <Area
                type="monotone"
                dataKey="cumulativeCollected"
                stroke="var(--color-cumulativeCollected)"
                fill="var(--color-cumulativeCollected)"
                fillOpacity={0.18}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="remainingBalance"
                stroke="var(--color-remainingBalance)"
                fill="var(--color-remainingBalance)"
                fillOpacity={0.14}
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
          </div>
        </CardContent>
      </Card>

      <Card className="py-3 shadow-xs sm:py-4">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-3 pb-2 sm:px-4">
          <CardTitle className="text-sm font-semibold">
            Collection Schedule
          </CardTitle>
          <Tabs
            value={granularity}
            onValueChange={(v) => setGranularity(v as DailyGranularity)}
          >
            <TabsList className="h-9 p-0.5 sm:h-7">
              <TabsTrigger value="weekly" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Weekly
              </TabsTrigger>
              <TabsTrigger value="daily" className="h-8 px-2.5 text-xs sm:h-6 sm:px-2">
                Daily
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="px-3 sm:px-4">
          <Table
            className="text-xs"
            containerClassName="max-h-[55dvh] sm:max-h-[340px] overflow-auto overscroll-x-contain rounded-md border"
            containerProps={{
              tabIndex: 0,
              role: 'region',
              'aria-label': 'Daily collection schedule',
            }}
          >
            <TableHeader className="sticky top-0 z-20 bg-card">
              <TableRow>
                <TableHead className="sticky left-0 z-30 h-9 bg-card px-2 text-xs sm:h-8">
                  {granularity === 'weekly' ? 'Week' : 'Day'}
                </TableHead>
                <TableHead className="h-9 px-2 text-right text-xs whitespace-nowrap sm:h-8">
                  Collected
                </TableHead>
                <TableHead className="h-9 px-2 text-right text-xs whitespace-nowrap sm:h-8">
                  Principal
                </TableHead>
                <TableHead className="h-9 px-2 text-right text-xs whitespace-nowrap sm:h-8">
                  Interest
                </TableHead>
                <TableHead className="h-9 px-2 text-right text-xs whitespace-nowrap sm:h-8">
                  Balance
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {granularity === 'weekly'
                ? summary.weeklyBreakdown.map((row) => (
                    <TableRow key={row.week}>
                      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 text-xs font-medium tabular-nums whitespace-nowrap sm:py-1.5">
                        W{row.week}{' '}
                        <span className="text-[10px] text-muted-foreground">
                          ({row.dayRange})
                        </span>
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.totalCollected)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.principalPaid)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs text-rose-600 tabular-nums whitespace-nowrap sm:py-1.5 dark:text-rose-400">
                        {formatCurrency(row.interestPaid)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs font-medium tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.remainingBalance)}
                      </TableCell>
                    </TableRow>
                  ))
                : summary.dailyBreakdown.map((row) => (
                    <TableRow key={row.day}>
                      <TableCell className="sticky left-0 z-10 bg-card px-2 py-2 text-xs font-medium tabular-nums whitespace-nowrap sm:py-1.5">
                        Day {row.day}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.collection)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.principalPaid)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs text-rose-600 tabular-nums whitespace-nowrap sm:py-1.5 dark:text-rose-400">
                        {formatCurrency(row.interestPaid)}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right text-xs font-medium tabular-nums whitespace-nowrap sm:py-1.5">
                        {formatCurrency(row.remainingBalance)}
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
