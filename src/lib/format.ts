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
