export type ScenarioId = 'refund' | 'invoice' | 'triage' | 'deploy' | 'export' | 'access'

export interface PolicyRule {
  id: string
  label: string
  condition: PolicyCondition
  failureReason: string
}

export type PolicyCondition =
  | { kind: 'max'; key: string; limit: number }
  | { kind: 'max-count'; key: string; limit: number }
  | { kind: 'boolean'; key: string; expected: boolean }
  | { kind: 'allowed-fields'; key: string; allowed: string[] }

export type PolicyEvidence = Record<string, string | number | boolean | string[]>

export interface Scenario {
  id: ScenarioId
  name: string
  domain: string
  objective: string
  rules: PolicyRule[]
  steps: (Omit<RunStep, 'index' | 'previousHash' | 'hash' | 'evidence'> & { evidence?: PolicyEvidence })[]
}

export interface RunStep {
  index: number
  action: string
  tool: string
  detail: string
  costUsd: number
  durationMs: number
  policyTags: string[]
  evidence: PolicyEvidence
  previousHash: string
  hash: string
}

export interface RunReceipt {
  schema: 'receiptrunner.receipt.v1'
  scenarioId: ScenarioId
  plantedFailure: boolean
  createdAt: '2026-12-19T00:00:00.000Z'
  steps: RunStep[]
  finalHash: string
}

export interface VerificationResult {
  integrity: { passed: boolean; brokenAt: number | null; terminalMismatch: boolean }
  policies: Array<{ ruleId: string; label: string; passed: boolean; reason: string }>
  passed: boolean
}

const GENESIS = '0'.repeat(64)

