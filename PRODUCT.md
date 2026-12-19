# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React + TypeScript, as specified in the project brief.

## Users

Brief-derived assumption: engineering leads shipping AI agents who need to inspect what a run did, which policy checks applied, and whether a receipt can be replayed.

## Product Purpose

ReceiptRunner demonstrates deterministic, replayable run receipts and planted-failure policy verification using six synthetic operational scenarios.

## Positioning

The differentiator is a visible SHA-256 hash chain for each planned step, paired with replay comparison and a verifier exercised against planted policy failures.

## Operating Context

This is a local, browser-only demonstration and December 2026 preparation foundation for MACHINE AGE. The event's development window is January–March 2027; this repository is not represented as a completed submission.

## Capabilities and Constraints

All scenarios and results are synthetic. Runs use a deterministic local planner, not an LLM. No backend, secrets, personal data, or customer-system connections are in scope. Mobile-first layout; dark operations-console direction with amber, green, and red status colors. No purple gradients or emoji icons.

## Evidence on Hand

The repository contains authored synthetic scenarios and an executable deterministic engine. No production agent, customer data, independent security audit, or benchmark evidence is supplied.

## Product Principles

- Make every recorded step inspectable.
- Show policy outcomes and integrity status with explicit reasons.
- Label synthetic data and deterministic behavior clearly.
- Keep evaluation claims scoped to the local fixture engine.
