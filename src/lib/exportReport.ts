import type { ComparisonSummary } from '@/lib/comparisonCalculator'
import type { PortfolioSummary } from '@/lib/investmentCalculator'
import { BUCKET_META, type InvestmentPlan } from '@/lib/investmentStorage'
import type { LoanSummary } from '@/lib/loanCalculator'
import type { LoanInputs } from '@/lib/loanStorage'

export type ExportGranularity = 'yearly' | 'monthly'

export interface ExportReportData {
  inputs: LoanInputs
  plan: InvestmentPlan
  loanSummary: LoanSummary
  portfolio: PortfolioSummary
  comparison: ComparisonSummary
  granularity?: ExportGranularity
}

export interface ExportSummaryData {
  verdict: string
  metrics: Array<[string, string]>
  loanInputs: Array<[string, string]>
  buckets: Array<[string, string, string, string, string, string, string, string]>
}

function formatInrPlain(amount: number, maximumFractionDigits = 0): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits,
  }).format(amount)
  return `INR ${formatted}`
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function getExportDateStamp(): string {
  return new Date().toISOString().slice(0, 10)
}

export function buildExportSummaryRows(
  data: ExportReportData,
): ExportSummaryData {
  const { inputs, plan, loanSummary, portfolio, comparison } = data
  const hasFullCashParity =
    comparison.uninvestedPrincipal <= 0 && loanSummary.loanAmount > 0

  let verdict: string
  if (hasFullCashParity) {
    if (comparison.winner === 'loan_invest') {
      verdict = `Loan + Invest Wins (+${formatInrPlain(Math.abs(comparison.netAdvantage))} post-tax advantage)`
    } else if (comparison.winner === 'cash') {
      verdict = `Pay Cash + Saved EMI Wins (Cash saves ${formatInrPlain(Math.abs(comparison.netAdvantage))} post-tax)`
    } else {
      verdict = 'Break-Even (Roughly equal post-tax outcome)'
    }
  } else if (comparison.netGainMinusCost > 0) {
    verdict = `Net Profit (+${formatInrPlain(comparison.netGainMinusCost)} gain over loan cost)`
  } else if (comparison.netGainMinusCost < 0) {
    verdict = `Net Loss (-${formatInrPlain(Math.abs(comparison.netGainMinusCost))} loan cost over gain)`
  } else {
    verdict = 'Break-Even (Gain equals Loan Cost)'
  }

  const metrics: Array<[string, string]> = [
    ['Effective Post-Tax Return', `${comparison.effectivePostTaxAnnualRate.toFixed(1)}% p.a.`],
    ['Monthly EMI', `${formatInrPlain(loanSummary.emi)}/mo`],
    ['Monthly SIP', `${formatInrPlain(portfolio.monthlySipTotal)}/mo`],
    ['Total Monthly Commitment', `${formatInrPlain(loanSummary.emi + portfolio.monthlySipTotal)}/mo`],
    ['Total Loan Cost (Interest + Fee)', formatInrPlain(comparison.totalLoanCost)],
    ['Post-Tax Investment Gain', formatInrPlain(comparison.totalInvestmentGain)],
    ['Net P/L (Gain - Loan Cost)', formatInrPlain(comparison.netGainMinusCost)],
    ['Final Portfolio Value', formatInrPlain(comparison.loanInvestFinalValue)],
  ]

  if (hasFullCashParity) {
    metrics.push([
      'Cash + Saved EMI Final Value',
      formatInrPlain(comparison.cashSavedEmiFinalValue),
    ])
  }

  const loanInputs: Array<[string, string]> = [
    ['Purchase Price', formatInrPlain(inputs.purchasePrice)],
    ['Down Payment', formatInrPlain(inputs.downPayment)],
    ['Loan Principal', formatInrPlain(loanSummary.loanAmount)],
    ['Tenure', `${inputs.tenureMonths} months (${(inputs.tenureMonths / 12).toFixed(2)} yrs)`],
    ['Interest Rate (p.a.)', `${inputs.interestRate}% (${inputs.interestType === 'flat' ? 'Flat' : 'Reducing'})`],
    ['Processing Fee', formatInrPlain(inputs.processingFee)],
  ]

  const buckets: ExportSummaryData['buckets'] = plan.buckets.map((bucket) => {
    const meta = BUCKET_META[bucket.type]
    const summary = portfolio.buckets.find((b) => b.type === bucket.type)
    return [
      meta.label,
      bucket.enabled ? 'Active' : 'Disabled',
      bucket.enabled
        ? `${formatInrPlain(bucket.amount)}${meta.isMonthly ? '/mo' : ''}`
        : '-',
      bucket.enabled ? `${bucket.returnRate}%` : '-',
      bucket.enabled
        ? `${bucket.taxRate}% (${meta.isAnnualTax ? 'Annual' : 'Redemption'})`
        : '-',
      summary ? formatInrPlain(summary.invested) : '-',
      summary ? formatInrPlain(summary.tax) : '-',
      summary ? formatInrPlain(summary.futureValue) : '-',
    ]
  })

  return { verdict, metrics, loanInputs, buckets }
}

