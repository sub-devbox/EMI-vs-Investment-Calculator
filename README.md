# Cash vs. Loan & Investment Calculator

A compact, mobile-first financial calculator for comparing loan costs against multi-bucket investment returns in `₹` (INR).

## Features

- **Loan & EMI Inputs**
  - Configure **Purchase Price**, **Down Payment**, **Tenure** (Years/Months), **Interest Rate (% p.a.)**, and **Processing Fee**.
  - Automatically saved in `localStorage` (`emi-calc:loan-inputs:v1`).
- **Multi-Bucket Investment Plan**
  - Mix and match any combination of **Fixed Deposit (FD)**, **Bonds**, **Monthly SIP**, and **Lump Sum Mutual Fund**.
  - Set individual **Return (% p.a.)** and **Tax Rate (%)** per bucket (annual tax drag for FD & Bonds; redemption tax on gains for SIP & Lump Sum MF).
  - Investment horizon automatically stays synced with the loan tenure and persists in `localStorage` (`emi-calc:investment-plan:v1`).
- **Smart Comparison Hero Card**
  - Displays **Monthly EMI**, **Monthly SIP**, and **Total Monthly** commitment.
  - Compares **Loan Cost (Interest + Fee)** against **Post-Tax Investment Gain** and **Net P/L**.
  - Automatically adapts the headline verdict:
    - **Full Cash Parity** (`lump sum ≥ loan principal`): Compares **Loan + Invest** vs. **Pay Cash + Saved EMI**.
    - **Salary / Partial Lump Sum** (`lump sum < loan principal`): Highlights **Net Profit / Net Loss** (`Inv. Gain − Loan Cost`).
- **Unified Charts & Schedules**
  - Switch between **Compare**, **Portfolio**, and **Loan** views with **Yearly** or **Monthly** granularity.
  - Cumulative columns in the Comparison Schedule: `Loan Outflow`, `Loan Cost`, `Inv. Value`, `Inv. Gain`, and `Net P/L`.
- **Light & Dark Theme** with system-preference detection.

## Getting Started

### Windows Quick Start
Double-click `start-server.bat` (or run it from a terminal) to install dependencies if needed and start the Vite dev server.

### CLI Scripts
```sh
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit tests
npm run lint     # Run Oxlint
npm run build    # Type-check (tsc -b) and build for production
```

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** + **Base UI / shadcn/ui**
- **Recharts** for charts
- **Vitest** for unit testing & **Oxlint** for linting
