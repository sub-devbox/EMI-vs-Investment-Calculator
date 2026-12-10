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

  it('rejects malformed JSON', () => {
    const result = parseScenarioJson('{ bad json')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain('Invalid JSON')
    }
  })

  it('rejects unsupported schema version', () => {
    const bad = JSON.stringify({ ...DEFAULT_SCENARIO, version: 2 })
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
})
