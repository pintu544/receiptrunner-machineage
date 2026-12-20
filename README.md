# ReceiptRunner

**Live demo:** https://receiptrunner-machineage.vercel.app

ReceiptRunner is a browser-only demonstration of deterministic agent-run receipts. It uses six authored synthetic scenarios and a fixed planner; it does not call an LLM, connect to customer systems, or store personal data.

The demo can run an individual scenario, verify its recorded policy checks and SHA-256 step chain, edit a receipt step to demonstrate tamper detection, replay a run to compare hashes, and evaluate all six scenarios with clean and planted-failure inputs. Results describe this deterministic fixture engine only; they are not evidence about a production agent or an independent security audit.

This is a December 2026 preparation foundation for MACHINE AGE. The event's build window is January–March 2027, and substantial new development is planned during that window. This repository is not represented as a completed submission or as meeting the event's development-window rule.

## Run locally

```sh
npm install
npm run dev
```

## Verify

```sh
npm test
npm run build
```

The interface and engine run entirely in the browser. Exported receipt JSON contains only the bundled synthetic scenario identifiers and step details.
