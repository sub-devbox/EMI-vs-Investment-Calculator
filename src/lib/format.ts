export function getCurrencySymbol(): string {
  return '₹'
}

export function formatCurrency(
  amount: number,
  maximumFractionDigits = 0,
): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits,
  }).format(amount)
}

export function formatCompactCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount)
}

/**
 * Formats a numeric value with Indian comma thousands separators (2,2,3 grouping).
 */
export function formatWithCommas(
  value: number,
  maximumFractionDigits = 2,
): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits,
  }).format(value)
}

/**
 * Formats a raw numeric input string with Indian comma separators while
 * preserving an in-progress trailing decimal point or fractional digits.
 */
export function formatRawNumberWithCommas(raw: string): string {
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.]/g, '')
  if (cleaned === '') return ''

  const dotIndex = cleaned.indexOf('.')
  const intDigits = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex)
  const decDigits =
    dotIndex === -1 ? null : cleaned.slice(dotIndex + 1).replace(/\./g, '')

  const formattedInt =
    intDigits === ''
      ? '0'
      : new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(
          Number(intDigits),
        )

  return decDigits === null ? formattedInt : `${formattedInt}.${decDigits}`
}
