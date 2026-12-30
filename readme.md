## Live App & Mobile Installation

**Open the app:** [tombola-ledger.vercel.app](https://tombola-ledger.vercel.app)

You can also install it on your smartphone as a standalone, offline-ready app:
- **iOS (Safari):** Open the link, tap **Share**, and select **Add to Home Screen**.
- **Android (Chrome):** Open the link, tap the **three-dot menu**, and select **Install app** (or **Add to Home screen**).
# Tombola Ledger

**Tombola Ledger** is a mobile-first, offline-capable **Progressive Web App (PWA)** designed to replace spare change and mental math during live *Tombola* games. 

Operated from a single smartphone (the table's "banker"), it acts as a strict **zero-sum accounting ledger** ($\sum \text{balances} = 0$) that tracks card purchases, automatically splits round prize pools, handles ex-aequo wins, and computes Splitwise-style end-of-night settlements.

---

## Key Features

- **Zero-Sum Accounting Engine:** All monetary calculations use integer cents to eliminate floating-point rounding errors and guarantee exact ledger balance at every step.
- **Smart Prize Pool Distribution:** Automatically splits the round pot across *Ambo, Terna, Quaterna, Cinquina, Tombola* (plus optional *Tombolino*) into clean, rounded amounts using the Largest Remainder Method, with manual `+/-` overrides and one-tap rebalancing.
- **Table-Ready Live Play:**
  - **Ex-Aequo Support:** Select multiple winners on the same prize; indivisible cent remainders automatically roll into the *Tombola* prize.
  - **Instant Undo:** Revert false-alarm prize claims with deterministic state snapshots.
  - **Flexible Roster:** Carry card counts across rounds automatically, pause players who step away without losing their balance, add latecomers mid-game, or change card prices for special rounds.
  - **Screen Wake Lock:** Keeps the phone display awake while numbers are being drawn.
- **Minimum-Transfer Settlement:** Computes the shortest list of peer-to-peer payments (*"Marco pays 3,50 € to Giulia"*) and formats a ready-to-send summary for **WhatsApp**.
- **100% Offline & Private:** Installable on iOS and Android Home Screens with automatic `localStorage` persistence—no accounts, no backend, and no lost matches if the browser closes.

---

## Tech Stack

- **Framework & Language:** [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) (`strict` mode)
- **Build Tool:** [Vite](https://vitejs.dev/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **State & Persistence:** [Zustand](https://zustand-demo.pmnd.rs/) (`persist` middleware)
- **Testing:** [Vitest](https://vitest.dev/) (TDD domain suite)
- **PWA & Offline Caching:** [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) (Workbox Service Worker + Web App Manifest)

---

## Project Structure

```text
src/
├── domain/          # Pure TypeScript business logic & math (zero UI dependencies)
│   ├── types.ts     # Core data structures (integer cents)
│   ├── prizes.ts    # Largest-remainder prize distribution algorithm
│   ├── round.ts     # Round state machine, ex-aequo payouts, and Undo stack
│   ├── settlement.ts# Greedy debt-simplification algorithm
│   └── *.test.ts    # Unit & multi-round invariant tests
├── store/           # Persisted Zustand store connecting domain to UI
├── screens/         # Mobile-first views (Lobby, CardSetup, PrizeSetup, Live, Summary)
├── hooks/           # Browser integrations (Screen Wake Lock API)
└── utils/           # Currency formatting (Intl) and WhatsApp share builder
```

---

## Getting Started

### Prerequisites
- **Node.js** 20.19+ and `npm`

### Installation & Development

```bash
# Install dependencies
npm install

# Start local dev server with HMR
npm run dev

# Run unit and invariant tests
npm test
```

### Production & Offline PWA Preview

Service Workers are generated during the production build. To test offline mode locally:

```bash
npm run build
npm run preview
```
