# Billsight

Billsight helps households in Pakistan check an electricity bill. Open a K-Electric, IESCO, LESCO or other DISCO bill to see the amount due, compare monthly usage and trace charges, taxes and adjustments back to the printed total.

## Explore the app

- The **Try a sample bill** section lists three preloaded examples from K-Electric and IESCO. The home chart shows the latest six months from the September 2026 K-Electric example. Switch between **Usage** and **Charges** to compare consumption or review costs. Select **View full breakdown** to inspect its calculations. Samples work without an API key.
- With a key configured, the home drop zone accepts a JPG, PNG, WebP or PDF up to 15 MB. You can also drag a file into the drop zone or paste a screenshot with Ctrl + V. New uploads and free-form chat require a Gemini API key.
- **Review the report** to see line items, arithmetic checks, usage history and 12 calculated answers. Compare flagged amounts with the original bill before relying on them. You can print the report or download a due-date reminder.
- **Batch export** generates Level 1 and Level 2 CSVs for multiple bills. **My bills** lets signed-in users revisit saved analyses and compare payable amounts.
- Use the sun or moon button to switch themes. The browser remembers your preference. Bricolage Grotesque is bundled locally through Fontsource.

## How accuracy is achieved

| Step | What happens | Where |
| --- | --- | --- |
| 1. Read | Gemini vision reads the bill into a strict JSON schema (temperature 0, seed 42). The prompt has layout rules for KE and WAPDA bills and tells the model to ignore handwriting and stamps. | `backend/app/prompts.py`, `extract.py` |
| 2. Normalize | Python re-parses every date and month, re-classifies each line from its printed label, fixes subsidy signs and rebuilds the usage history. | `normalize.py` |
| 3. Verify | Up to 8 arithmetic checks: lines vs printed totals, charges + taxes = current bill, charges + taxes + arrears = payable, units = meter readings, late tiers, history continuity. | `validate.py` |
| 4. Retry | If a check fails, the bill is read again with the failed checks as feedback. The best attempt is kept. | `extract.py` |
| 5. Guard | Free-form chat answers are scanned for numbers; any number not found in the bill data triggers a corrected answer. | `service.py` |
| 6. Answer | The 12 questions are answered with pandas, not by the language model, so every number is computed and every answer states its months and method. | `analysis.py` |

The language model is only used to read the image (step 1) and for the optional free-form question box.

## Run locally on Windows

Use Python 3.12 (the version in `.python-version`) and Git. FastAPI serves the bundled React frontend, so Node.js is only needed for frontend development.

```powershell
git clone https://github.com/murtazakhanpro/Bijli_Budy_By_-Vikram_and_Murtaza-.git bijli-buddy
cd bijli-buddy
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.api:app --host 127.0.0.1 --port 8000
```

