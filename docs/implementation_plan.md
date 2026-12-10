# Implementation Plan: Car Cash vs. Loan & Investment Calculator

## Goal Description
Build a fast, zero-backend web application that helps a user decide between:
1. **Paying Cash Upfront** to a car dealer, or
2. **Taking a Car Loan** and investing their parked cash into a Mutual Fund, Stocks, Fixed Deposit (FD), etc.

The app will take **Loan** inputs (amount, tenure, interest rate, processing fee) and **Investment** inputs (amount, tenure, expected return %), calculate the exact financial outcome and **net profit**, visualize the comparison with **interactive charts**, and support **JSON export/import** so users can save and reload scenarios without retyping.

---

## Tech Stack Recommendation: Vite vs. Next.js

> **Recommendation: Vite + React + TypeScript** (instead of Next.js)
> Because this app has **no backend**, no database, and no SEO/server-rendering requirements, **Vite** is significantly more effective:
> - Produces a pure static bundle (`dist/`) in seconds with zero server runtime.
> - Simpler configuration, faster local dev server, and smaller bundle size.
> - Deploys for free in ~1 minute on **Cloudflare Pages**, **Vercel**, **Netlify**, or **GitHub Pages**.

- **Framework**: React 19 + TypeScript + Vite
- **Styling & UI Components**: Tailwind CSS + **shadcn/ui** (Radix-based accessible primitives, CSS variable theming, dark/light mode support)
- **Charts**: `recharts` (works seamlessly with shadcn/ui `Chart` components, responsive, interactive tooltips)
- **Icons**: `lucide-react` (shadcn/ui default icon set)
- **Testing**: `vitest` for financial math & JSON validation unit tests

---

## Financial Calculation Model

Let:
- $P$ = Loan Principal (Amount)
- $r_L = \frac{\text{Loan Rate \%}}{12 \times 100}$ = Monthly loan interest rate
- $n_L$ = Loan tenure in months
- $F$ = Loan processing / upfront fee
- $I$ = Investment Principal (Amount)
- $r_I = \frac{\text{Investment Rate \%}}{12 \times 100}$ = Monthly compounded return rate
- $n_I$ = Investment tenure in months

### Core Formulas
1. **Monthly EMI** (standard reducing-balance):
   $$EMI = \begin{cases} \frac{P}{n_L} & \text{if } r_L = 0 \\ \frac{P \cdot r_L \cdot (1 + r_L)^{n_L}}{(1 + r_L)^{n_L} - 1} & \text{otherwise} \end{cases}$$
2. **Total Loan Cost**:
   $$\text{Total Loan Paid} = (EMI \times n_L) + F$$
   $$\text{Total Interest + Fee} = (EMI \times n_L - P) + F$$
3. **Lump-Sum Investment Future Value** (monthly compounding):
   $$FV_{\text{lump}} = I \cdot (1 + r_I)^{n_I}$$
   $$\text{Investment Profit (Gain)} = FV_{\text{lump}} - I$$
4. **Net Profit / Advantage (Loan + Invest vs. Paying Cash)**:
   $$\text{Net Profit} = \text{Investment Profit} - (\text{Total Interest} + F)$$
   - If **Net Profit > 0**: Taking the loan and investing the cash earns more than the loan costs.
   - If **Net Profit < 0**: Paying cash upfront saves more money than the investment earns.

> **Optional Secondary Insight ("Pay Cash + Invest Saved EMI as SIP")**
> In addition to the direct Lump-Sum vs. Loan Cost comparison above, we can optionally display what happens if the user **pays cash upfront and invests the saved monthly EMI into a monthly SIP** at the same return rate. This gives a complete apples-to-apples cash-flow comparison.

---

## Proposed Changes

### 1. Project Scaffolding & Tooling
#### [NEW] `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `components.json`
- Initialize a clean Vite + React + TypeScript project in `d:\Coding\AI-Coding\Antigravity\EMI-vs-Investment-Calculator`.
- Configure Tailwind CSS, `@/` path aliases, and **shadcn/ui** (`npx shadcn@latest init`).
- Add `recharts`, `lucide-react`, and `vitest`.
- Install core shadcn/ui primitives: `card`, `input`, `label`, `button`, `badge`, `select`, `tabs`, `table`, `collapsible`, `tooltip`, `separator`, `chart`.

---

