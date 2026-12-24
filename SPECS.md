# Bijli Buddy — Product and System Specification

> **Status:** Approved. This specification was approved by the project owner on 2026-12-25.
>
> The repository is currently branded **Billsight** in code and UI. “Bijli Buddy” is the requested product name; Phase 2 must treat any rename as an explicit scope item. Existing API and data contracts below describe the current implementation and are locked for backward compatibility unless this spec explicitly lists an additive extension.

## System Architecture & Data Flow

### Existing architecture

1. **React + TypeScript (Vite)** accepts PNG, JPG/JPEG, WEBP, or PDF uploads up to 15 MiB in `frontend/src/components/Dropzone.tsx`. `SingleBill` submits the file as multipart form data through `frontend/src/api.ts`.
2. **FastAPI** receives `POST /api/analyze` (`backend/app/api.py`), validates type, non-empty content, and size, and passes file bytes to `service.analyze`.
3. **Gemini Vision** reads the bill into the loose `RawExtraction` shape defined in `schema.py`, under instructions in `prompts.py`. Sensitive personal identifiers are explicitly excluded by the extraction prompt. The prompt limits model work to copying printed values.
4. **Python normalization** (`normalize.py`) canonicalizes dates, months, charge types, signs, and history into `Bill`.
5. **Deterministic verification** (`validate.py`) checks required fields, meter math, printed subtotals, current bill, payable, late tiers, history continuity, dates, and FPA month. `extract.py` can retry a failed extraction using failed checks as feedback; the best attempt is retained. This arithmetic is authoritative and must not be weakened or replaced by an LLM.
6. **Deterministic analysis** (`analysis.py`) uses pandas for the 12 Level-2 answers, dashboard summary, usage series, and existing bill insights. Optional free-form Q&A uses Gemini with bill-derived facts and a numeric grounding guard in `service.py`.
7. **API response -> React UI:** the response populates overview/reconciliation, line items, usage chart, checks, answers, insights, and JSON data tabs. Authenticated users may have extracted bill data saved; raw uploaded images are not stored. The UI can also export CSVs and load static demo samples.

### Intended new feature flow

- Analysis results remain the source for bill summary and single-bill optimization suggestions.
- Multi-month anomaly comparison reads only bills in the authenticated user's saved-bill collection. No history is silently inferred from an upload or from another account. Guest single-bill usage remains available; multi-month comparison should explain when it lacks a second bill.
- Roman Urdu summary is generated from already verified bill fields and deterministic analysis. It must never introduce a numerical value that is absent from, or not deterministically derived from, the verified bill data.
- LLM scope remains vision extraction and short, grounded explanations only. All arithmetic, savings estimates, comparisons, anomaly thresholds, and amounts are deterministic Python calculations.

## Locked API & Data Contracts

### Existing Pydantic data models (`backend/app/schema.py`)

All fields shown as optional accept/serialize JSON `null`; list defaults serialize as arrays. Monetary values are Pakistani rupees. `Bill.total_charges`, `Bill.total_taxes`, and `Bill.charges_of(kind)` are Python convenience properties/methods, not serialized JSON fields.

```text
ChargeType = "energy" | "fixed" | "fpa" | "quarterly_adjustment" | "surcharge"
           | "meter_rent" | "subsidy" | "other"
TaxType = "gst" | "electricity_duty" | "income_tax" | "municipal_tax" | "other_tax"

LineItem = { label: string, type: string, amount: number }
MeterRegister = { name: string, previous: number|null, current: number|null, units: number|null }
HistoryEntry = { month: string, units: number|null, bill_amount: number|null, payment: number|null }
LateTier = { until: string|null, surcharge: number|null, total_payable: number }
NetMetering = { is_net_metered: boolean=false, export_units: number|null, evidence: string|null }

Bill = {
  provider: string|null, bill_month: string|null, issue_date: string|null,
  reading_date: string|null, due_date: string|null, tariff: string|null,
  sanctioned_load_kw: number|null, connection_category: string|null, multiplier: number|null,
  meter_registers: MeterRegister[], units_consumed: number|null,
  charges: LineItem[], taxes: LineItem[],
  printed_total_charges: number|null, printed_total_taxes: number|null,
  current_bill: number|null, arrears: number|null, other_adjustments: number|null,
  fpa_reference_month: string|null, payable_within_due_date: number|null,
  payable_after_due_date: number|null, late_payment_tiers: LateTier[],
  history: HistoryEntry[], net_metering: NetMetering
}

Check = { id: string, label: string, status: "pass"|"warn"|"fail"|"skip",
          detail: string, critical: boolean=false }
Answer = { id: string, question: string, answer: string, evidence: string[]=[] }
```

`Bill.history` contains months before `bill_month`, oldest first. Existing frontend `Answer` omits `evidence`; if Phase 2 uses that field, add it as optional/required in TypeScript in the same contract change rather than dropping backend evidence.

### Existing HTTP endpoints

