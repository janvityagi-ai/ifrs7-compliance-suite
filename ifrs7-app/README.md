# IFRS 7 Compliance Suite — GlobalNex Bank Plc

A full-featured IFRS 7 Financial Instruments: Disclosures compliance and reporting application built with React.

## 🚀 Quick Start

### Prerequisites
- Node.js v16 or higher → https://nodejs.org
- npm v7 or higher (comes with Node.js)

### Installation & Run

```bash
# 1. Open terminal in this folder
cd ifrs7-app

# 2. Install dependencies
npm install

# 3. Start the app
npm start
```

The app opens automatically at: **http://localhost:3000**

---

## 📋 Features

### 8 Pages
| Page | Description |
|------|-------------|
| 📂 Data Input | Upload CSV files — drag & drop supported |
| ⚙️ Rules Engine | Configure IFRS 7 thresholds & staging rules |
| 🏠 Overview | Executive KPIs, ECL trends, sector concentration |
| 🔴 Credit Risk | Stage 1/2/3 ECL analysis (§35A–35N) |
| 💧 Liquidity Risk | Maturity profile & net gap (§39) |
| 📈 Market Risk | IR & FX sensitivity analysis (§40–42) |
| 🔗 Hedge Accounting | Effectiveness tracking (§21A–24G) |
| 📋 Portfolio | Full instrument table with filtering |

### ⚙️ Rules Engine — Configurable IFRS 7 Rules
- **ECL Staging**: Stage 2/3 days-past-due triggers, low credit risk threshold
- **Fair Value**: Level 1/2/3 instrument type assignment, valuation technique
- **Market Risk**: IR shock scenarios, FX sensitivity %, VaR confidence level
- **Liquidity**: Demand deposit treatment, LCR/NSFR targets
- **Hedge Accounting**: Min/max effectiveness range (default 80%–125%)
- **Concentration**: Single counterparty, sector, and geography limits

### 📂 File Upload (CSV)
Upload your own data using these 5 CSV templates (downloadable in app):

| File | Columns |
|------|---------|
| financial_instruments.csv | id, name, type, category, currency, nominalValue, carryingAmount, fairValue, stage, ecl, rating, maturity, sector, daysPastDue |
| ecl_trend.csv | period, stage1, stage2, stage3, total |
| liquidity_maturity.csv | band, assets, liabilities |
| market_risk.csv | scenario, interestPnL, fxPnL |
| hedge_data.csv | name, nominal, effectiveness, pnlImpact |

---

## 🏗️ Project Structure

```
ifrs7-app/
├── public/
│   └── index.html
├── src/
│   ├── App.js          ← Main application (all components)
│   ├── index.js        ← React entry point
│   └── index.css       ← Global styles
├── package.json
└── README.md
```

---

## 📖 IFRS 7 References
- §6–8: Financial instrument classification
- §21A–24G: Hedge accounting disclosures
- §25–29: Fair value hierarchy
- §34–35: Quantitative risk disclosures
- §35A–35N: Credit risk & ECL framework
- §39: Liquidity risk maturity analysis
- §40–42: Market risk sensitivity analysis

---

*All data shown is illustrative and for demonstration purposes only. Not for use in actual regulatory reporting without independent verification.*