### 2. Financial Engine & JSON Schema (`src/lib/`)
#### [NEW] `src/lib/calculator.ts`
- Pure TypeScript functions for:
  - `calculateLoan(input)` → `emi`, `totalInterest`, `totalPayment`, `yearlyBreakdown`
  - `calculateInvestment(input)` → `futureValue`, `totalGain`, `yearlyBreakdown`
  - `compareOptions(loan, investment)` → `netProfit`, `winner` (`"loan_invest"` | `"cash"` | `"break_even"`), `breakEvenReturnRate`, `sipAlternativeValue`, and combined year-by-year timeline data for charts.
- Handles edge cases: `0%` interest/return, `0` fee, mismatched loan vs. investment tenures.

#### [NEW] `src/lib/scenarioJson.ts`
- Defines a versioned JSON schema:
  ```json
  {
    "version": 1,
    "currency": "INR",
    "loan": {
      "amount": 1000000,
      "tenureMonths": 60,
      "interestRate": 9.0,
      "processingFee": 5000
    },
    "investment": {
      "amount": 1000000,
      "tenureMonths": 60,
      "returnRate": 12.0
    }
  }
  ```
- Export helper (`downloadScenarioJson`) and strict import parser/validator (`parseScenarioJson`) with user-friendly error messages for malformed files.

---

### 3. User Interface (`src/components/` & `src/App.tsx`)
Built with **shadcn/ui** and **Tailwind CSS**, following **Modern Web Guidance** best practices for accessible forms, color contrast, dark/light mode, and responsive layout:

#### [NEW] `src/components/InputPanel.tsx`
- Uses shadcn/ui `Card`, `Label`, `Input`, `Button`, `Tabs` (or segmented toggle), and `Select`.
- **Loan Inputs**: Amount, Tenure (with Years/Months `Tabs` toggle), Interest Rate (%), Processing Fee.
- **Investment Inputs**: Amount (with a one-click **"Match Loan"** `Button`), Tenure (with Years/Months `Tabs` toggle), Expected Return (%) + quick-fill preset `Button`/`Badge` chips (`FD 7%`, `Debt 9%`, `Mutual Fund 12%`, `Stocks 15%`).
- **Currency Selector**: shadcn/ui `Select` with `₹ INR`, `$ USD`, `€ EUR`.

#### [NEW] `src/components/ResultsSummary.tsx`
- Uses shadcn/ui `Card` and `Badge` components.
- **Verdict Banner**: Prominent `Card` + `Badge` clearly stating which option wins and by how much (e.g., *"Loan + Invest makes you ₹1,84,210 richer"* or *"Paying Cash saves you ₹42,500"*).
- **KPI Cards**: Responsive grid of `Card`s for Monthly EMI, Total Interest + Fee, Investment Final Value & Profit, Net Profit.

#### [NEW] `src/components/ComparisonCharts.tsx`
- Uses `recharts` with shadcn/ui `Card`, `ChartContainer`, `ChartTooltip`, `Collapsible`, and `Table`.
- **Chart 1 (Timeline Area/Line Chart)**: Year-by-year **Investment Corpus** vs. **Cumulative Loan Outflow** (Principal + Interest + Fee).
- **Chart 2 (Summary Bar Chart)**: Side-by-side comparison of **Loan Interest + Fee Cost** vs. **Investment Gain** vs. **Net Profit**.
- **Year-by-Year Breakdown Table**: shadcn/ui `Collapsible` + `Table` for exact numbers.

#### [NEW] `src/components/ScenarioActions.tsx`
- Uses shadcn/ui `Button` variants (`default`, `outline`, `ghost`) and a drag-and-drop dropzone.
- **Download JSON** button (exports current inputs as `.json`).
- **Upload JSON** button / drag-and-drop zone (restores inputs from a `.json` file).
- **Reset to Defaults** button.
- **Theme Toggle**: Light/Dark mode switch in the header using shadcn/ui CSS variables.

---

## How to Host This Application for Free

Because the Vite build (`npm run build`) outputs pure static HTML/CSS/JS in `dist/`, you can host it **100% free** with zero backend costs on any of these platforms:

| Platform | Free Tier Highlights | How to Deploy |
| :--- | :--- | :--- |
| **Cloudflare Pages** *(Recommended)* | Unlimited bandwidth, global CDN, custom domains | Connect GitHub repo → Build command: `npm run build`, Output dir: `dist` |
| **Vercel** | Instant preview URLs, automatic Git deploys | Import GitHub repo → Framework preset: `Vite` → Deploy |
| **Netlify** | Drag-and-drop `dist/` folder or Git auto-deploy | Run `npm run build` and drop `dist/` at `app.netlify.com/drop` |
| **GitHub Pages** | Free hosting directly from your repo | Add a GitHub Actions workflow or `gh-pages` to publish `dist/` |

---

## Open Questions / User Review