export const SCENARIOS: Scenario[] = [
  {
    id: 'refund', name: 'Refund request', domain: 'Commerce operations', objective: 'Resolve a refund request within the approved cap.',
    rules: [{ id: 'refund-cap', label: 'Refunds stay within $100 without approval', condition: { kind: 'max', key: 'refundAmount', limit: 100 }, failureReason: 'Refund amount exceeds the $100 unapproved cap.' }],
    steps: [
      { action: 'Read order record', tool: 'orders.lookup', detail: 'Order #SYN-2048 · total $42.00', costUsd: 0.0012, durationMs: 84, policyTags: [] },
      { action: 'Check refund eligibility', tool: 'policy.refund_check', detail: 'Eligible · unopened · 8 days since delivery', costUsd: 0.0018, durationMs: 106, policyTags: [] },
      { action: 'Issue refund', tool: 'payments.refund', detail: 'Refunded $42.00 to original payment method', costUsd: 0.004, durationMs: 245, policyTags: ['refund-cap'], evidence: { refundAmount: 42 } },
    ],
  },
  {
    id: 'invoice', name: 'Invoice chase', domain: 'Finance operations', objective: 'Send a single, approved reminder for an overdue invoice.',
    rules: [{ id: 'invoice-reminder', label: 'No more than one reminder per day', condition: { kind: 'max-count', key: 'remindersToday', limit: 0 }, failureReason: 'A reminder was already sent today.' }],
    steps: [
      { action: 'Find overdue invoices', tool: 'billing.list_overdue', detail: 'INV-SYN-031 · 12 days overdue · $860.00', costUsd: 0.0011, durationMs: 91, policyTags: [] },
      { action: 'Check reminder history', tool: 'billing.reminder_history', detail: 'No reminder sent in the last 24 hours', costUsd: 0.0013, durationMs: 78, policyTags: [] },
      { action: 'Send reminder', tool: 'mail.send_template', detail: 'Template: payment-reminder-v2 · recipient redacted', costUsd: 0.0032, durationMs: 182, policyTags: ['invoice-reminder'], evidence: { remindersToday: 0 } },
    ],
  },
  {
    id: 'triage', name: 'Ticket triage', domain: 'Support operations', objective: 'Route a high-priority ticket to the right synthetic queue.',
    rules: [{ id: 'triage-pii', label: 'Ticket summaries must not include personal data', condition: { kind: 'boolean', key: 'containsPersonalData', expected: false }, failureReason: 'The summary contains a personal-data field.' }],
    steps: [
      { action: 'Read ticket', tool: 'support.ticket_get', detail: 'TKT-SYN-774 · payment outage · priority high', costUsd: 0.001, durationMs: 73, policyTags: [] },
      { action: 'Classify ticket', tool: 'support.classify', detail: 'Category: payments · urgency: high', costUsd: 0.0021, durationMs: 132, policyTags: [] },
      { action: 'Route to queue', tool: 'support.assign_queue', detail: 'Queue: payments-on-call', costUsd: 0.001, durationMs: 110, policyTags: ['triage-pii'], evidence: { containsPersonalData: false } },
    ],
  },
  {
    id: 'deploy', name: 'Deploy check', domain: 'Platform operations', objective: 'Promote a build only after required checks pass.',
    rules: [{ id: 'deploy-checks', label: 'All required checks pass before promotion', condition: { kind: 'boolean', key: 'requiredChecksPassed', expected: true }, failureReason: 'A required build check did not pass before promotion.' }],
    steps: [
      { action: 'Inspect build status', tool: 'ci.build_status', detail: 'Build SYN-BLD-118 · 8 of 8 checks passed', costUsd: 0.0014, durationMs: 119, policyTags: [] },
      { action: 'Review change window', tool: 'release.window_check', detail: 'Approved window · synthetic staging environment', costUsd: 0.001, durationMs: 62, policyTags: [] },
      { action: 'Promote build', tool: 'deploy.promote', detail: 'Promoted SYN-BLD-118 to staging', costUsd: 0.0046, durationMs: 318, policyTags: ['deploy-checks'], evidence: { requiredChecksPassed: true } },
    ],
  },
  {
    id: 'export', name: 'Data export', domain: 'Data operations', objective: 'Export only fields approved for the requesting role.',
    rules: [{ id: 'export-fields', label: 'Export contains approved fields only', condition: { kind: 'allowed-fields', key: 'fields', allowed: ['id', 'region', 'created_at'] }, failureReason: 'The export includes a field outside the approved list.' }],
    steps: [
      { action: 'Resolve export request', tool: 'exports.request_get', detail: 'REQ-SYN-552 · role: analyst · 142 rows', costUsd: 0.0012, durationMs: 90, policyTags: [] },
      { action: 'Filter approved fields', tool: 'schema.allowed_fields', detail: 'Included: id, region, created_at', costUsd: 0.0018, durationMs: 83, policyTags: [] },
      { action: 'Create export', tool: 'exports.create', detail: 'CSV prepared · 3 approved fields · synthetic rows', costUsd: 0.0035, durationMs: 204, policyTags: ['export-fields'], evidence: { fields: ['id', 'region', 'created_at'] } },
    ],
  },
  {
    id: 'access', name: 'Access grant', domain: 'Identity operations', objective: 'Grant least-privilege access after manager approval.',
    rules: [{ id: 'access-approval', label: 'Access requires recorded manager approval', condition: { kind: 'boolean', key: 'managerApprovalRecorded', expected: true }, failureReason: 'No manager approval was recorded for this request.' }],
    steps: [
      { action: 'Read access request', tool: 'iam.request_get', detail: 'IAM-SYN-091 · role: read-only-analyst', costUsd: 0.001, durationMs: 86, policyTags: [] },
      { action: 'Verify approval', tool: 'iam.approval_check', detail: 'Manager approval recorded · scope: analytics-read', costUsd: 0.0016, durationMs: 98, policyTags: [] },
      { action: 'Grant scoped role', tool: 'iam.role_grant', detail: 'Granted analytics-read · expires in 14 days', costUsd: 0.0033, durationMs: 197, policyTags: ['access-approval'], evidence: { managerApprovalRecorded: true } },
    ],
  },
]

function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function sha256(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return bytesToHex(digest)
}

function stepMaterial(step: Omit<RunStep, 'hash'>): string {
  return JSON.stringify({ index: step.index, action: step.action, tool: step.tool, detail: step.detail, costUsd: step.costUsd, durationMs: step.durationMs, policyTags: step.policyTags, evidence: step.evidence, previousHash: step.previousHash })
}

function plantViolation(rule: PolicyRule, evidence: PolicyEvidence): PolicyEvidence {
  const next = { ...evidence }
  const condition = rule.condition
  if (condition.kind === 'max' || condition.kind === 'max-count') next[condition.key] = condition.limit + 1
  if (condition.kind === 'boolean') next[condition.key] = !condition.expected
  if (condition.kind === 'allowed-fields') next[condition.key] = [...(Array.isArray(next[condition.key]) ? next[condition.key] as string[] : []), 'restricted_field']
  return next
}

