import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_LOAN_INPUTS,
  LOAN_STORAGE_KEY,
  loadLoanInputs,
  resetLoanInputs,
  sanitizeLoanInputs,
  saveLoanInputs,
} from './loanStorage'

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
  }
}

describe('loanStorage', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: createMemoryStorage() },
      configurable: true,
    })
  })

  it('returns defaults when localStorage is empty', () => {
    expect(loadLoanInputs()).toEqual(DEFAULT_LOAN_INPUTS)
  })

  it('round-trips saved inputs through localStorage', () => {
    const custom = {
      purchasePrice: 1_500_000,
      downPayment: 300_000,
      tenureMonths: 48,
      interestRate: 8.75,
      interestType: 'flat' as const,
      processingFee: 10_000,
    }
    saveLoanInputs(custom)
    expect(loadLoanInputs()).toEqual(custom)
  })

  it('falls back to defaults on malformed JSON', () => {
    window.localStorage.setItem(LOAN_STORAGE_KEY, '{bad json')
    expect(loadLoanInputs()).toEqual(DEFAULT_LOAN_INPUTS)
  })

  it('sanitizes invalid or out-of-range fields', () => {
    const sanitized = sanitizeLoanInputs({
      purchasePrice: 500_000,
      downPayment: 800_000, // clamped to purchasePrice
      tenureMonths: -12, // invalid -> default
      interestRate: -5, // invalid -> default
      processingFee: 2_500,
    })

    expect(sanitized).toEqual({
      purchasePrice: 500_000,
      downPayment: 500_000,
      tenureMonths: DEFAULT_LOAN_INPUTS.tenureMonths,
      interestRate: DEFAULT_LOAN_INPUTS.interestRate,
      interestType: DEFAULT_LOAN_INPUTS.interestType,
      processingFee: 2_500,
    })
  })

  it('clears storage and returns defaults on reset', () => {
    saveLoanInputs({ ...DEFAULT_LOAN_INPUTS, purchasePrice: 2_000_000 })
    const reset = resetLoanInputs()
    expect(reset).toEqual(DEFAULT_LOAN_INPUTS)
    expect(window.localStorage.getItem(LOAN_STORAGE_KEY)).toBeNull()
  })
})
