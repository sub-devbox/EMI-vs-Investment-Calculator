import type { LoanInputs } from '@/lib/loanStorage'

export interface LoanMonthlyRow {
  month: number
  emiPaid: number
  principalPaid: number
  interestPaid: number
  cumulativeOutflow: number
  remainingBalance: number
}

export interface LoanYearlyRow {
  year: number
  principalPaid: number
  interestPaid: number
  cumulativeOutflow: number
  remainingBalance: number
}

export interface LoanSummary {
  loanAmount: number
  emi: number
  totalInterest: number
  processingFee: number
  totalCost: number
  totalPayment: number
  monthlyBreakdown: LoanMonthlyRow[]
  yearlyBreakdown: LoanYearlyRow[]
}

export function calculateLoanSummary(inputs: LoanInputs): LoanSummary {
  const purchasePrice = Math.max(0, inputs.purchasePrice)
  const downPayment = Math.min(purchasePrice, Math.max(0, inputs.downPayment))
  const loanAmount = Math.max(0, purchasePrice - downPayment)
  const tenureMonths = Math.max(1, Math.round(inputs.tenureMonths))
  const interestRate = Math.max(0, inputs.interestRate)
  const interestType = inputs.interestType ?? 'reducing'
  const processingFee = Math.max(0, inputs.processingFee)

  const monthlyRate = interestRate / (12 * 100)
  const flatMonthlyPrincipal = loanAmount / tenureMonths
  const flatMonthlyInterest = loanAmount * monthlyRate

  let emi = 0
  if (loanAmount > 0) {
    if (interestType === 'flat') {
      emi = flatMonthlyPrincipal + flatMonthlyInterest
    } else if (monthlyRate === 0) {
      emi = loanAmount / tenureMonths
    } else {
      const factor = Math.pow(1 + monthlyRate, tenureMonths)
      emi = (loanAmount * monthlyRate * factor) / (factor - 1)
    }
  }

  const monthlyBreakdown: LoanMonthlyRow[] = []
  const yearlyBreakdown: LoanYearlyRow[] = []

  let balance = loanAmount
  let cumulativeOutflow = processingFee
  let totalInterest = 0
  let yearPrincipal = 0
  let yearInterest = 0

  for (let month = 1; month <= tenureMonths; month++) {
    let emiPaid = 0
    let principalPaid = 0
    let interestPaid = 0

    if (balance > 0) {
      if (interestType === 'flat') {
        interestPaid = flatMonthlyInterest
        principalPaid =
          month === tenureMonths
            ? balance
            : Math.min(balance, flatMonthlyPrincipal)
      } else {
        interestPaid = monthlyRate === 0 ? 0 : balance * monthlyRate
        principalPaid = Math.min(balance, emi - interestPaid)
      }
      balance = Math.max(0, balance - principalPaid)
      emiPaid = emi
      cumulativeOutflow += emi
      totalInterest += interestPaid
    }

    yearPrincipal += principalPaid
    yearInterest += interestPaid

    monthlyBreakdown.push({
      month,
      emiPaid,
      principalPaid,
      interestPaid,
      cumulativeOutflow,
      remainingBalance: balance,
    })

    if (month % 12 === 0 || month === tenureMonths) {
      yearlyBreakdown.push({
        year: Math.ceil(month / 12),
        principalPaid: yearPrincipal,
        interestPaid: yearInterest,
        cumulativeOutflow,
        remainingBalance: balance,
      })
      yearPrincipal = 0
      yearInterest = 0
    }
  }

  const totalCost = totalInterest + processingFee
  const totalPayment = loanAmount + totalCost

  return {
    loanAmount,
    emi,
    totalInterest,
    processingFee,
    totalCost,
    totalPayment,
    monthlyBreakdown,
    yearlyBreakdown,
  }
}