| Route | Request | Response |
|---|---|---|
| `GET /api/health` | none | `{ ok: boolean, model: string, api_key_set: boolean }` |
| `POST /api/analyze?use_cache=true` | multipart `file` (PNG/JPG/WEBP/PDF, max 15 MiB); optional query `use_cache` boolean | `Analysis` below; signed-in result additionally has `saved_id` |
| `POST /api/ask` | `{ bill: Bill, question: string }`; question length 1–500 | `{ answer: string }` |
| `POST /api/export` | `{ items: Array<{ bill_id: string, bill: Bill|null }> }` | `{ level1_csv: string, level2_csv: string }` |
| `POST /api/auth/signup` | `{ name: string (1–80), email: string (3–200), password: string (8–200) }` | `{ user: User }`, sets HttpOnly session cookie |
| `POST /api/auth/login` | `{ email: string (3–200), password: string (1–200) }` | `{ user: User }`, sets cookie |
| `POST /api/auth/logout` | none | `{ ok: boolean }`, clears cookie |
| `GET /api/auth/me` | session cookie optional | `{ user: User|null }` |
| `GET /api/bills` | authenticated session | `{ bills: SavedBill[] }` |
| `GET /api/bills/{id}` | authenticated session | `Analysis` plus `saved_id`; only the current user's record |
| `DELETE /api/bills/{id}` | authenticated session | `{ ok: boolean }`; only the current user's record |

```text
Analysis = {
  bill_id: string, image_hash: string, attempts: number, cached: boolean, notes: string[],
  bill: Bill,
  level1: object,                 // existing export record; preserve its current keys
  checks: Check[], answers: Answer[], summary: Summary, insights: Insight[],
  saved_id?: number
}
Summary = {
  month_cost: number, average_cost_per_unit: number|null, tax_share_percent: number|null,
  total_charges: number, total_taxes: number, units_last_month: number|null,
  units_same_month_last_year: number|null, average_units_previous_12: number|null,
  forecast_next_month_units: number|null, late_fee_if_paid_late: number|null,
  amount_by_type: Record<string, number>,
  series: Array<{ month: string, units: number|null, bill_amount: number|null, current: boolean }>
}
Insight = { kind: "save"|"warn"|"good"|"info", title: string, detail: string }
User = { id: number, name: string, email: string }
SavedBill = { id: number, bill_id: string, provider: string|null, bill_month: string|null,
             units: number|null, payable: number|null, saved_at: string }
```

Error responses use FastAPI's `{ detail: string }` convention. Upload failures include 400 empty file, 413 over 15 MiB, 415 unsupported type, and 502 model error. Do not break the existing route names or response fields. New response properties must be additive and typed in TypeScript.

### Contract changes proposed for the three features

These are proposed extensions, not current behavior. Before implementation, backend and frontend must agree on concrete field names/types and update both `schema.py` (where Pydantic applies) and `frontend/src/types.ts` atomically. Existing `Bill`, `Check`, and `Analysis` fields remain intact.

- Advisor: additive deterministic recommendation records, each carrying a stable `id`, recommendation `kind`, plain-language `title`/`detail`, optional `estimated_monthly_saving_pkr`, and evidence references to exact bill fields or line labels. Estimate is null unless computable from explicit bill data; no invented appliance inventory or tariff rates.
- Roman Urdu summary: additive `{ language: "ur-Latn", text: string, evidence: string[] }` derived only from `Bill` and `Summary`. It is acceptable to render deterministic template text; any generated explanation must be number-grounded.
- Multi-month anomaly: comparison response includes a selected bill range, per-month `{ bill_id, month, units, payable }` observations where available, anomaly records with metric, baseline, observed value, and reason, plus explicit insufficient-data status. Only current user's saved bills are eligible.

## Hackathon Feature Specs

### 1. Smart Bill-Reduction & Appliance Savings Advisor

**Goal:** turn verified bill data into a small set of understandable actions that could reduce household electricity cost.

**Functional requirements**

- First show existing deterministic advice (late-fee avoidance, verified peak/off-peak rate difference, usage change, arrears/credit, subsidy, and FPA) as applicable.
- Where a bill contains usable peak and off-peak registers and separately labeled energy charges, show a time-shifting suggestion with the rate inputs and the exact deterministic savings formula. State the assumed shifted share (currently the existing insight uses 10%) and do not imply guaranteed savings.
- Do not claim a specific appliance savings figure unless the user supplies appliance wattage, hours, and a valid applicable rate or those facts are on the bill. Since the current contract has no appliance inventory or tariff catalog, Phase 2 must either keep advice bill-grounded and non-numeric for appliances or define an explicit user-input calculator contract. Never guess a Pakistani tariff.
- Each numeric recommendation must expose enough evidence to trace to bill month, units, charge labels, or exact input assumptions. Suppress a recommendation when required data is missing, zero, inconsistent, or fails critical checks.

**Edge cases**

- Standard/non-TOU bill, absent or ambiguous peak/off-peak labels, net-metering export registers, negative/zero rates, missing units, failed critical reconciliation, or no actionable evidence.
- Arrears/credits and late fees must not be described as appliance savings. Keep one-off fee avoidance distinct from recurring usage savings.

