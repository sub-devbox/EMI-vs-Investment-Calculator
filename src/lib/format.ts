import type { CurrencyCode } from '@/lib/scenarioJson'

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { locale: string; currency: CurrencyCode; symbol: string }
> = {
  INR: { locale: 'en-IN', currency: 'INR', symbol: '₹' },
  USD: { locale: 'en-US', currency: 'USD', symbol: '$' },
  EUR: { locale: 'de-DE', currency: 'EUR', symbol: '€' },
}

export function getCurrencySymbol(code: CurrencyCode): string {
  return CURRENCY_CONFIG[code].symbol
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  maximumFractionDigits = 0,
): string {
  const cfg = CURRENCY_CONFIG[currency]
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    maximumFractionDigits,
  }).format(amount)
}

export function formatCompactCurrency(
  amount: number,
  currency: CurrencyCode,
): string {
  const cfg = CURRENCY_CONFIG[currency]
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount)
}

/**
 * Formats a numeric value with comma thousands separators
 * (Indian 2,2,3 grouping for INR; standard 3,3 grouping for USD/EUR).
 */
export function formatWithCommas(
  value: number,
  currency: CurrencyCode,
  maximumFractionDigits = 2,
): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US'
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits,
  }).format(value)
}

/**
 * Formats a raw numeric input string with comma separators while preserving
 * an in-progress trailing decimal point or fractional digits.
 */
export function formatRawNumberWithCommas(
  raw: string,
  currency: CurrencyCode,
): string {
  const cleaned = raw.replace(/,/g, '').replace(/[^\d.]/g, '')
  if (cleaned === '') return ''

  const dotIndex = cleaned.indexOf('.')
  const intDigits = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex)
  const decDigits =
    dotIndex === -1 ? null : cleaned.slice(dotIndex + 1).replace(/\./g, '')

  const locale = currency === 'INR' ? 'en-IN' : 'en-US'
  const formattedInt =
    intDigits === ''
      ? '0'
      : new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(
          Number(intDigits),
        )

  return decDigits === null ? formattedInt : `${formattedInt}.${decDigits}`
}
