🚀 Bijli Buddy — Hackathon Execution TODO


Phase 1: Environment & Baseline Verification

• [ ] Copy .env.example to .env and add valid GEMINI_API_KEY and LLM_MODEL
• [ ] Set up Python virtual environment (backend/.venv) and install requirements.txt
• [ ] Run pytest inside backend/ to verify all baseline tests pass
• [ ] Start FastAPI backend (uvicorn app.api:app --reload --port 8000)
• [ ] Install frontend packages (npm install) and start Vite dev server (npm run dev on port 5173)
• [ ] Test end-to-end bill upload with 1 K-Electric and 1 WAPDA (IESCO/LESCO) sample bill

Phase 2: Spec-Driven Design (SPECS.md)

• [ ] Audit backend/app/schema.py, api.py, prompts.py, and analysis.py
• [ ] Lock JSON request/response data contracts between Backend and Frontend
• [ ] Define acceptance criteria for new hackathon features in SPECS.md
• [ ] Freeze SPECS.md before starting feature implementation

Phase 3: Backend Development (backend/)

• [ ] Update schema.py with any new fields required for hackathon features
• [ ] Add deterministic Python calculations in analysis.py (keep math 100% LLM-free)
• [ ] Update prompts.py & service.py for grounded Urdu/English insights and savings advice
• [ ] Verify arithmetic checks in validate.py still pass without regressions
• [ ] Add/update unit tests in backend/tests/ for new logic

Phase 4: Frontend Development & Branding (frontend/)

• [ ] Rebrand UI titles, logos, and metadata to Bijli Buddy
• [ ] Build/update UI components for new hackathon features
• [ ] Connect new frontend components to FastAPI endpoints
• [ ] Test mobile responsiveness, dark/light themes, and error states (blurry/invalid bill)
• [ ] Run npm run build to update frontend/dist

Phase 5: Deployment & Demo Prep

• [ ] Push clean code to GitHub (main branch)
• [ ] Deploy on Vercel / Render and configure production environment variables (GEMINI_API_KEY, LLM_MODEL, SECURE_COOKIES=1)
• [ ] Verify live production URL with real bill photos
• [ ] Prepare 2-minute pitch & backup screenshots/bills for judges