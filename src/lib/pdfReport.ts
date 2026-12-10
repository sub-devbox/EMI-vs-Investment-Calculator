import type { ComparisonResult } from '@/lib/calculator'
import { formatWithCommas } from '@/lib/format'
import type { CurrencyCode, ScenarioData } from '@/lib/scenarioJson'

function formatPdfCurrency(amount: number, currency: CurrencyCode): string {
  const sign = amount < 0 ? '-' : ''
  const absFormatted = formatWithCommas(Math.abs(Math.round(amount)), currency, 0)
  const prefix =
    currency === 'INR' ? 'Rs. ' : currency === 'USD' ? '$' : 'EUR '
  return `${sign}${prefix}${absFormatted}`
}

/**
 * Generates and downloads a structured PDF report using lazy-loaded jsPDF.
 */
export async function exportPdfReport(
  scenario: ScenarioData,
  result: ComparisonResult,
  filename = 'emi-vs-investment-report.pdf',
): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ])

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const { currency, loan: loanInput, investment: invInput } = scenario
  const { loan, investment, netProfit, winner, breakEvenReturnRate, sipAlternativeValue } =
    result

  const pageWidth = doc.internal.pageSize.getWidth()
  let y = 16

  // Title & timestamp
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(17, 24, 39)
  doc.text('Car Cash vs. Loan & Investment Report', 14, y)

  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(107, 114, 128)
  doc.text(
    `Generated on ${new Date().toLocaleDateString()} | Currency: ${currency}`,
    14,
    y,
  )

  // Verdict banner
  y += 6
  const absNet = formatPdfCurrency(Math.abs(netProfit), currency)
  const verdictText =
    winner === 'loan_invest'
      ? `Verdict: Loan + Invest wins — makes you ${absNet} richer`
      : winner === 'cash'
        ? `Verdict: Paying Cash wins — saves you ${absNet}`
        : 'Verdict: Break-even — both options cost roughly the same'

  const bannerFill: [number, number, number] =
    winner === 'loan_invest'
      ? [236, 253, 245]
      : winner === 'cash'
        ? [255, 241, 242]
        : [243, 244, 246]
  const bannerText: [number, number, number] =
    winner === 'loan_invest'
      ? [6, 95, 70]
      : winner === 'cash'
        ? [159, 18, 57]
        : [31, 41, 55]

  doc.setFillColor(...bannerFill)
  doc.roundedRect(14, y, pageWidth - 28, 16, 2, 2, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(...bannerText)
  doc.text(verdictText, 18, y + 6.5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(55, 65, 81)
  const breakEvenLabel =
    breakEvenReturnRate !== null
      ? `Break-even return: ${breakEvenReturnRate.toFixed(2)}% p.a.`
      : 'Break-even return: N/A'
  doc.text(
    `${breakEvenLabel}  |  Cash + Saved EMI SIP: ${formatPdfCurrency(sipAlternativeValue, currency)}`,
    18,
    y + 12.5,
  )

  y += 22

  // Parameters & Key Metrics side-by-side summary table
  autoTable(doc, {
    startY: y,
    head: [['Input Parameters', 'Value', 'Key Financial Metrics', 'Value']],
    body: [
      [
        'Loan Amount',
        formatPdfCurrency(loanInput.amount, currency),
        'Monthly EMI',
        formatPdfCurrency(loan.emi, currency),
      ],
      [
        'Loan Tenure',
        `${loanInput.tenureMonths} months (${(loanInput.tenureMonths / 12).toFixed(1)} yrs)`,
        'Total Interest + Fee',
        formatPdfCurrency(loan.totalCost, currency),
      ],
      [
        'Loan Interest Rate',
        `${loanInput.interestRate}% p.a.`,
        'Total Loan Outflow',
        formatPdfCurrency(loan.totalPayment, currency),
      ],
      [
        'Processing Fee',
        formatPdfCurrency(loanInput.processingFee, currency),
        'Investment Final Value',
        formatPdfCurrency(investment.futureValue, currency),
      ],
      [
        'Investment Amount',
        formatPdfCurrency(invInput.amount, currency),
        'Investment Gain',
        `+${formatPdfCurrency(investment.totalGain, currency)}`,
      ],
      [
        'Investment Tenure & Return',
        `${invInput.tenureMonths}m @ ${invInput.returnRate}% p.a.`,
        'Net Profit (Advantage)',
        `${netProfit > 0 ? '+' : ''}${formatPdfCurrency(netProfit, currency)}`,
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right', fontStyle: 'bold' },
    },
  })

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? y + 50

  // Yearly Breakdown Table
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(17, 24, 39)
  doc.text('Year-by-Year Breakdown', 14, afterSummaryY + 8)

  autoTable(doc, {
    startY: afterSummaryY + 11,
    head: [
      [
        'Year',
        'Investment Corpus',
        'Investment Gain',
        'Loan Outflow',
        'Loan Cost (Int+Fee)',
        'Saved EMI SIP',
      ],
    ],
    body: result.timeline.map((row) => [
      `Year ${row.year}`,
      formatPdfCurrency(row.investmentCorpus, currency),
      `+${formatPdfCurrency(row.investmentGain, currency)}`,
      formatPdfCurrency(row.cumulativeLoanOutflow, currency),
      formatPdfCurrency(row.loanCostToDate, currency),
      formatPdfCurrency(row.sipCorpus, currency),
    ]),
    theme: 'striped',
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
  })

  const afterYearlyY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? afterSummaryY + 60

  // Monthly Breakdown Table (starts on new page if little space left)
  let monthlyStartY = afterYearlyY + 10
  if (monthlyStartY > 235) {
    doc.addPage()
    monthlyStartY = 16
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(17, 24, 39)
  doc.text('Month-by-Month Breakdown', 14, monthlyStartY)

  autoTable(doc, {
    startY: monthlyStartY + 3,
    head: [
      [
        'Month',
        'Investment Corpus',
        'Investment Gain',
        'Loan Outflow',
        'Loan Cost',
        'Remaining Loan',
        'Saved EMI SIP',
      ],
    ],
    body: result.monthlyTimeline.map((row) => [
      `M${row.month}`,
      formatPdfCurrency(row.investmentCorpus, currency),
      `+${formatPdfCurrency(row.investmentGain, currency)}`,
      formatPdfCurrency(row.cumulativeLoanOutflow, currency),
      formatPdfCurrency(row.loanCostToDate, currency),
      formatPdfCurrency(row.remainingLoanBalance, currency),
      formatPdfCurrency(row.sipCorpus, currency),
    ]),
    theme: 'striped',
    styles: { fontSize: 7.5, cellPadding: 1.8 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  })

  doc.save(filename)
}