**Acceptance criteria**

- Every displayed numeric saving can be recomputed from the response's evidence and assumptions using deterministic arithmetic.
- Missing evidence yields no numeric claim and an appropriate plain-language explanation.
- Existing checks and pandas answers produce unchanged outputs for the same input bill.

### 2. Roman Urdu / Urdu Plain-Language Bill Summary

**Goal:** give users a short, accessible explanation of their bill, starting with Roman Urdu, while retaining the existing English analysis and answers.

**Functional requirements**

- Add a user-visible language choice for English and Roman Urdu; Urdu script may be added only if time and fonts/RTL layout allow it. The initial contract identifies Roman Urdu as `ur-Latn`.
- Explain payable amount, due date, current-month consumption, one or two notable verified charges, and any important validation warning. Omit unavailable facts instead of filling gaps.
- Use simple everyday wording, PKR/Rs conventions, and preserve exact values/dates. Do not change or translate machine identifiers or bill line labels in a way that loses traceability.
- Summary must be derived from deterministic fields/template or be a grounded explanation that cannot add unsupported numbers. No raw OCR prompt or private data is exposed.

**Edge cases**

- Missing bill month/due date/units, net-export credit, negative payable, failed checks, and very long labels. Avoid implying “payment due” when payable is zero or credit.

**Acceptance criteria**

- English remains the default and existing views continue to work.
- Roman Urdu summary uses only verified response values and visibly marks any missing data as unavailable or omits it.
- Keyboard and screen-reader users can switch language; text remains readable on mobile.

### 3. Multi-Month Spike & Anomaly Alert UI

**Goal:** help an account holder notice material changes between saved bills and see what data supports the alert.

**Functional requirements**

- Compare saved bills belonging to the current user, sorted by billing month. Show units and payable trends, gaps, and alerts for material month-over-month changes.
- Establish a deterministic, documented threshold (initial proposal: at least 20% and at least 25 kWh change in units, or at least 25% and at least Rs 1,000 change in payable). Surface threshold and baseline in each alert. Thresholds are product defaults, not claims of a billing error.
- Identify missing months and duplicate billing months; do not interpolate missing values or merge duplicate bills silently. Allow the user to inspect the source bill.
- Explain that anomaly is a comparison signal, not proof of a meter or billing fault. Do not include bills from another user or guest local data in account comparisons.

**Edge cases**

- Fewer than two usable months, unknown units/payable, credits or negative payable, duplicate bill months, skipped months, large arrears, or a switch between net-metered and standard connection.
- A saved bill that has failed critical checks must be visibly marked and excluded from anomaly conclusions that depend on suspect values.

**Acceptance criteria**

- With fewer than two eligible observations, UI shows a useful insufficient-history state and no spike claim.
- Every alert lists compared months, values, threshold, and source bills; deterministic output is stable for the same data.
- Account ownership is enforced by backend queries, not only hidden in the UI.

## Task Breakdown (Parallel Work)

Backend and frontend can proceed in parallel after spec approval, with API contracts finalized first. Keep ownership boundaries to avoid merge conflicts.

### Backend (`backend/`)

- **Owner:** backend developer. Owns `schema.py`, new analysis/service modules if needed, and narrowly scoped additions to `api.py`; does not edit `frontend/`.
- Preserve `validate.py` checks and `analysis.py` pandas behavior. Add deterministic feature calculations outside existing arithmetic validation; never downgrade or bypass critical failures.
- Define and implement additive response/request contracts for advisor evidence, Roman Urdu summary, and saved-bill comparison. Enforce account scoping in every comparison query.
- Keep Gemini use within extraction and grounded explanation. Prefer deterministic localization templates for structured bill summaries.
- Return explicit insufficient-data and suppressed-recommendation states. Keep endpoints stable and document any new route/query requirements.

### Frontend (`frontend/`)

- **Owner:** frontend developer. Owns `frontend/src/types.ts`, API client, and new/updated components/styles; does not edit `backend/`.
- Consume the approved additive contracts only; do not reimplement bill arithmetic or infer absent backend facts.
- Add advisor, language selector/summary, and multi-month trend/alert UI with loading, empty, partial-data, error, and mobile states.
- Reuse existing theme, accessibility patterns, saved-bill navigation, and detail views. Keep existing upload, checks, answers, and exports functional.

### Integration boundary

- Before parallel implementation, agree exact JSON names, nullability, threshold constants, and route behavior in this file or an approved revision.
- Backend developer publishes example response fixtures (as text in the PR or existing fixtures); frontend developer validates render behavior against those shapes.
- Merge order: contract change first, then independent backend/frontend implementations, then integration review. No edits to `validate.py` or existing pandas calculations without a separately approved spec revision.

## Phase 2 Gate

This specification is approved for implementation. Any scope change, especially product renaming, adding appliance/tariff inputs, exposing new routes, or changing existing validation/calculation behavior, requires updating this spec and getting approval first.
