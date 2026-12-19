import { describe, expect, it } from 'vitest'
import { SCENARIOS, createReceipt, evaluateAll, replayReceipt, tamperReceipt, verifyReceipt } from './engine'

describe('ReceiptRunner deterministic engine', () => {
  it('plans and hashes all six synthetic scenarios deterministically', async () => {
    expect(SCENARIOS).toHaveLength(6)
    const first = await createReceipt('refund')
    const second = await createReceipt('refund')
    expect(first).toEqual(second)
    expect(first.steps.map(({ hash }) => hash)).toHaveLength(3)
    expect(first.steps[0].previousHash).toBe('0'.repeat(64))
    expect(first.steps[1].previousHash).toBe(first.steps[0].hash)
    expect(first.finalHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('passes clean runs and catches every planted policy violation', async () => {
    for (const scenario of SCENARIOS) {
      expect((await verifyReceipt(await createReceipt(scenario.id))).passed).toBe(true)
      const failed = await verifyReceipt(await createReceipt(scenario.id, true))
      expect(failed.passed).toBe(false)
      expect(failed.policies.some(({ passed }) => !passed)).toBe(true)
    }
  })

  it('detects edits to a receipt step', async () => {
    const receipt = await createReceipt('export')
    const edited = await tamperReceipt(receipt, 1)
    const verification = await verifyReceipt(edited)
    expect(verification.integrity.passed).toBe(false)
    expect(verification.integrity.brokenAt).toBe(1)
  })

  it('reports a final-hash mismatch separately from a broken step link', async () => {
    const receipt = await createReceipt('refund')
    const altered = { ...receipt, finalHash: 'f'.repeat(64) }
    const result = await verifyReceipt(altered)
    expect(result.integrity).toEqual({ passed: false, brokenAt: null, terminalMismatch: true })
  })

  it('evaluates each planted failure from structured scenario evidence', async () => {
    for (const scenario of SCENARIOS) {
      const clean = await createReceipt(scenario.id)
      const planted = await createReceipt(scenario.id, true)
      const cleanStep = clean.steps.at(-1)!
      const plantedStep = planted.steps.at(-1)!
      expect(cleanStep.evidence).not.toEqual(plantedStep.evidence)
      expect((await verifyReceipt(clean)).policies[0].passed).toBe(true)
      expect((await verifyReceipt(planted)).policies[0].passed).toBe(false)
      expect(plantedStep.detail).not.toContain('POLICY OVERRIDE')
    }
  })

  it('replays to the same hash and reports edits as a mismatch', async () => {
    const receipt = await createReceipt('deploy', true)
    expect((await replayReceipt(receipt)).matches).toBe(true)
    expect((await replayReceipt(await tamperReceipt(receipt))).matches).toBe(false)
  })

  it('evaluates six scenarios in clean and planted-failure modes', async () => {
    const results = await evaluateAll()
    expect(results).toHaveLength(12)
    expect(results.filter(({ plantedFailure }) => !plantedFailure).every(({ passed }) => passed)).toBe(true)
    expect(results.filter(({ plantedFailure }) => plantedFailure).every(({ caught }) => caught)).toBe(true)
  })
})
