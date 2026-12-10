import {
  getEffectiveTaxRate,
  type ComparisonResult,
  type TaxMode,
} from '@/lib/calculator'
import { formatWithCommas } from '@/lib/format'
import type { CurrencyCode, ScenarioData } from '@/lib/scenarioJson'

function formatPdfCurrency(amount: number, currency: CurrencyCode): string {
  const sign = amount < 0 ? '-' : ''
  const absFormatted = formatWithCommas(Math.abs(Math.round(amount)), currency, 0)
  const prefix =
    currency === 'INR' ? 'Rs. ' : currency === 'USD' ? '$' : 'EUR '
  return `${sign}${prefix}${absFormatted}`
}

function formatTaxLabel(
  taxMode: TaxMode,
  taxRate: number,
  holdingMonths: number,
): string {
  switch (taxMode) {
    case 'none':
      return 'No Tax (0%)'
    case 'equity_auto':
    case 'equity_ltcg':
      return holdingMonths <= 12
        ? 'Equity STCG (20%)'
        : 'Equity LTCG (12.5%)'
    case 'equity_stcg':
      return 'Equity STCG (20%)'
    case 'fd_annual':
    case 'debt_slab':
      return `FD Annual Tax (${getEffectiveTaxRate(taxMode, taxRate)}%)`
    case 'debt_redemption':
      return `Debt MF Redemption (${getEffectiveTaxRate(taxMode, taxRate)}%)`
    case 'custom':
      return `Custom (${taxRate}%)`
  }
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
  const {
    loan,
    investment,
    netProfit,
    winner,
    breakEvenReturnRate,
    sipAlternativeValue,
  } = result

  const pageWidth = doc.internal.pageSize.getWidth()
  let y = 16

  // Title & timestamp
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.setTextColor(17, 24, 39)
  doc.text('Cash vs. Loan & Investment Report', 14, y)

  y += 6
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(107, 114, 128)
  const taxSummary = formatTaxLabel(
    invInput.taxMode,
    invInput.taxRate,
    invInput.tenureMonths,
  )
  doc.text(
    `Generated on ${new Date().toLocaleDateString()} | Currency: ${currency} | Tax: ${taxSummary}`,
    14,
    y,
  )

  // Verdict banner
  y += 6
  const absNet = formatPdfCurrency(Math.abs(netProfit), currency)
  const verdictText =
    winner === 'loan_invest'
      ? `Verdict: Loan + Invest wins — ${absNet} post-tax advantage`
      : winner === 'cash'
        ? `Verdict: Paying Cash + SIP wins — saves ${absNet} post-tax`
        : 'Verdict: Break-even — both options yield roughly the same outcome'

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
  doc.setFontSize(8.5)
  doc.setTextColor(55, 65, 81)
  const breakEvenLabel =
    breakEvenReturnRate !== null
      ? `Post-tax break-even: ${breakEvenReturnRate.toFixed(2)}% p.a.`
      : 'Post-tax break-even: N/A'
  const irrLabel =
    loan.effectiveIrrRate !== null
      ? `Loan IRR: ${loan.effectiveIrrRate.toFixed(2)}%`
      : 'Loan IRR: N/A'
  doc.text(
    `${breakEvenLabel}  |  ${irrLabel}  |  Path A SIP: ${formatPdfCurrency(sipAlternativeValue, currency)}`,
    18,
    y + 12.5,
  )

  y += 22

  if (result.liquidity.breached) {
    doc.setFillColor(254, 243, 199)
    doc.roundedRect(14, y, pageWidth - 28, 10, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(146, 64, 14)
    doc.text(
      `Liquidity Breach in Path A: Cash reserve drops to ${formatPdfCurrency(result.liquidity.cashRemainingAfterPurchase, currency)} (short by ${formatPdfCurrency(result.liquidity.shortfall, currency)}).`,
      18,
      y + 6.5,
    )
    y += 14
  }

  const feeLabel = loanInput.feeGstEnabled
    ? `${formatPdfCurrency(loan.effectiveFee, currency)} (incl. 18% GST)`
    : formatPdfCurrency(loan.effectiveFee, currency)

  const foreclosureLabel =
    loanInput.foreclosureMonth !== null
      ? `Month ${loanInput.foreclosureMonth} (${loanInput.foreclosurePenaltyPercent}% penalty)`
      : 'Full tenure'

  // Parameters & Key Metrics side-by-side summary table (182mm total width)
  autoTable(doc, {
    startY: y,
    margin: { left: 14, right: 14 },
    head: [['Input Parameters', 'Value', 'Key Financial Metrics', 'Value']],
    body: [
      [
        'Purchase Price / Down Pmt',
        `${formatPdfCurrency(loan.carPrice, currency)} (${loanInput.downPaymentPercent}%)`,
        'Monthly EMI',
        formatPdfCurrency(loan.emi, currency),
      ],
      [
        'Loan Principal & Tenure',
        `${formatPdfCurrency(loan.loanPrincipal, currency)} / ${loanInput.tenureMonths}m`,
        'Total Interest + Fees',
        formatPdfCurrency(loan.totalCost, currency),
      ],
      [
        'Interest Rate & Foreclosure',
        `${loanInput.interestRate}% p.a. | ${foreclosureLabel}`,
        'Total Loan Outflow',
        formatPdfCurrency(loan.totalPayment, currency),
      ],
      [
        'Processing Fee',
        feeLabel,
        'Post-Tax Lump-Sum Corpus',
        formatPdfCurrency(investment.postTaxFutureValue, currency),
      ],
      [
        'Investment & Return',
        `${formatPdfCurrency(invInput.amount, currency)} @ ${invInput.returnRate}% (${invInput.tenureMonths}m)`,
        'Post-Tax Lump-Sum Gain',
        `+${formatPdfCurrency(investment.postTaxGain, currency)}`,
      ],
      [
        'Tax Treatment',
        taxSummary,
        'Net Advantage (Post-Tax)',
        `${netProfit > 0 ? '+' : ''}${formatPdfCurrency(netProfit, currency)}`,
      ],
    ],
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, valign: 'top' },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 42 },
      1: { cellWidth: 49, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 45 },
      3: { cellWidth: 46, halign: 'right', fontStyle: 'bold' },
    },
  })

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? y + 50

  // Yearly Breakdown Table (182mm total width)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(17, 24, 39)
  doc.text('Year-by-Year Breakdown (Post-Tax)', 14, afterSummaryY + 8)

  autoTable(doc, {
    startY: afterSummaryY + 11,
    margin: { left: 14, right: 14 },
    rowPageBreak: 'avoid',
    head: [
      [
        'Year',
        'Post-Tax Corpus',
        'Post-Tax Gain',
        'Loan Outflow',
        'Loan Cost',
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
    styles: { fontSize: 8, cellPadding: 2, valign: 'top' },
    headStyles: { fillColor: [30, 41, 59], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 33, halign: 'right' },
      2: { cellWidth: 31, halign: 'right' },
      3: { cellWidth: 33, halign: 'right' },
      4: { cellWidth: 32, halign: 'right' },
      5: { cellWidth: 33, halign: 'right' },
    },
  })

  const afterYearlyY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
      ?.finalY ?? afterSummaryY + 60

  // Monthly Breakdown Table (182mm total width, fixed widths prevent cell wrapping/swapping)
  let monthlyStartY = afterYearlyY + 10
  if (monthlyStartY > 235) {
    doc.addPage()
    monthlyStartY = 16
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(17, 24, 39)
  doc.text('Month-by-Month Breakdown (Post-Tax)', 14, monthlyStartY)

  autoTable(doc, {
    startY: monthlyStartY + 3,
    margin: { left: 14, right: 14 },
    rowPageBreak: 'avoid',
    head: [
      [
        'Mo',
        'Inv. Corpus',
        'Inv. Gain',
        'Loan Outflow',
        'Loan Cost',
        'Rem. Loan',
        'Saved SIP',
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
    styles: {
      fontSize: 7.5,
      cellPadding: 1.5,
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 14 },
      1: { cellWidth: 28, halign: 'right' },
      2: { cellWidth: 27, halign: 'right' },
      3: { cellWidth: 28, halign: 'right' },
      4: { cellWidth: 27, halign: 'right' },
      5: { cellWidth: 29, halign: 'right' },
      6: { cellWidth: 29, halign: 'right' },
    },
  })

  doc.save(filename)
}