Open [Billsight](http://127.0.0.1:8000). Stop the server with Ctrl + C. To enable live analysis, copy `.env.example` to `.env` beside this README if it does not exist, set `GEMINI_API_KEY` there and restart the server. Keep the key private. [API health](http://127.0.0.1:8000/api/health) reports whether a key is configured.

## Development

From the repository root in another PowerShell window, with Node.js and npm installed, run the following commands.

```powershell
cd frontend
npm ci
npm run dev
```

Open [Vite](http://localhost:5173). It proxies API calls to port 8000. Run `npm run build` in `frontend` to refresh the files served by FastAPI. Run `.\.venv\Scripts\python.exe -m pytest` from `backend` for the backend tests.

## Batch: generate the submission CSVs

Name each image by its bill ID (`IESCO_0002.jpg`, `KESC_0006.png`, ...) and put them in one folder.

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli ..\bills --out ..\output --ids ..\level1_template.csv
```

- `--ids` is optional: a CSV with a `bill_id` column. Rows come out in that order, and missing images get an empty row.
- Output: `output/level1.csv` (`bill_id,json`), `output/level2.csv` (`bill_id,question_id,question,answer`, Q1 to Q12) and `output/report.json` with every check per bill.
- Results are cached by image hash in `backend/.cache`. Use `--no-cache` to force a fresh read.

The same export is available in the web app under **Batch export**.

## Level-1 JSON format

```json
{
  "provider": "IESCO",
  "bill_month": "2026-09",
  "charges": [{"type": "energy", "amount": 7711}, {"type": "subsidy", "amount": -1002}, {"type": "fpa", "amount": 599}],
  "taxes": [{"type": "other_tax", "amount": 1295}],
  "units_consumed": 177,
  "current_bill": 8004,
  "payable_within_due_date": 8603,
  "payable_after_due_date": 8939
}
```

- Charge types: `energy, fixed, fpa, quarterly_adjustment, surcharge, meter_rent, subsidy, other`.
- Tax types: `gst, electricity_duty, income_tax, municipal_tax, other_tax`. IESCO/LESCO summary bills print one combined "Taxes" line, so it is `other_tax`.
- `payable_after_due_date` is the first after-due-date amount. All tiers are in the full record and in answer Q4.

## How each Level-2 answer is computed

| Q | Method |
| --- | --- |
| 1 | Net-metered only if the bill prints export units or net metering; otherwise standard. |
| 2 | Highest units in the 12 months ending with this bill's month. |
| 3 | Sum of FPA/FCA lines plus the month they relate to (KE "FCA :Jul-26", IESCO yellow note). |
| 4 | Every printed late-payment tier: surcharge, date and total. |
| 5 | This month vs the same month a year earlier. |
| 6 | Average of the 12 months before this bill vs this month. |
| 7 | Latest full June–August vs latest full December–February: totals, per-month averages, difference. |
| 8 | Each history month with a billed amount: paid in full, partly, or not paid. KE prints 3 months of payments. |
| 9 | The last 3 months including this one: values and direction. |
| 10 | Seasonal forecast: next month last year × (this month ÷ same month last year), ratio capped to 0.5–2. |
| 11 | 12-month cost ÷ 12, using printed billed amounts and estimating months without one from units × this bill's average rate. |
| 12 | Fixed charge + this month's other charges and taxes scaled to last month's units. Last month's actual bill is quoted too. |

## Project structure

```
backend/
  app/
    api.py        FastAPI routes (/api/analyze, /api/ask, /api/export) and serves the frontend
    cli.py        batch mode
    service.py    pipeline shared by API and CLI
    extract.py    read -> normalize -> verify -> retry
    llm.py        Gemini client: deterministic settings, retries, image preparation
    prompts.py    extraction, retry and question prompts
    normalize.py  dates, months, line types, history repair
    validate.py   arithmetic checks
    analysis.py   the 12 answers and dashboard numbers (pandas)
    export.py     level1.csv / level2.csv
    schema.py     pydantic models
    cache.py      on-disk cache
    accounts.py   sign up / sign in, sessions, saved bills per user
    db.py         SQLite database (backend/data/billsight.db)
  tests/          fixtures are hand-transcribed sample bills
frontend/         React + TypeScript (Vite), no UI library
```

## Online demo on GitHub Pages (frontend only)

`docs/` holds a static build of the frontend with three sample bills, for GitHub Pages
(Settings → Pages → Deploy from a branch → `main` / `docs`). It has no server, so it cannot read new
bills; it supports sample reports only, without live chat, accounts or batch processing. Rebuild it with `cd frontend && npm run build:pages`.

## Deploy on Vercel

1. Push this repo to GitHub (the built frontend in `frontend/dist` is committed).
2. On vercel.com, sign in with GitHub, choose **Add New → Project**, import the repo and press **Deploy**. `vercel.json` already has every setting.
3. In the project, open **Storage → Create Database → Neon (Postgres)** and connect it, so accounts and saved bills persist. This adds `DATABASE_URL` automatically.
4. In **Settings → Environment Variables** add `GEMINI_API_KEY`, `LLM_MODEL` and `SECURE_COOKIES=1`, then redeploy.

Every later `git push` to `main` redeploys automatically. Without a database the app still works, but accounts are temporary.

## Accounts and privacy

The browser can retain up to six recent analyses in local storage. Clear recent bills on shared devices. Live analysis sends the uploaded document to Gemini. Use the bundled samples to explore without sharing a document.

- Accounts live in PostgreSQL when `DATABASE_URL` is set (hosting), otherwise in a local SQLite file, `backend/data/billsight.db` (ignored by git).
- Passwords are hashed with scrypt and a random salt. Sessions use a random token in an HttpOnly cookie; only its SHA-256 hash is stored.
- Each user can only list, open or delete their own bills. Bill images are never stored, only the extracted numbers.
- When serving over HTTPS, set `SECURE_COOKIES=1` in `.env`.

## AI usage

- **Model:** Google Gemini (`LLM_MODEL`, default `gemini-3.5-flash-lite`) via the `google-genai` SDK, with temperature 0, seed 42 and a JSON response schema.
- **Used for:** reading bill images, and answering optional free-form questions grounded in the extracted data.
- **Not used for:** the 12 Level-2 answers, totals or any arithmetic. These are deterministic Python.
- **Privacy:** names, addresses, CNIC, and reference, consumer or meter numbers are never extracted or stored.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "GEMINI_API_KEY is not set" | Create `.env` in the project root (next to this README) and restart the server. |
| "Model ... was not found" | Set `LLM_MODEL` in `.env` to an exact model ID from Google AI Studio. |
| A check fails | Press **Read again** (skips the cache). Use a straight, well-lit photo of the full page. |
| Port 8000 busy | `uvicorn app.api:app --port 8001` (for `npm run dev`, also change the proxy in `vite.config.ts`). |
