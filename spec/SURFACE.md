# ReceiptRunner console surface

## Scope

Operate screen. Primary action: run one deterministic synthetic scenario. Proof: each run yields a verifiable step chain and explainable policy outcomes. Constraints: mobile-first, dark ops console, amber/green/red statuses, no purple gradients or emoji; no real LLM, customer data, backend, or secrets.

## Direction contract

**THESIS:** Make the run itself the proof: steps, policy evidence, and hashes remain visible together, instead of asking the operator to trust a success badge.

**OWN-WORLD:** A restrained local operations console in graphite and field green, with amber used for controlled actions and preparation context, green for verified evidence, and red for policy failure. Fine borders, compact status labels, tabular measurements, and monospace only for hashes and tool data.

**STORY:** The operator chooses one of six labeled synthetic workflows, runs it clean or with a planted violation, inspects the evidence and receipt chain, edits a step, replays, and can finish by comparing all twelve evaluation outcomes.

**FIRST VIEWPORT:** A concise run heading and December disclosure sit above a three-region desktop console: scenario selector, live run timeline, and verifier/receipt evidence. On a phone the same information becomes one readable column, with horizontally browsable scenario controls.

**FORM:** Code-led application screen, derived from the locked spec direction. Signature interaction: plant a scenario-specific policy failure, then watch the evidence-based verifier identify the violated condition while the SHA-256 chain still proves what was recorded. Seed: none (unavailable).

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
