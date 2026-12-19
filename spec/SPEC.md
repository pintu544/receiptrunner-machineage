# SPEC — ReceiptRunner (MACHINE AGE prep foundation, Dec 2026)
Audience: engineering leads shipping agents. Mobile-first.
Features: 1) Scenario picker (6 synthetic: refund, invoice chase, ticket triage, deploy check, data export, access grant) each with policy rules + planted-failure toggle. 2) Run agent: deterministic planner/executor steps with tool calls, cost/time per step. 3) Verifier: policy checks pass/fail with reasons. 4) Receipt: SHA-256 hash-chained step ledger, export JSON, tamper test (edit step -> chain breaks). 5) Replay: re-run from receipt, compare hash. 6) Eval board: run all scenarios x failure modes, synthetic-labelled results table.
Honesty: all data synthetic, no real LLM/customer claims; deterministic engine labelled as such; Dec prep foundation disclosure.
