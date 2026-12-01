# ScopeShield: AI quotes that stop scope creep

Freelance web designers and small agencies lose money to "just one more thing". ScopeShield writes quotes with an explicit **Included / Not included** list, then checks every later client request against that scope and drafts a **priced change order** for anything outside it.

Built solo in 48 hours for Outskill's AI Orchestrator hackathon (November 2026).

## What it does

- **AI quote builder**: describe the job; get line items, an Included list, a Not-included list and a revision policy you can edit before sending.
- **Scope-creep check**: paste a client's new request; it is classified against the agreed scope (in scope / out of scope / unclear) and out-of-scope work becomes a priced change order.
- **Client approval link**: share a token link; the client approves the quote or change order without an account, and the approval is recorded.
- **Quote → invoice in one click**, with tax, payment terms and invoice numbering.
- **Money-recovered total** on the dashboard: how much paid work the shield caught.
- **Multi-currency**: USD, EUR, GBP, INR, AED, QAR, CAD, AUD.

## Stack

- TanStack Start (React + TypeScript), Tailwind, shadcn/ui
- Postgres with row-level security (each user sees only their own data; only clients can record approvals), Drizzle schema and migrations
- LLM calls run server-side through an AI gateway; no model keys in the browser
- Vitest unit tests for money maths and the scope-check logic (`src/lib/money.test.ts`, `src/lib/shield.test.ts`)

## Run locally

```bash
bun install        # or npm install
bun run dev        # or npm run dev
bun run test       # unit tests
```

Copy `.env` values for your own backend project. The keys in the committed `.env` are the project's **publishable** client keys, which are designed to be public; all data access is enforced by row-level security on the server.

## Project layout

```
src/routes/
  index.tsx                         landing page with live example
  auth.tsx, reset-password.tsx      sign-in, sign-up, password reset
  share.$token.tsx                  client approval page (no login)
  _authenticated/dashboard.tsx      quotes, invoices, money recovered
  _authenticated/quotes.new.tsx     AI quote builder
  _authenticated/quotes.$id_.shield.tsx   scope-creep check + change orders
  _authenticated/invoices.$id.tsx   invoice view
src/lib/
  ai.functions.ts                   server functions for quote generation and scope checks
  shield.ts, money.ts               scope classification and money helpers (+ tests)
drizzle/                            schema and migrations
```

---
Built by **Praveen Kumar Medipally** · [LinkedIn](https://www.linkedin.com/in/praveenkumarmedipally/)