export async function exportToPdf(data: ExportReportData): Promise<void> {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const autoTable = autoTableModule.default

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const summary = buildExportSummaryRows(data)
  const dateStamp = getExportDateStamp()

  doc.setFontSize(16)
  doc.text('Cash vs. Loan & Investment Report', 14, 16)
  doc.setFontSize(9)
  doc.setTextColor(100)
  doc.text(`Generated on ${dateStamp} | All amounts in INR`, 14, 22)

  doc.setFontSize(11)
  doc.setTextColor(20)
  doc.text(`Verdict: ${summary.verdict}`, 14, 30)

  autoTable(doc, {
    startY: 34,
    head: [['Key Metric', 'Value']],
    body: summary.metrics,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const afterMetricsY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 90

  autoTable(doc, {
    startY: afterMetricsY + 6,
    head: [['Loan Input', 'Value']],
    body: summary.loanInputs,
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const afterInputsY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 150

  autoTable(doc, {
    startY: afterInputsY + 6,
    head: [
      [
        'Bucket',
        'Status',
        'Allocation',
        'Return',
        'Tax',
        'Invested',
        'Tax Paid',
        'Post-Tax FV',
      ],
    ],
    body: summary.buckets,
    theme: 'striped',
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const granularity: ExportGranularity = data.granularity ?? 'yearly'
  const isMonthly = granularity === 'monthly'
  const periodCol = isMonthly ? 'Month' : 'Year'
  const granularityLabel = isMonthly ? 'Monthly' : 'Yearly'

  doc.addPage()
  doc.setFontSize(12)
  doc.text(`Comparison Schedule (${granularityLabel})`, 14, 15)
  autoTable(doc, {
    startY: 19,
    head: [
      [
        periodCol,
        'Loan Outflow',
        'Loan Cost',
        'Inv. Value',
        'Inv. Gain',
        'Net P/L',
      ],
    ],
    body: isMonthly
      ? data.comparison.monthlyTimeline.map((r) => [
          `M${r.month}`,
          formatInrPlain(r.cumulativeLoanOutflow),
          formatInrPlain(r.cumulativeLoanCost),
          formatInrPlain(r.loanInvestValue),
          formatInrPlain(r.investmentGain),
          formatInrPlain(r.gainMinusLoanCost),
        ])
      : data.comparison.yearlyTimeline.map((r) => [
          `Y${r.year}`,
          formatInrPlain(r.cumulativeLoanOutflow),
          formatInrPlain(r.cumulativeLoanCost),
          formatInrPlain(r.loanInvestValue),
          formatInrPlain(r.investmentGain),
          formatInrPlain(r.gainMinusLoanCost),
        ]),
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const afterCompY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 100

  autoTable(doc, {
    startY: afterCompY + 8,
    head: [[periodCol, 'Invested', 'Post-Tax Gain', 'Tax', 'Portfolio Value']],
    body: isMonthly
      ? data.portfolio.monthlyBreakdown.map((r) => [
          `M${r.month}`,
          formatInrPlain(r.invested),
          formatInrPlain(r.gain),
          formatInrPlain(r.tax),
          formatInrPlain(r.value),
        ])
      : data.portfolio.yearlyBreakdown.map((r) => [
          `Y${r.year}`,
          formatInrPlain(r.invested),
          formatInrPlain(r.gain),
          formatInrPlain(r.tax),
          formatInrPlain(r.value),
        ]),
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const afterPortY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 180

  autoTable(doc, {
    startY: afterPortY + 8,
    head: [[periodCol, 'Principal Paid', 'Interest Paid', 'Outflow', 'Balance']],
    body: isMonthly
      ? data.loanSummary.monthlyBreakdown.map((r) => [
          `M${r.month}`,
          formatInrPlain(r.principalPaid),
          formatInrPlain(r.interestPaid),
          formatInrPlain(r.cumulativeOutflow),
          formatInrPlain(r.remainingBalance),
        ])
      : data.loanSummary.yearlyBreakdown.map((r) => [
          `Y${r.year}`,
          formatInrPlain(r.principalPaid),
          formatInrPlain(r.interestPaid),
          formatInrPlain(r.cumulativeOutflow),
          formatInrPlain(r.remainingBalance),
        ]),
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  doc.save(`emi-vs-investment-report-${dateStamp}.pdf`)
}

export async function exportToExcel(data: ExportReportData): Promise<void> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  const summary = buildExportSummaryRows(data)
  const dateStamp = getExportDateStamp()

  const summaryRows: Array<Array<string | number>> = [
    ['Cash vs. Loan & Investment Report'],
    ['Generated On', dateStamp],
    ['Verdict', summary.verdict],
    [],
    ['Key Metrics', 'Value'],
    ...summary.metrics,
    [],
    ['Loan Inputs', 'Value'],
    ...summary.loanInputs,
    [],
    [
      'Investment Bucket',
      'Status',
      'Allocation',
      'Return (p.a.)',
      'Tax Rate',
      'Invested',
      'Tax Paid',
      'Post-Tax FV',
    ],
    ...summary.buckets,
  ]

  const appendSheet = (
    name: string,
    rows: Array<Array<string | number>>,
    colWidths: number[],
  ) => {
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = colWidths.map((wch) => ({ wch }))
    XLSX.utils.book_append_sheet(wb, ws, name)
  }

  appendSheet('Summary', summaryRows, [32, 24, 18, 14, 24, 18, 18, 18])

  appendSheet(
    'Comparison (Yearly)',
    [
      [
        'Year',
        'Loan Outflow',
        'Loan Cost',
        'Inv. Value',
        'Inv. Gain',
        'Net P/L',
        'Cash + Saved EMI',
      ],
      ...data.comparison.yearlyTimeline.map((r) => [
        r.year,
        round2(r.cumulativeLoanOutflow),
        round2(r.cumulativeLoanCost),
        round2(r.loanInvestValue),
        round2(r.investmentGain),
        round2(r.gainMinusLoanCost),
        round2(r.cashSavedEmiValue),
      ]),
    ],
    [8, 16, 16, 16, 16, 16, 18],
  )

  appendSheet(
    'Comparison (Monthly)',
    [
      [
        'Month',
        'Loan Outflow',
        'Loan Cost',
        'Inv. Value',
        'Inv. Gain',
        'Net P/L',
        'Cash + Saved EMI',
      ],
      ...data.comparison.monthlyTimeline.map((r) => [
        r.month,
        round2(r.cumulativeLoanOutflow),
        round2(r.cumulativeLoanCost),
        round2(r.loanInvestValue),
        round2(r.investmentGain),
        round2(r.gainMinusLoanCost),
        round2(r.cashSavedEmiValue),
      ]),
    ],
    [8, 16, 16, 16, 16, 16, 18],
  )

  appendSheet(
    'Portfolio (Yearly)',
    [
      [
        'Year',
        'Invested',
        'Pre-Tax Value',
        'Tax',
        'Post-Tax Value',
        'Gain',
        'FD',
        'Bond',
        'SIP',
        'Lump Sum MF',
      ],
      ...data.portfolio.yearlyBreakdown.map((r) => [
        r.year,
        round2(r.invested),
        round2(r.preTaxValue),
        round2(r.tax),
        round2(r.value),
        round2(r.gain),
        round2(r.byType.fd),
        round2(r.byType.bond),
        round2(r.byType.sip),
        round2(r.byType.lumpsum_mf),
      ]),
    ],
    [8, 16, 16, 14, 16, 16, 14, 14, 14, 16],
  )

  appendSheet(
    'Portfolio (Monthly)',
    [
      ['Month', 'Invested', 'Pre-Tax Value', 'Tax', 'Post-Tax Value', 'Gain'],
      ...data.portfolio.monthlyBreakdown.map((r) => [
        r.month,
        round2(r.invested),
        round2(r.preTaxValue),
        round2(r.tax),
        round2(r.value),
        round2(r.gain),
      ]),
    ],
    [8, 16, 16, 14, 16, 16],
  )

  appendSheet(
    'Loan (Yearly)',
    [
      ['Year', 'Principal Paid', 'Interest Paid', 'Cumulative Outflow', 'Remaining Balance'],
      ...data.loanSummary.yearlyBreakdown.map((r) => [
        r.year,
        round2(r.principalPaid),
        round2(r.interestPaid),
        round2(r.cumulativeOutflow),
        round2(r.remainingBalance),
      ]),
    ],
    [8, 16, 16, 20, 18],
  )

  appendSheet(
    'Loan (Monthly)',
    [
      ['Month', 'EMI Paid', 'Principal Paid', 'Interest Paid', 'Cumulative Outflow', 'Remaining Balance'],
      ...data.loanSummary.monthlyBreakdown.map((r) => [
        r.month,
        round2(r.emiPaid),
        round2(r.principalPaid),
        round2(r.interestPaid),
        round2(r.cumulativeOutflow),
        round2(r.remainingBalance),
      ]),
    ],
    [8, 14, 16, 16, 20, 18],
  )

  XLSX.writeFile(wb, `emi-vs-investment-report-${dateStamp}.xlsx`)
}

export interface DailyLoanExportData {
  inputs: import('@/lib/dailyLoanStorage').DailyLoanInputs
  summary: import('@/lib/dailyLoanCalculator').DailyLoanSummary
  granularity?: 'weekly' | 'daily'
}

export async function exportDailyLoanToPdf(
  data: DailyLoanExportData,
): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const dateStamp = getExportDateStamp()
  const { inputs, summary } = data
  const isDaily = data.granularity === 'daily'

  doc.setFontSize(15)
  doc.text('Daily Finance (Local Lending) Report', 14, 16)
  doc.setFontSize(9)
  doc.setTextColor(100)
  doc.text(
    `Generated ${dateStamp} | ${formatInrPlain(inputs.dailyCollection)}/day for ${inputs.collectionDays} days (7 days/wk)`,
    14,
    22,
  )

  autoTable(doc, {
    startY: 27,
    head: [['Metric', 'Value']],
    body: [
      ['Sanctioned Loan Amount', formatInrPlain(inputs.loanAmount)],
      ['Upfront Deduction (Cut)', formatInrPlain(inputs.upfrontDeduction)],
      ['Net Disbursed', formatInrPlain(summary.netDisbursed)],
      ['Daily Collection (7 days/wk)', `${formatInrPlain(inputs.dailyCollection)}/day`],
      ['Collection Tenure', `${inputs.collectionDays} days`],
      ['Total Repayable', formatInrPlain(summary.totalRepayment)],
      ['Total Interest / Cost', formatInrPlain(summary.totalCost)],
      ['Flat Rate (Period)', `${summary.flatPeriodRatePercent.toFixed(2)}%`],
      ['Effective APR (Daily Reducing)', `${summary.effectiveAprPercent.toFixed(2)}% p.a.`],
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? 110

  autoTable(doc, {
    startY: afterSummaryY + 8,
    head: [
      [
        isDaily ? 'Day' : 'Week',
        'Collected',
        'Principal',
        'Interest',
        'Balance',
      ],
    ],
    body: isDaily
      ? summary.dailyBreakdown.map((r) => [
          `Day ${r.day}`,
          formatInrPlain(r.collection),
          formatInrPlain(r.principalPaid),
          formatInrPlain(r.interestPaid),
          formatInrPlain(r.remainingBalance),
        ])
      : summary.weeklyBreakdown.map((r) => [
          `W${r.week} (${r.dayRange})`,
          formatInrPlain(r.totalCollected),
          formatInrPlain(r.principalPaid),
          formatInrPlain(r.interestPaid),
          formatInrPlain(r.remainingBalance),
        ]),
    theme: 'striped',
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [30, 41, 59] },
  })

  doc.save(`daily-finance-report-${dateStamp}.pdf`)
}

export async function exportDailyLoanToExcel(
  data: DailyLoanExportData,
): Promise<void> {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  const dateStamp = getExportDateStamp()
  const { inputs, summary } = data

  const appendSheet = (
    name: string,
    rows: Array<Array<string | number>>,
    colWidths: number[],
  ) => {
    const ws = XLSX.utils.aoa_to_sheet(rows)
    ws['!cols'] = colWidths.map((wch) => ({ wch }))
    XLSX.utils.book_append_sheet(wb, ws, name)
  }

  appendSheet(
    'Summary',
    [
      ['Daily Finance (Local Lending) Report'],
      ['Generated On', dateStamp],
      [],
      ['Metric', 'Value'],
      ['Sanctioned Loan Amount', round2(inputs.loanAmount)],
      ['Upfront Deduction (Cut)', round2(inputs.upfrontDeduction)],
      ['Net Disbursed', round2(summary.netDisbursed)],
      ['Daily Collection (7 days/wk)', round2(inputs.dailyCollection)],
      ['Collection Days', inputs.collectionDays],
      ['Total Repayable', round2(summary.totalRepayment)],
      ['Total Interest / Cost', round2(summary.totalCost)],
      ['Flat Rate (% over period)', round2(summary.flatPeriodRatePercent)],
      ['Effective APR (% p.a.)', round2(summary.effectiveAprPercent)],
    ],
    [30, 22],
  )

  appendSheet(
    'Weekly Schedule',
    [
      [
        'Week',
        'Days',
        'Collected',
        'Principal Paid',
        'Interest Paid',
        'Cumulative Collected',
        'Remaining Balance',
      ],
      ...summary.weeklyBreakdown.map((r) => [
        r.week,
        r.dayRange,
        round2(r.totalCollected),
        round2(r.principalPaid),
        round2(r.interestPaid),
        round2(r.cumulativeCollected),
        round2(r.remainingBalance),
      ]),
    ],
    [8, 14, 14, 16, 16, 20, 18],
  )

  appendSheet(
    'Daily Schedule',
    [
      [
        'Day',
        'Collected',
        'Principal Paid',
        'Interest Paid',
        'Cumulative Collected',
        'Remaining Balance',
      ],
      ...summary.dailyBreakdown.map((r) => [
        r.day,
        round2(r.collection),
        round2(r.principalPaid),
        round2(r.interestPaid),
        round2(r.cumulativeCollected),
        round2(r.remainingBalance),
      ]),
    ],
    [8, 14, 16, 16, 20, 18],
  )

  XLSX.writeFile(wb, `daily-finance-report-${dateStamp}.xlsx`)
}
