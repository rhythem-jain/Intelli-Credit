<div align="center">

# Intelli-Credit AI

### AI-Powered B2B Credit Underwriting Platform

Transforms raw, unstructured financial data into comprehensive, AI-backed credit assessment reports — in minutes, not weeks.

**Team Imperial X** | Built by **Rhythem Jain**

[![Next.js](https://img.shields.io/badge/Next.js-16.1-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)](https://typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?logo=tailwindcss)](https://tailwindcss.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5_Flash-4285F4?logo=google)](https://ai.google.dev)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com)

</div>

---

## Screenshots

> Drop your screenshots into the `docs/` folder and they will appear below.

| View 1 | View 2 |
|:---------:|:---------:|
| ![Screenshot 1](docs/1.png) | ![Screenshot 2](docs/2.png) |

| View 3 | View 4 |
|:---------:|:---------:|
| ![Screenshot 3](docs/3.png) | ![Screenshot 4](docs/4.png) |

| View 5 | |
|:---------:|:---------:|
| ![Screenshot 5](docs/5.png) | |

---

## The Problem

Indian MSMEs face a **Rs. 25 Lakh Crore credit gap**. Traditional underwriting is:

| Pain Point | Reality |
|------------|---------|
| ⏱ Slow | 15–30 days manual processing per application |
| ❌ Error-prone | Manual data entry across GST, Bank, ITR — siloed |
| 🔒 Opaque | No transparency behind credit decisions |
| 📦 Fragmented | Zero cross-validation between data sources |
| 🌐 Uninformed | Missing news, legal & regulatory intelligence |

---

## The Solution

**Intelli-Credit AI** guides a credit analyst through a fully automated 4-stage pipeline:

```
Stage 1: Entity Onboarding  →  Stage 2: Document Ingestion  →  Stage 3: AI Extraction  →  Stage 4: Report Generation
```

### Stage 1 — Entity Onboarding
Multi-step form capturing CIN, PAN, Sector, Turnover, GSTIN, Loan Type, Amount, Tenure and Interest Rate with real-time validation.

### Stage 2 — Intelligent Document Ingestion
Secure drag-and-drop upload for 5 critical document types:
- ALM (Asset-Liability Management)
- Shareholding Pattern
- Borrowing Profile
- Annual Reports (P&L / Cash Flow / Balance Sheet)
- Portfolio Cuts / Performance Data

### Stage 3 — Automated Extraction & Cross-Validation
- **AI Auto-Classification** — Gemini 2.5 Flash classifies documents by filename + content with confidence scores
- **Human-in-the-Loop** — Approve, reject or edit AI classification before extraction
- **Cross-Validation Engine** — Automated GST vs Bank vs ITR triangulation with risk-level flags (`low` / `medium` / `high` / `critical`)

### Stage 4 — Secondary Research & Reporting
- **Tavily Web Research** — 7 parallel queries across news, eCourt, RBI circulars, MCA filings and rating agencies
- **Sentiment Analysis** — Keyword + Gemini AI scoring with relevance filtering (filters unrelated articles)
- **5C Scoring Engine** — 25+ quantitative factors with SHAP-style explainability
- **AI Credit Chat** — Company-aware RAG chatbot for ad-hoc analyst queries
- **CAM PDF Report** — Fully formatted 6-section Credit Appraisal Memorandum, downloaded as PDF

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16.1.6 (App Router, Turbopack) |
| Language | TypeScript 5, React 19 |
| Styling | Tailwind CSS v4, Custom Glass Design System |
| Charts | Recharts (Radar, Bar, Line, Cell) |
| State | Zustand with persist middleware |
| Animations | Framer Motion |
| AI — LLM | Google Gemini 2.5 Flash |
| AI — Research | Tavily Search API |
| Database | Supabase (PostgreSQL + Auth + Storage) |
| PDF Export | jsPDF + jsPDF-AutoTable |
| UI Components | shadcn/ui, Radix UI |
| Notifications | Sonner (toast) |
| Deployment | Vercel (recommended) |

---

## Project Structure

```
intelli-credit/
├── src/
│   ├── app/
│   │   ├── page.tsx                      # Dashboard — KPIs, risk alerts, sector heatmap
│   │   ├── layout.tsx                    # Root layout with sidebar + Sonner toaster
│   │   ├── globals.css                   # Glass design system tokens
│   │   ├── companies/
│   │   │   ├── page.tsx                  # Company listing with search & filter
│   │   │   ├── new/page.tsx              # 3-step onboarding wizard
│   │   │   └── [id]/page.tsx             # Company detail — 7 analysis tabs
│   │   ├── cross-validation/
│   │   │   └── page.tsx                  # Portfolio cross-validation dashboard
│   │   └── api/
│   │       ├── cam/route.ts              # CAM report generation (Gemini + fallback)
│   │       ├── chat/route.ts             # AI credit analyst chat (RAG)
│   │       ├── cross-validate/route.ts   # GST vs Bank vs ITR engine
│   │       ├── documents/route.ts        # Upload + classification + extraction
│   │       ├── research/route.ts         # Tavily research + sentiment scoring
│   │       └── scoring/route.ts          # 5C credit scoring API
│   ├── components/
│   │   ├── layout/Sidebar.tsx            # Collapsible sidebar with dynamic nav
│   │   └── ui/                           # shadcn/ui primitives
│   └── lib/
│       ├── ai/
│       │   ├── gemini.ts                 # Gemini AI client wrapper
│       │   └── tavily.ts                 # Tavily search client
│       ├── data/demo.ts                  # Full demo dataset (3 companies, all filings)
│       ├── scoring/
│       │   ├── demoPipeline.ts           # Orchestrator with memoization cache
│       │   ├── optimizedFiveCEngine.ts   # 5C engine — 25+ factors, SHAP attribution
│       │   └── optimizedCrossValidator.ts# Cross-validation rules engine
│       ├── store/index.ts                # Zustand stores (company / document / analysis)
│       ├── types/company.ts              # Full TypeScript interfaces
│       └── utils/formatters.ts           # INR formatting, status helpers
├── docs/                                 # Screenshots for README
├── public/                               # Static assets
├── .env.local                            # API keys (not committed)
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## Company Detail — 7 Tabs

| Tab | What It Does |
|-----|-------------|
| **Documents** | Drag-drop upload, AI auto-classification, extraction results preview |
| **Financials** | 3-year revenue / EBITDA / PAT trends, ratio benchmarks, interactive charts |
| **Research** | Tavily-powered news / eCourt / regulatory sentiment with relevance filtering |
| **Notes** | Site visit, management interview, stock audit qualitative notes + AI scoring |
| **Score** | Radar chart (5C weights), dynamic SHAP waterfall (top 15 factors), pricing |
| **CAM** | AI-generated Credit Appraisal Memorandum — view inline or download as PDF |
| **Chat** | Gemini-powered credit analyst chat with company context pre-loaded as RAG |

---

## 5C Scoring Engine

The engine computes 25+ factors across five categories:

| Category | Weight | Key Factors |
|----------|--------|-------------|
| **Character** | 25% | CIBIL score, litigation count, cheque discipline, MCA compliance, news sentiment |
| **Capacity** | 30% | DSCR, Interest Coverage Ratio, Revenue CAGR, Operating Margin, GST-Bank consistency |
| **Capital** | 20% | D/E Ratio, Net Worth growth, Promoter skin-in-game, Tangible Net Worth, ROCE |
| **Collateral** | 15% | Coverage ratio, asset quality, existing charges, collateral type |
| **Conditions** | 10% | Sector outlook, regulatory risk, GDP growth, capacity utilization |

Scoring output includes:
- Composite score + research / qualitative adjustments → final score (0–100)
- Decision: `APPROVE` (≥75) / `REFER` (55–74) / `REJECT` (<55)
- Suggested sanction amount + interest rate (Base Rate + risk premium)
- SHAP-style feature attribution for the top 15 contributing factors

---

## Demo Companies

Three pre-loaded companies demonstrate the full decision spectrum:

| Company | Sector | Decision | Score | Story |
|---------|--------|----------|-------|-------|
| **Bharat Manufacturing Pvt Ltd** | Auto Components | **REFER** | ~72 | Growing revenue, minor ITC mismatch, slight GST-ITR gap |
| **Indo Steel Corporation Ltd** | Steel | **APPROVE** | ~85 | CRISIL A+ upgrade, new plant, strong promoters (CIBIL 820+), zero bounces |
| **Skyline NBFC Ltd** | NBFC | **REJECT** | ~38 | Declining revenue, net loss, RBI flags, cheque bounces, promoter fraud links |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents` | Upload + AI classification + structured extraction |
| POST | `/api/chat` | Company-aware AI Q&A (Gemini RAG) |
| POST | `/api/cam` | Generate CAM report markdown (Gemini + template fallback) |
| POST | `/api/research` | Tavily web research + keyword/Gemini sentiment scoring |
| GET | `/api/cross-validate` | Run GST vs Bank vs ITR cross-validation |
| GET | `/api/scoring` | Compute 5C credit score with SHAP attribution |

> All endpoints include graceful fallbacks — if API keys are not configured the app runs fully on demo data and rule-based engines.

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
git clone https://github.com/your-username/intelli-credit.git
cd intelli-credit
npm install
```

### Environment Variables

Create `.env.local` in the project root. Gemini and Tavily keys are **optional** — without them the app uses demo data and keyword-based fallbacks. Supabase keys are required to persist data beyond the in-memory demo store:

```env
# Google Gemini AI — for CAM generation, sentiment analysis, AI chat
GEMINI_API_KEY=your_google_gemini_api_key

# Tavily Search — for live web research on companies
TAVILY_API_KEY=your_tavily_api_key

# Supabase — database, auth and file storage
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

Get your keys:
- Gemini: https://aistudio.google.com/app/apikey (free tier available)
- Tavily: https://app.tavily.com (free tier: 1,000 searches/month)
- Supabase: https://supabase.com/dashboard → your project → **Settings → API** (free tier available)

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — the app works fully without any API keys.

### Build for Production

```bash
npm run build
npm start
```

Zero TypeScript errors. All 14 routes compile cleanly.

---

## Deployment

### Vercel (Recommended ✅)

Vercel is the best choice — built by the Next.js team, zero-config deployment, global CDN, automatic HTTPS, and a generous free tier.

**Deploy in 3 steps:**

**Option A — One-click via Vercel dashboard:**

1. Push your code to GitHub
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo
3. Add your environment variables in the Vercel dashboard → **Settings → Environment Variables**:
   - `GEMINI_API_KEY`
   - `TAVILY_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Click **Deploy** — done in ~60 seconds

**Option B — Vercel CLI:**

```bash
npm i -g vercel
vercel login
vercel                                        # follow the prompts
vercel env add GEMINI_API_KEY
vercel env add TAVILY_API_KEY
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel --prod                                 # deploy to production
```

**Vercel Free Tier limits (Hobby plan):**
- 100 GB bandwidth/month
- Serverless function timeout: 10s (sufficient for all API routes)
- Custom domain supported

---

### Alternative Deployment Options

| Platform | Effort | Notes |
|----------|--------|-------|
| **Vercel** ⭐ | Zero-config | Best for Next.js — recommended |
| **Railway** | Low | Full Node.js runtime, 5 USD/month starter |
| **Render** | Low | Free tier available, cold starts on free plan |
| **Netlify** | Medium | Needs `@netlify/plugin-nextjs`, some App Router limitations |
| **AWS Amplify** | Medium | Good for teams already on AWS |
| **Self-hosted (Docker)** | High | See below for Dockerfile |

### Docker (Self-Hosted)

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

Add `output: 'standalone'` to `next.config.ts` first:

```ts
const nextConfig: NextConfig = {
  output: 'standalone',
}
```

Then:

```bash
docker build -t intelli-credit .
docker run -p 3000:3000 \
  -e GEMINI_API_KEY=your_key \
  -e TAVILY_API_KEY=your_key \
  -e NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co \
  -e NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key \
  -e SUPABASE_SERVICE_ROLE_KEY=your_service_role_key \
  intelli-credit
```

---

## Evaluation Criteria Mapping

| Criterion | How Intelli-Credit Addresses It |
|-----------|--------------------------------|
| **Operational Excellence** | 0 TS errors, Turbopack dev server, memoized scoring cache, 6 API routes with graceful fallbacks |
| **Extraction Accuracy** | Gemini AI parsing with confidence scores, human-in-the-loop classification, cross-validation alerts |
| **Analytical Depth** | 5C framework (25+ factors), SHAP waterfall, GST vs Bank vs ITR triangulation, Tavily research |
| **User Experience** | Dark glassmorphism UI, Framer Motion animations, 7 analysis tabs, AI chat, one-click PDF CAM |
| **AI Integration** | Gemini 2.5 Flash for NLP + generation, Tavily for real-time research, keyword fallbacks when offline |
| **Explainability** | SHAP waterfall chart, colour-coded risk flags, decision rationale in plain English in CAM report |

---

## License

MIT

---

<div align="center">
  <sub>Built with Next.js · Gemini AI · Tavily · Supabase · jsPDF · Recharts · Framer Motion</sub>
</div>
