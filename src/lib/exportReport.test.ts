import { describe, expect, it, vi } from 'vitest'
import { calculateComparison } from './comparisonCalculator'
import { buildExportSummaryRows, exportToExcel, exportToPdf } from './exportReport'
import { calculatePortfolioSummary } from './investmentCalculator'
import { DEFAULT_INVESTMENT_PLAN } from './investmentStorage'
import { calculateLoanSummary } from './loanCalculator'
import { DEFAULT_LOAN_INPUTS } from './loanStorage'

function buildSampleReportData() {
  const inputs = { ...DEFAULT_LOAN_INPUTS }
  const plan = { ...DEFAULT_INVESTMENT_PLAN, tenureMonths: inputs.tenureMonths }
  const loanSummary = calculateLoanSummary(inputs)
  const portfolio = calculatePortfolioSummary(plan)
  const comparison = calculateComparison(inputs, loanSummary, plan, portfolio)
  return { inputs, plan, loanSummary, portfolio, comparison }
}

describe('exportReport', () => {
  it('builds summary rows with full cash parity verdict and all 4 buckets', () => {
    const data = buildSampleReportData()
    const summary = buildExportSummaryRows(data)

    expect(summary.verdict).toContain('Loan + Invest Wins')
    expect(summary.metrics.some(([k]) => k === 'Cash + Saved EMI Final Value')).toBe(
      true,
    )
    expect(summary.loanInputs).toHaveLength(6)
    expect(summary.buckets).toHaveLength(4)
  })

  it('builds net P/L verdict when lump sum is below loan principal', () => {
    const inputs = { ...DEFAULT_LOAN_INPUTS }
    const plan = {
      tenureMonths: inputs.tenureMonths,
      buckets: DEFAULT_INVESTMENT_PLAN.buckets.map((b) =>
        b.type === 'fd' ? b : { ...b, enabled: false },
      ),
    }
    const loanSummary = calculateLoanSummary(inputs)
    const portfolio = calculatePortfolioSummary(plan)
    const comparison = calculateComparison(inputs, loanSummary, plan, portfolio)

    const summary = buildExportSummaryRows({
      inputs,
      plan,
      loanSummary,
      portfolio,
      comparison,
    })

    expect(summary.verdict).toContain('Net Loss')
    expect(summary.metrics.some(([k]) => k === 'Cash + Saved EMI Final Value')).toBe(
      false,
    )
  })

  it('exports Excel workbook with all 7 expected sheets', async () => {
    const writeFileSpy = vi.fn()
    vi.doMock('xlsx', async () => {
      const actual = await vi.importActual<typeof import('xlsx')>('xlsx')
      return {
        ...actual,
        writeFile: writeFileSpy,
      }
    })

    const data = buildSampleReportData()
    await exportToExcel(data)

    expect(writeFileSpy).toHaveBeenCalledTimes(1)
    const [wb, filename] = writeFileSpy.mock.calls[0]
    expect(filename).toMatch(/^emi-vs-investment-report-\d{4}-\d{2}-\d{2}\.xlsx$/)
    expect(wb.SheetNames).toEqual([
      'Summary',
      'Comparison (Yearly)',
      'Comparison (Monthly)',
      'Portfolio (Yearly)',
      'Portfolio (Monthly)',
      'Loan (Yearly)',
      'Loan (Monthly)',
    ])
    vi.doUnmock('xlsx')
  })

  it('exports PDF document without throwing', async () => {
    const saveMock = vi.fn()
    vi.doMock('jspdf', () => ({
      jsPDF: vi.fn(function MockJsPDF() {
        return {
          setFontSize: vi.fn(),
          setTextColor: vi.fn(),
          text: vi.fn(),
          addPage: vi.fn(),
          save: saveMock,
        }
      }),
    }))
    vi.doMock('jspdf-autotable', () => ({
      default: vi.fn(),
    }))

    const data = buildSampleReportData()
    await exportToPdf(data)

    expect(saveMock).toHaveBeenCalledTimes(1)
    expect(saveMock.mock.calls[0][0]).toMatch(
      /^emi-vs-investment-report-\d{4}-\d{2}-\d{2}\.pdf$/,
    )
    vi.doUnmock('jspdf')
    vi.doUnmock('jspdf-autotable')
  })

  it('exports monthly rows in PDF when granularity is monthly', async () => {
    const saveMock = vi.fn()
    const autoTableMock = vi.fn()
    vi.doMock('jspdf', () => ({
      jsPDF: vi.fn(function MockJsPDF() {
        return {
          setFontSize: vi.fn(),
          setTextColor: vi.fn(),
          text: vi.fn(),
          addPage: vi.fn(),
          save: saveMock,
        }
      }),
    }))
    vi.doMock('jspdf-autotable', () => ({
      default: autoTableMock,
    }))

    const data = buildSampleReportData()
    await exportToPdf({ ...data, granularity: 'monthly' })

    const compCall = autoTableMock.mock.calls[3][1]
    expect(compCall.head[0][0]).toBe('Month')
    expect(compCall.body).toHaveLength(data.comparison.monthlyTimeline.length)
    expect(compCall.body[0][0]).toBe('M1')

    vi.doUnmock('jspdf')
    vi.doUnmock('jspdf-autotable')
  })
})