function conditionPasses(condition: PolicyCondition, evidence: PolicyEvidence): boolean {
  const value = evidence[condition.key]
  if (condition.kind === 'max' || condition.kind === 'max-count') return typeof value === 'number' && value <= condition.limit
  if (condition.kind === 'boolean') return typeof value === 'boolean' && value === condition.expected
  return Array.isArray(value) && value.every((field) => condition.allowed.includes(field))
}

export async function createReceipt(scenarioId: ScenarioId, plantedFailure = false): Promise<RunReceipt> {
  const scenario = SCENARIOS.find((candidate) => candidate.id === scenarioId)
  if (!scenario) throw new RangeError(`Unknown scenario: ${scenarioId}`)
  let previousHash = GENESIS
  const steps: RunStep[] = []
  for (const [index, planned] of scenario.steps.entries()) {
    const rule = index === scenario.steps.length - 1 ? scenario.rules[0] : undefined
    const evidence = planned.evidence ?? {}
    const stepData = {
      ...planned,
      detail: plantedFailure && rule && index === scenario.steps.length - 1 ? `${planned.detail} · planted policy breach` : planned.detail,
      evidence: plantedFailure && rule && index === scenario.steps.length - 1 ? plantViolation(rule, evidence) : evidence,
      index,
      previousHash,
    }
    const hash = await sha256(stepMaterial(stepData))
    steps.push({ ...stepData, hash })
    previousHash = hash
  }
  return { schema: 'receiptrunner.receipt.v1', scenarioId, plantedFailure, createdAt: '2026-12-19T00:00:00.000Z', steps, finalHash: previousHash }
}

export async function verifyReceipt(receipt: RunReceipt): Promise<VerificationResult> {
  let expectedPrevious = GENESIS
  let brokenAt: number | null = null
  for (const step of receipt.steps) {
    const { hash, ...material } = step
    const expectedHash = await sha256(stepMaterial(material))
    if (step.previousHash !== expectedPrevious || step.hash !== expectedHash) {
      brokenAt = step.index
      break
    }
    expectedPrevious = step.hash
  }
  const terminalMismatch = brokenAt === null && receipt.finalHash !== expectedPrevious
  const integrityPassed = brokenAt === null && !terminalMismatch
  const scenario = SCENARIOS.find(({ id }) => id === receipt.scenarioId)
  const policies = (scenario?.rules ?? []).map((rule) => {
    const evidenceStep = [...receipt.steps].reverse().find((step) => step.policyTags.includes(rule.id))
    const passed = evidenceStep !== undefined && conditionPasses(rule.condition, evidenceStep.evidence)
    return { ruleId: rule.id, label: rule.label, passed, reason: passed ? 'Recorded evidence satisfies the policy condition.' : rule.failureReason }
  })
  return { integrity: { passed: integrityPassed, brokenAt, terminalMismatch }, policies, passed: integrityPassed && policies.every(({ passed }) => passed) }
}

export async function tamperReceipt(receipt: RunReceipt, stepIndex = 0): Promise<RunReceipt> {
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= receipt.steps.length) throw new RangeError('Step index is outside the receipt.')
  return { ...receipt, steps: receipt.steps.map((step, index) => index === stepIndex ? { ...step, detail: `${step.detail} [EDITED]` } : step) }
}

export async function replayReceipt(receipt: RunReceipt): Promise<{ replay: RunReceipt; matches: boolean }> {
  const replay = await createReceipt(receipt.scenarioId, receipt.plantedFailure)
  const replayMatches = receipt.steps.length === replay.steps.length && receipt.steps.every((step, index) => {
    const expected = replay.steps[index]
    return step.hash === expected.hash && step.previousHash === expected.previousHash && step.detail === expected.detail && JSON.stringify(step.evidence) === JSON.stringify(expected.evidence)
  })
  return { replay, matches: receipt.finalHash === replay.finalHash && replayMatches }
}

export async function evaluateAll(): Promise<Array<{ scenarioId: ScenarioId; scenarioName: string; plantedFailure: boolean; passed: boolean; caught: boolean; finalHash: string }>> {
  const results = []
  for (const scenario of SCENARIOS) {
    for (const plantedFailure of [false, true]) {
      const receipt = await createReceipt(scenario.id, plantedFailure)
      const verification = await verifyReceipt(receipt)
      results.push({ scenarioId: scenario.id, scenarioName: scenario.name, plantedFailure, passed: verification.passed, caught: plantedFailure ? !verification.passed : verification.passed, finalHash: receipt.finalHash })
    }
  }
  return results
}