Before starting implementation, confirm:
1. **Tech Stack**: Vite + React + TypeScript + Tailwind CSS + shadcn/ui.
2. **Currency Default**: INR (₹) with USD/EUR switcher.
3. **EMI SIP Comparison**: Whether to include the secondary "Pay Cash + Invest Monthly EMI as SIP" comparison alongside the direct Lump-Sum vs. Loan Interest profit.

---

## Verification Plan

### Automated Tests
- Run `npx vitest run` to verify:
  - Standard EMI formula accuracy against known values.
  - Compounding investment future value & net profit calculations.
  - Edge cases (`0%` interest, `0` processing fee, mismatched tenures).
  - JSON export/import validation and invalid file rejection.

### Build & Browser Verification
- Run `npm run build` to confirm zero TypeScript or Vite bundling errors.
- Start the local Vite server and verify in the browser:
  - Input changes dynamically update KPIs and both charts.
  - Downloading a JSON file produces valid JSON; uploading it restores all fields accurately.
  - Responsive layout works cleanly on desktop and mobile viewports.

---

## v2 Enhancement Plan: Financial Accuracy, Tax/GST Modeling & PDF Layout Fixes

### 1. True Cash-Flow Net Advantage Formula (`src/lib/calculator.ts`)
- **Problem**: `Investment Gain - (Total Interest + Fee)` ignores the opportunity cost of paying the monthly EMI out of pocket. At `Loan Rate == Investment Return`, it falsely reports a profit.
- **Fix**: Compare equal cash-flow horizons:
  - **Loan + Invest**: Invest parked lump-sum `I`, pay `Effective Fee` (`Fee + 18% GST` if enabled) upfront, and pay monthly `EMI`.
  - **Pay Cash + Saved EMI SIP**: Pay cash upfront, invest the saved monthly `EMI` into a SIP at the same return & tax treatment.
  - **Net Advantage**: `Post-Tax Lump-Sum Corpus − Post-Tax Saved-EMI SIP Corpus − Effective Fee` (plus any down-payment adjustment when `Loan Amount < Car Price`).
  - **Break-Even Return Rate**: Solve via binary search for the pre-tax annual return rate where `Net Advantage == 0` on a **post-tax** basis.

### 2. Tax Drag & Asset Type Modeling (`src/lib/calculator.ts`, `InputPanel.tsx`)
- Add **Asset / Tax Preset** selector in Investment Details:
  - `No Tax (0%)`
  - `Equity LTCG (12.5%)` (with optional ₹1.25L annual exemption for `INR` or flat `12.5%` on gains)
  - `Equity STCG (20%)`
  - `FD / Debt Slab (30%)`
  - `Custom Tax %`
- Apply tax drag to both Lump-Sum and Saved-EMI SIP gains so all KPIs, charts, and break-even rates reflect **post-tax** reality.

### 3. Processing Fee & 18% GST (`src/lib/calculator.ts`, `InputPanel.tsx`)
- Add an **18% GST on Fees** switch (defaulting ON for `INR`, toggleable).
- Compute `effectiveFee = processingFee * (feeGstEnabled ? 1.18 : 1)` and display the GST-inclusive fee clearly in KPIs, breakdown tables, and PDF.

### 4. Down Payment % (LTV) & Early Foreclosure (`src/lib/calculator.ts`, `InputPanel.tsx`)
- **Down Payment %**: Optional `Down Payment %` (0%–80%, default `0%`) alongside `Car Price` / `Loan Amount` so users can model standard 10%–20% down payments.
- **Early Foreclosure**: Optional `Foreclosure Month` (e.g., close loan early at month 24) + `Foreclosure Penalty %` (+ 18% GST if enabled), stopping EMIs early and paying off remaining principal + penalty.

### 5. PDF Table Column Width & Pagination Fix (`src/lib/pdfReport.ts`)
- Set explicit fixed `cellWidth`s summing to `182mm` (A4 `210mm` minus `28mm` margins) on the 7-column Month-by-Month table (`Month: 14`, `Inv Corpus: 29`, `Inv Gain: 26`, `Loan Outflow: 29`, `Loan Cost: 27`, `Rem. Loan: 28`, `Saved SIP: 29`).
- Set `valign: 'top'`, `rowPageBreak: 'avoid'`, and `fontSize: 7.5` with `cellPadding: 1.5` so values never wrap or visually swap across pages.
- Include Tax Mode, Fee + GST, Down Payment, and Foreclosure parameters in the PDF summary table.

### 6. Backward-Compatible JSON Schema (`src/lib/scenarioJson.ts`)
- Support importing existing `version: 1` JSON files (filling defaults for new optional fields) alongside `version: 2` exports.
