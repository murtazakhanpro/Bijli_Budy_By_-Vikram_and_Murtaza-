<div align="center">

<img src=".github/assets/banner.svg" alt="Bijli Buddy, built by Vikram and Murtaza" width="100%" />

<br />

### Your electricity bill, explained, checked and reconciled down to the last rupee.

**Bijli Buddy** reads Pakistani electricity bills (K-Electric, IESCO, LESCO and other DISCOs), checks every number against the printed total and answers the 12 questions households actually ask about their bill.

<p>
  <img src="https://img.shields.io/badge/Built_by-Vikram_%26_Murtaza-facc15?style=for-the-badge&logo=lightning&logoColor=black&labelColor=0b1020" alt="Built by Vikram and Murtaza" />
</p>

<img src="https://skillicons.dev/icons?i=python,fastapi,react,ts,vite,postgres,sqlite,docker,vercel&theme=dark" alt="Tech stack" />

<br /><br />

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-Vision-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![pandas](https://img.shields.io/badge/pandas-2.x-150458?style=for-the-badge&logo=pandas&logoColor=white)

[**Features**](#-features) · [**How it works**](#-how-accuracy-is-achieved) · [**Quick start**](#-quick-start-windows) · [**Batch mode**](#-batch-mode-submission-csvs) · [**Deploy**](#%EF%B8%8F-deployment) · [**Privacy**](#-accounts-and-privacy) · [**Team**](#-the-team)

<br />

<img src=".github/assets/highlights.svg" alt="8 arithmetic checks · 12 computed answers · 6 accuracy stages · 4 ways to deploy" width="100%" />

</div>

---

## 💡 Why Bijli Buddy?

Electricity bills in Pakistan are dense: fuel price adjustments, quarterly adjustments, subsidies, several taxes, arrears and late-payment tiers all land on one sheet. Most people only look at the amount due.

Bijli Buddy turns a photo or PDF of a bill into a clear, verified report:

> 📸 **Snap or drop a bill** → 🤖 **AI reads it** → 🧮 **Python checks the arithmetic** → 📊 **You get answers you can trust**

The language model only reads the image. **Every total, comparison and forecast is computed in deterministic Python**, and every answer states which months it used and how it was calculated.

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 📊 Interactive dashboard
Try it with **three sample bills** (K-Electric and IESCO) and no API key. Switch **Monthly trends** between units and cost, and read the **verification gauge** to see what share of checks passed.

</td>
<td width="50%" valign="top">

### 📤 Upload anything
Drop a **JPG, PNG, WebP or PDF** (up to 15 MB), drag it into the drop zone, or **paste a screenshot with Ctrl + V**.

</td>
</tr>
<tr>
<td valign="top">

### 🧮 Arithmetic verification
Up to **8 checks** per bill: line items vs printed totals, charges + taxes = current bill, units = meter readings, late-payment tiers and history continuity.

</td>
<td valign="top">

### ❓ 12 calculated answers
Peak month, FPA breakdown, year-over-year change, summer vs winter, payment history, **next-month forecast**, average monthly cost and more, all computed with pandas.

</td>
</tr>
<tr>
<td valign="top">

### 💬 Grounded AI chat
Ask anything about your bill. Every number in an answer is checked against the bill data; an answer with an unknown number is corrected.

</td>
<td valign="top">

### 📦 Batch export
Process a folder of bills into **Level 1 and Level 2 CSVs**, from the web app or the command line.

</td>
</tr>
<tr>
<td valign="top">

### 👤 Accounts and saved bills
Sign in to keep analyses, revisit them under **My bills** and compare payable amounts over time.

</td>
<td valign="top">

### 🖨️ Print and reminders
Print the full report or **download a due-date reminder** so a late surcharge never catches you out.

</td>
</tr>
<tr>
<td valign="top">

### 🌗 Light and dark themes
One click switches themes, and the browser remembers your choice. Typography uses a locally bundled **Bricolage Grotesque**.

</td>
<td valign="top">

### 🔒 Privacy by design
Names, addresses, CNIC and consumer or meter numbers are **never extracted or stored**. Bill images are never saved.

</td>
</tr>
</table>

---

## 🎯 How accuracy is achieved

```mermaid
flowchart LR
    A[📄 Bill image / PDF] --> B[1 · Read<br/>Gemini vision → strict JSON]
    B --> C[2 · Normalize<br/>dates, line types, history]
    C --> D{3 · Verify<br/>8 arithmetic checks}
    D -- fail --> E[4 · Retry<br/>with failed checks as feedback]
    E --> C
    D -- pass --> F[6 · Answer<br/>12 answers in pandas]
    F --> G[📊 Verified report]
    G -.-> H[5 · Guard<br/>number-checked chat]
```

| Step | What happens | Where |
| --- | --- | --- |
| **1. Read** | Gemini vision reads the bill into a strict JSON schema (temperature 0, seed 42). The prompt has layout rules for KE and WAPDA bills and tells the model to ignore handwriting and stamps. | `backend/app/prompts.py`, `extract.py` |
| **2. Normalize** | Python re-parses every date and month, re-classifies each line from its printed label, fixes subsidy signs and rebuilds the usage history. | `normalize.py` |
| **3. Verify** | Up to 8 arithmetic checks: lines vs printed totals, charges + taxes = current bill, charges + taxes + arrears = payable, units = meter readings, late tiers, history continuity. | `validate.py` |
| **4. Retry** | If a check fails, the bill is read again with the failed checks as feedback. The best attempt is kept. | `extract.py` |
| **5. Guard** | Free-form chat answers are scanned for numbers; any number not found in the bill data triggers a corrected answer. | `service.py` |
| **6. Answer** | The 12 questions are answered with pandas, not by the language model, so every number is computed and every answer states its months and method. | `analysis.py` |

> [!NOTE]
> The language model is only used to read the image (step 1) and for the optional free-form question box.

---

## 🚀 Quick start (Windows)

**Requirements:** Python 3.12 (see `.python-version`) and Git. FastAPI serves the bundled React frontend, so Node.js is only needed for frontend development.

```powershell
git clone https://github.com/murtazakhanpro/Bijli_Budy_By_-Vikram_and_Murtaza-.git bijli-buddy
cd bijli-buddy
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.api:app --host 127.0.0.1 --port 8000
```

Open **http://127.0.0.1:8000** and stop the server with Ctrl + C.

### 🔑 Enable live analysis

1. Copy `.env.example` to `.env` in the project root, if it does not exist.
2. Set `GEMINI_API_KEY` in `.env` and restart the server.
3. Check **http://127.0.0.1:8000/api/health**, which reports whether a key is configured.

> [!IMPORTANT]
> Keep your API key private. `.env` is ignored by git.

### 🛠️ Frontend development

From the repository root in another PowerShell window, with Node.js and npm installed:

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. Vite proxies API calls to port 8000.

| Task | Command |
| --- | --- |
| Rebuild the frontend served by FastAPI | `npm run build` (in `frontend`) |
| Rebuild the GitHub Pages demo | `npm run build:pages` (in `frontend`) |
| Run backend tests | `.\.venv\Scripts\python.exe -m pytest` (in `backend`) |

---

## 📦 Batch mode: submission CSVs

Name each image by its bill ID (`IESCO_0002.jpg`, `KESC_0006.png`, ...) and put them in one folder.

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.cli ..\bills --out ..\output --ids ..\level1_template.csv
```

| Output | Contents |
| --- | --- |
| `output/level1.csv` | `bill_id,json` |
| `output/level2.csv` | `bill_id,question_id,question,answer` (Q1 to Q12) |
| `output/report.json` | Every check for every bill |

- `--ids` is optional: a CSV with a `bill_id` column. Rows come out in that order, and missing images get an empty row.
- Results are cached by image hash in `backend/.cache`. Use `--no-cache` to force a fresh read.
- The same export is available in the web app under **Batch export**.

<details>
<summary><b>📄 Level-1 JSON format</b></summary>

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

- **Charge types:** `energy, fixed, fpa, quarterly_adjustment, surcharge, meter_rent, subsidy, other`.
- **Tax types:** `gst, electricity_duty, income_tax, municipal_tax, other_tax`. IESCO/LESCO summary bills print one combined "Taxes" line, so it is `other_tax`.
- `payable_after_due_date` is the first after-due-date amount. All tiers are in the full record and in answer Q4.

</details>

<details>
<summary><b>🧠 How each Level-2 answer is computed</b></summary>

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

</details>

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Frontend · React + TypeScript (Vite)"]
        UI[Dashboard · Upload · Report · Chat · Batch · My bills]
    end
    subgraph Server["⚙️ Backend · FastAPI"]
        API[api.py<br/>/api/analyze · /api/ask · /api/export]
        SVC[service.py · pipeline]
        EXT[extract.py → normalize.py → validate.py]
        ANA[analysis.py · pandas]
        ACC[accounts.py · sessions]
    end
    LLM[(Google Gemini)]
    DB[(SQLite / PostgreSQL)]
    UI <--> API
    API --> SVC --> EXT --> ANA
    EXT <--> LLM
    API --> ACC --> DB
```

<details>
<summary><b>📁 Project structure</b></summary>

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
docs/             static GitHub Pages build (sample bills only)
api/              Vercel serverless entry point
```

</details>

---

## ☁️ Deployment

<table>
<tr>
<td width="25%" valign="top">

#### ▲ Vercel
1. Push the repo to GitHub (`frontend/dist` is committed).
2. **Add New → Project**, import the repo, **Deploy**. `vercel.json` has every setting.
3. **Storage → Create Database → Neon (Postgres)** so accounts persist (adds `DATABASE_URL`).
4. Add `GEMINI_API_KEY`, `LLM_MODEL` and `SECURE_COOKIES=1`, then redeploy.

</td>
<td width="25%" valign="top">

#### 🎨 Render
**New → Blueprint** and pick this repo. `render.yaml` sets up a free Python web service with a health check. Render asks for `GEMINI_API_KEY`.

</td>
<td width="25%" valign="top">

#### 🐳 Docker
The `Dockerfile` runs everything in one container (port 7860). It works on Hugging Face Spaces or any Docker host.

</td>
<td width="25%" valign="top">

#### 📄 GitHub Pages
`docs/` is a static, frontend-only build with the three sample bills. Enable it under **Settings → Pages → `main` / `docs`**. It has no live reading, chat, accounts or batch.

</td>
</tr>
</table>

Every later `git push` to `main` redeploys on Vercel automatically. Without a database the app still works, but accounts are temporary.

---

## 🔒 Accounts and privacy

| | |
| --- | --- |
| 🗄️ **Storage** | PostgreSQL when `DATABASE_URL` is set (hosting), otherwise a local SQLite file, `backend/data/billsight.db` (ignored by git). |
| 🔐 **Passwords** | Hashed with scrypt and a random salt. |
| 🍪 **Sessions** | A random token in an HttpOnly cookie; only its SHA-256 hash is stored. Set `SECURE_COOKIES=1` when serving over HTTPS. |
| 👤 **Isolation** | Each user can only list, open or delete their own bills. |
| 🖼️ **Images** | Bill images are never stored, only the extracted numbers. |
| 🕵️ **Personal data** | Names, addresses, CNIC, and reference, consumer or meter numbers are never extracted or stored. |
| 💾 **Browser** | Up to six recent analyses are kept in local storage. Clear recent bills on shared devices. |

> [!WARNING]
> Live analysis sends the uploaded document to Google Gemini. Use the bundled samples to explore without sharing a document.

---

## 🤖 AI usage

- **Model:** Google Gemini (`LLM_MODEL`, default `gemini-3.5-flash-lite`) via the `google-genai` SDK, with temperature 0, seed 42 and a JSON response schema.
- **Used for:** reading bill images and answering optional free-form questions grounded in the extracted data.
- **Not used for:** the 12 Level-2 answers, totals or any arithmetic. These are deterministic Python.

---

## 🩺 Troubleshooting

| Problem | Fix |
| --- | --- |
| "GEMINI_API_KEY is not set" | Create `.env` in the project root (next to this README) and restart the server. |
| "Model ... was not found" | Set `LLM_MODEL` in `.env` to an exact model ID from Google AI Studio. |
| A check fails | Press **Read again** (skips the cache). Use a straight, well-lit photo of the full page. |
| Port 8000 busy | `uvicorn app.api:app --port 8001` (for `npm run dev`, also change the proxy in `vite.config.ts`). |

---

## 👥 The team

<div align="center">

### Built by Vikram & Murtaza

<table>
<tr>
<td align="center" width="260">
<br />
<img src="https://github.com/vikramdotcom.png?size=120" width="80" alt="Vikram" />
<h3>Vikram</h3>
<sub>Co-creator · Builder</sub>
<a href="https://github.com/vikramdotcom">@murtazakhanpro</a>
<br /><br />
</td>
<td align="center" width="260">
<br />
<a href="https://github.com/murtazakhanpro"><img src="https://github.com/murtazakhanpro.png?size=120" width="80" style="border-radius:50%" alt="Murtaza" /></a>
<h3>Murtaza</h3>
<sub>Co-creator · Builder</sub><br />
<a href="https://github.com/murtazakhanpro">@murtazakhanpro</a>
<br /><br />
</td>
</tr>
</table>

<sub>If Bijli Buddy helped you understand your bill, give the repo a ⭐</sub>

</div>

<img src=".github/assets/footer.svg" alt="Know your bill. Trust your numbers. Crafted by Vikram and Murtaza" width="100%" />
