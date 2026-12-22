import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SCENARIO,
  parseScenarioJson,
  serializeScenarioJson,
} from './scenarioJson'

describe('scenarioJson', () => {
  it('round-trips DEFAULT_SCENARIO through serialize and parse', () => {
    const json = serializeScenarioJson(DEFAULT_SCENARIO)
    const result = parseScenarioJson(json)

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data).toEqual(DEFAULT_SCENARIO)
    }
  })

  it('upgrades version 1 scenario files with v2 defaults', () => {
    const v1Json = JSON.stringify({
      version: 1,
      currency: 'INR',
      loan: {
        amount: 1_000_000,
        tenureMonths: 60,
        interestRate: 9,
        processingFee: 5_000,
      },
      investment: {
        amount: 1_000_000,
        tenureMonths: 60,
        returnRate: 12,
      },
    })
    const result = parseScenarioJson(v1Json)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.version).toBe(2)
      expect(result.data.loan.feeGstEnabled).toBe(false)
      expect(result.data.investment.taxMode).toBe('none')
    }
  })

  it('rejects malformed JSON', () => {
    const result = parseScenarioJson('{ bad json')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('Invalid JSON')
    }
  })

  it('rejects unsupported schema version', () => {
    const bad = JSON.stringify({ ...DEFAULT_SCENARIO, version: 3 })
    const result = parseScenarioJson(bad)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('Unsupported scenario version')
    }
  })

  it('rejects unsupported currency', () => {
    const bad = JSON.stringify({ ...DEFAULT_SCENARIO, currency: 'GBP' })
    const result = parseScenarioJson(bad)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('Unsupported currency')
    }
  })

  it('rejects negative amounts or rates', () => {
    const bad = JSON.stringify({
      ...DEFAULT_SCENARIO,
      loan: { ...DEFAULT_SCENARIO.loan, amount: -5000 },
    })
    const result = parseScenarioJson(bad)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('loan.amount')
    }
  })

  it('rejects zero or fractional tenure', () => {
    const bad = JSON.stringify({
      ...DEFAULT_SCENARIO,
      investment: { ...DEFAULT_SCENARIO.investment, tenureMonths: 12.5 },
    })
    const result = parseScenarioJson(bad)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('investment.tenureMonths')
    }
  })

  it('rejects missing loan or investment sections', () => {
    const bad = JSON.stringify({ version: 1, currency: 'INR' })
    const result = parseScenarioJson(bad)
    expect(result.ok).toBe(false)
  })

  it('round-trips sip and hybrid investment modes', () => {
    const hybridScenario = {
      ...DEFAULT_SCENARIO,
      investment: {
        ...DEFAULT_SCENARIO.investment,
        mode: 'hybrid' as const,
        sipAmount: 15_000,
      },
    }
    const result = parseScenarioJson(serializeScenarioJson(hybridScenario))
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.investment.mode).toBe('hybrid')
      expect(result.data.investment.sipAmount).toBe(15_000)
    }
  })

  it('rejects unsupported investment.mode or negative sipAmount', () => {
    const badMode = JSON.stringify({
      ...DEFAULT_SCENARIO,
      investment: { ...DEFAULT_SCENARIO.investment, mode: 'crypto' },
    })
    expect(parseScenarioJson(badMode).ok).toBe(false)

    const badSip = JSON.stringify({
      ...DEFAULT_SCENARIO,
      investment: { ...DEFAULT_SCENARIO.investment, sipAmount: -500 },
    })
    expect(parseScenarioJson(badSip).ok).toBe(false)
  })
})
