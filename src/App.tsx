import { useEffect, useMemo, useState } from 'react'
import { createReceipt, evaluateAll, replayReceipt, SCENARIOS, tamperReceipt, verifyReceipt, type RunReceipt, type ScenarioId, type VerificationResult } from './engine'

const money = (amount: number) => `$${amount.toFixed(4)}`
const hashShort = (hash: string) => `${hash.slice(0, 12)}…${hash.slice(-8)}`

export default function App() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('refund')
  const [planted, setPlanted] = useState(false)
  const [receipt, setReceipt] = useState<RunReceipt | null>(null)
  const [verification, setVerification] = useState<VerificationResult | null>(null)
  const [evaluation, setEvaluation] = useState<Awaited<ReturnType<typeof evaluateAll>> | null>(null)
  const [replayMatches, setReplayMatches] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)

  const scenario = SCENARIOS.find(({ id }) => id === scenarioId)!
  const totalCost = useMemo(() => receipt?.steps.reduce((sum, step) => sum + step.costUsd, 0) ?? 0, [receipt])
  const totalTime = useMemo(() => receipt?.steps.reduce((sum, step) => sum + step.durationMs, 0) ?? 0, [receipt])

  async function run(selected = scenarioId, failure = planted) {
    setBusy(true)
    setEvaluation(null)
    setReplayMatches(null)
    try {
      const next = await createReceipt(selected, failure)
      setReceipt(next)
      setVerification(await verifyReceipt(next))
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => { void run('refund', false) }, [])

  async function chooseScenario(id: ScenarioId) {
    setScenarioId(id)
    setEvaluation(null)
    setReplayMatches(null)
    await run(id, planted)
  }

  async function toggleFailure() {
    const next = !planted
    setPlanted(next)
    setReplayMatches(null)
    await run(scenarioId, next)
  }

  async function showTamperTest() {
    if (!receipt) return
    const edited = await tamperReceipt(receipt, 1)
    setReceipt(edited)
    setVerification(await verifyReceipt(edited))
    setReplayMatches(null)
  }

  async function replay() {
    if (!receipt) return
    const result = await replayReceipt(receipt)
    setReplayMatches(result.matches)
  }

  async function runEvaluation() {
    setBusy(true)
    try { setEvaluation(await evaluateAll()) } finally { setBusy(false) }
  }

  function exportReceipt() {
    if (!receipt) return
    const data = new Blob([JSON.stringify({ ...receipt, verification }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(data)
    const link = document.createElement('a')
    link.href = url
    link.download = `synthetic-receipt-${receipt.scenarioId}.json`
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const failed = verification !== null && !verification.passed

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="ReceiptRunner home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <span>receipt<span className="brand-light">runner</span></span>
        </a>
        <div className="topbar-right">
          <span className="environment"><span className="live-dot" /> LOCAL SIMULATOR</span>
          <span className="build-tag">PREP / DEC 2026</span>
        </div>
      </header>

      <main id="top" className="workspace">
        <div className="page-heading">
          <div>
            <p className="section-overline">RUN EVIDENCE / SYNTHETIC FIXTURES</p>
            <h1>Agent run console</h1>
            <p className="heading-copy">Trace a deterministic run. Verify its policy decisions. Replay the receipt.</p>
          </div>
          <div className="prep-disclosure"><span className="disclosure-mark">PREP</span><span>December foundation · substantial build planned for Jan–Mar 2027</span></div>
        </div>

        <div className="console-grid">
          <aside className="scenario-rail panel">
            <div className="panel-heading"><div><p className="panel-kicker">FIXTURE SET</p><h2>Scenarios</h2></div><span className="count-badge">06</span></div>
            <p className="rail-copy">Choose a synthetic workflow to inspect.</p>
            <div className="scenario-list" role="list" aria-label="Synthetic scenarios">
              {SCENARIOS.map((item, index) => (
                <button key={item.id} className={`scenario-option ${scenarioId === item.id ? 'selected' : ''}`} onClick={() => void chooseScenario(item.id)} aria-current={scenarioId === item.id ? 'true' : undefined}>
                  <span className="scenario-index">0{index + 1}</span><span className="scenario-name">{item.name}<small>{item.domain}</small></span>
                  <span className="scenario-state" aria-hidden="true">{scenarioId === item.id ? 'ACTIVE' : 'READY'}</span>
                </button>
              ))}
            </div>
            <div className="rail-foot"><span className="synthetic-dot" /> All records are synthetic</div>
          </aside>

          <section className="run-panel panel" aria-labelledby="run-title">
            <div className="run-panel-head">
              <div><p className="panel-kicker">DETERMINISTIC PLANNER</p><h2 id="run-title">{scenario.name}</h2><p className="objective">{scenario.objective}</p></div>
              <span className={`run-status ${busy ? 'status-running' : failed ? 'status-failed' : receipt ? 'status-passed' : ''}`}><span />{busy ? 'RUNNING' : failed ? 'POLICY FAIL' : receipt ? 'RUN COMPLETE' : 'READY'}</span>
            </div>

            <div className="run-controls">
              <label className={`failure-toggle ${planted ? 'is-on' : ''}`}>
                <input type="checkbox" checked={planted} onChange={() => void toggleFailure()} />
                <span className="toggle-track" aria-hidden="true"><span /></span>
                <span>Plant policy failure</span>
              </label>
              <button className="button button-primary" onClick={() => void run()} disabled={busy}>{busy ? 'Running…' : 'Run scenario'}</button>
            </div>

            <div className="step-list" aria-label="Recorded run steps">
              {receipt?.steps.map((step, index) => (
                <article className="step-row" key={`${step.index}-${step.hash}`}>
                  <div className={`step-marker ${failed && index === receipt.steps.length - 1 ? 'marker-fail' : ''}`}><span>{String(index + 1).padStart(2, '0')}</span></div>
                  <div className="step-content"><div className="step-title-row"><h3>{step.action}</h3><span className="step-time">{step.durationMs} ms</span></div><p>{step.detail}</p><div className="step-meta"><code>{step.tool}</code><span>{money(step.costUsd)}</span></div></div>
                </article>
              ))}
              {!receipt && <p className="empty-state">No receipt yet. Run this scenario to create one.</p>}
            </div>
            <div className="run-summary"><span><small>STEPS</small><strong>{receipt?.steps.length ?? '—'}</strong></span><span><small>EST. COST</small><strong>{receipt ? money(totalCost) : '—'}</strong></span><span><small>ELAPSED</small><strong>{receipt ? `${totalTime} ms` : '—'}</strong></span><span><small>PLANNER</small><strong>FIXED</strong></span></div>
          </section>

          <aside className="evidence-column">
            <section className="panel verifier-panel" aria-labelledby="verifier-title">
              <div className="panel-heading"><div><p className="panel-kicker">POLICY VERIFIER</p><h2 id="verifier-title">Decision checks</h2></div><span className={`result-indicator ${verification ? failed ? 'result-bad' : 'result-good' : ''}`}>{verification ? failed ? 'FAIL' : 'PASS' : '—'}</span></div>
              {verification ? <div className="check-list">
                <div className={`check-row ${verification.integrity.passed ? 'check-good' : 'check-bad'}`}><span className="check-symbol" aria-hidden="true">{verification.integrity.passed ? 'PASS' : 'FAIL'}</span><div><strong>Receipt integrity</strong><small>{verification.integrity.passed ? 'Hash chain verified end to end' : `Chain mismatch at step ${(verification.integrity.brokenAt ?? 0) + 1}`}</small></div></div>
                {verification.policies.map((policy) => <div key={policy.ruleId} className={`check-row ${policy.passed ? 'check-good' : 'check-bad'}`}><span className="check-symbol" aria-hidden="true">{policy.passed ? 'PASS' : 'FAIL'}</span><div><strong>{policy.label}</strong><small>{policy.reason}</small></div></div>)}
              </div> : <p className="empty-state">Run a scenario to verify its policy checks.</p>}
              <div className="rule-reference"><span>ACTIVE POLICY</span><code>{scenario.rules[0].id}</code></div>
            </section>

            <section className="panel receipt-panel" aria-labelledby="receipt-title">
              <div className="panel-heading"><div><p className="panel-kicker">SHA-256 / STEP CHAIN</p><h2 id="receipt-title">Run receipt</h2></div><span className="chain-chip">{receipt?.steps.length ?? 0} LINKS</span></div>
              {receipt ? <>
                <div className="hash-chain">
                  {receipt.steps.map((step, index) => <div className="hash-link" key={step.hash}><span className="hash-step">{String(index + 1).padStart(2, '0')}</span><code>{hashShort(step.hash)}</code><span className="chain-connector" aria-hidden="true" /></div>)}
                </div>
                <div className="final-hash"><span>FINAL HASH</span><code>{hashShort(receipt.finalHash)}</code></div>
                <div className="receipt-actions"><button className="button button-secondary" onClick={() => void replay()}>Replay & compare</button><button className="text-button" onClick={() => void showTamperTest()}>Edit a step</button></div>
                {replayMatches !== null && <p className={`inline-result ${replayMatches ? 'text-good' : 'text-bad'}`} role="status">{replayMatches ? 'Replay hash matches this receipt.' : 'Replay hash differs from this receipt.'}</p>}
                {verification?.integrity.terminalMismatch && <p className="inline-result text-bad" role="status">Final hash does not match the verified step chain.</p>}
                {verification?.integrity.brokenAt !== null && verification?.integrity.brokenAt !== undefined && <p className="inline-result text-bad" role="status">Receipt was edited at step {verification.integrity.brokenAt + 1}. The chain no longer verifies.</p>}
                <button className="export-button" onClick={exportReceipt}>Export receipt JSON</button>
              </> : <p className="empty-state">A hash-linked receipt appears after a run.</p>}
            </section>
          </aside>
        </div>

        <section className="evaluation-section" aria-labelledby="eval-title">
          <div className="evaluation-head"><div><p className="panel-kicker">DETERMINISTIC FIXTURE EVALUATION</p><h2 id="eval-title">Policy catch rate</h2><p>Every scenario runs once clean and once with a planted policy failure.</p></div><button className="button button-secondary" onClick={() => void runEvaluation()} disabled={busy}>{busy ? 'Evaluating…' : evaluation ? 'Run evaluation again' : 'Evaluate all 12 runs'}</button></div>
          {!evaluation ? <div className="eval-prompt"><span className="eval-prompt-line" /><span>12 runs · 6 clean · 6 planted failures</span><span className="eval-prompt-line" /></div> : <div className="eval-table-wrap"><table className="eval-table"><thead><tr><th scope="col">SCENARIO</th><th scope="col">CLEAN RUN</th><th scope="col">PLANTED FAILURE</th><th scope="col">VERIFIER</th></tr></thead><tbody>{SCENARIOS.map((item) => { const clean = evaluation.find((row) => row.scenarioId === item.id && !row.plantedFailure)!; const plantedResult = evaluation.find((row) => row.scenarioId === item.id && row.plantedFailure)!; return <tr key={item.id}><th scope="row">{item.name}</th><td><span className="table-state table-good">{clean.passed ? 'PASS' : 'FAIL'}</span></td><td><span className={`table-state ${plantedResult.caught ? 'table-caught' : 'table-bad'}`}>{plantedResult.caught ? 'CAUGHT' : 'MISSED'}</span></td><td><span className="table-state table-good">{clean.passed && plantedResult.caught ? 'EFFECTIVE' : 'REVIEW'}</span></td></tr>})}</tbody></table><div className="eval-summary"><strong>{evaluation.filter(({ caught }) => caught).length} / 6</strong><span>planted failures caught by this fixture verifier</span><span className="synthetic-label">SYNTHETIC EVALUATION</span></div></div>}
        </section>

        <footer className="page-footer"><span>RECEIPTRUNNER · LOCAL SYNTHETIC DEMO</span><span>No LLM · No backend · No customer data</span><span>December 2026 preparation foundation</span></footer>
      </main>
    </div>
  )
}
