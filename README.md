# CardValidator — Payment Card & BIN Verification Workbench

A pure client-side payment card validator, ISO/IEC 7812 network inspector, Luhn modulo-10 step tracer, synthetic test PAN generator, and batch audit tool. Built with **React 19**, **TypeScript**, **Tailwind CSS v4**, and powered completely by [Braintree's `card-validator`](https://github.com/braintree/card-validator).

**Live Demo:** https://sandeepkv93.github.io/credit-card-validator/

---

## Preview

### Interactive Validator (Archival Paper & Obsidian Vault Themes)

![Payment Card Validator — Light Mode](docs/screenshots/validator-light.png)

![Payment Card Validator — Dark Mode](docs/screenshots/validator-dark.png)

### Test PAN & Check-Digit Generator

![Synthetic Test PAN & Luhn Check-Digit Generator](docs/screenshots/generator-light.png)

---

## Capabilities

- **Interactive Card Specimen & Verification Workbench**
  - ISO/IEC 7810 ID-1 physical card specimen with matte metallic network finishes, guilloché pattern overlay, SVG gold EMV contact chip, EMVCo contactless arcs, and a 3D reverse face (magnetic stripe, signature band, security code window, and foil rosette) that flips automatically on security-code focus.
  - Real-time gap-aware PAN formatting (`4-4-4-4`, `4-6-5` for American Express, `4-6-4` for Diners Club), show/hide CVV toggle, BIN/IIN prefix readout, and an itemized **Verification Certificate** audit receipt on submission.
- **Synthetic Test PAN & Check-Digit Generator**
  - Synthesizes Luhn-valid test card batches (`1 / 5 / 10 / 25` unique numbers) across all 15 supported networks or any custom BIN/IIN prefix, respecting permitted lengths and avoiding overlapping BIN sub-range collisions.
  - Built-in **Luhn Check-Digit Calculator** computes the exact trailing check digit for any 1–18 digit partial payload with the live `(10 − (payloadSum mod 10)) mod 10` formula, Braintree network/length verdict, one-click **Inspect** handoff into the Validator, and **Audit in Batch** handoff.
- **Braintree Engine Telemetry & Luhn Mod-10 Tape**
  - Hairline 2×2 **API Matrix** exposing live outputs from `cardValidator.number()`, `expirationDate()`, `expirationMonth()`, `expirationYear()`, `cvv()`, `cardholderName()`, and `postalCode()`.
  - Mathematical **Luhn Modulo-10 Calculation Tape** displaying right-to-left digit indices, alternating `×2`/`×1` weights, `>9` digit-sum reductions, and final sum modulo 10.
  - Syntax-highlighted **JSON Payload** inspector with one-click copy.
- **Batch PAN Audit**
  - Bulk validation for newline- or delimiter-separated (`comma`, `tab`, `pipe`) card lists with pass-rate summary, status filters (`All`, `Valid`, `Invalid`), JSON copy, and RFC-escaped CSV export.
- **ISO/IEC 7812 Network Directory (15 Schemes)**
  - Searchable directory of all 15 payment schemes (`Visa`, `Mastercard`, `American Express`, `Discover`, `Diners Club`, `JCB`, `UnionPay`, `Maestro`, `Elo`, `Mir`, `Hiper`, `Hipercard`, `Troy`, `Verve`, `Naranja`) with official vector marks, permitted lengths, spacing gaps, security code standards, and one-click test specimen loading.
- **100% Client-Side Execution**
  - Zero network calls, zero analytics, and zero data persistence. All validation and generation runs strictly in the browser.

---

## Local Development

### Prerequisites

- Node.js 22+
- npm

### Commands

```bash
# Install dependencies
npm ci

# Start local dev server
npm run dev

# Lint with oxlint
npm run lint

# Run unit tests (Vitest)
npm test

# Typecheck & build production bundle
npm run build

# Preview production bundle locally
npm run preview
```

---

## Deployment to GitHub Pages

The repository ships with a two-job GitHub Actions workflow at [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml):

1. **`build` job**: runs `npm ci`, `npm run lint`, `npm test`, and `npm run build`, then uploads `./dist` as a Pages artifact.
2. **`deploy` job** (`needs: build`): publishes the uploaded artifact to GitHub Pages.

Ensure **Settings → Pages → Build and deployment → Source** is set to **GitHub Actions**. Every push to `main` automatically verifies lint, tests, and build before publishing.

Manual deployment via `gh-pages` is also available:

```bash
npm run deploy
```

---

## Project Architecture

```text
credit-card-validator/
├── .github/workflows/
│   └── deploy.yml                   # Split build + deploy GitHub Pages CI workflow
├── docs/screenshots/                # Light, dark, and generator screenshots
├── public/
│   └── favicon.svg                  # Custom emerald/brass card mark
├── src/
│   ├── components/
│   │   ├── BatchValidator.tsx       # Bulk PAN audit ledger with CSV/JSON export
│   │   ├── BrandShowcase.tsx        # Searchable 15-network ISO/IEC 7812 directory
│   │   ├── CardBrandLogo.tsx        # Official flat vector SVGs for all 15 issuers
│   │   ├── CardForm.tsx             # Precision card input workbench & audit stamp
│   │   ├── CreditCardVisual.tsx     # Interactive 3D ISO/IEC 7810 ID-1 card specimen
│   │   ├── DiagnosticInspector.tsx  # API Matrix, Luhn Mod-10 tape, and JSON viewer
│   │   ├── Footer.tsx               # Client-side privacy colophon
│   │   ├── Navbar.tsx               # Architectural navigation bar & theme toggle
│   │   └── PanGenerator.tsx         # Synthetic test PAN & check-digit generator
│   ├── types/
│   │   └── card.ts                  # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── cardValidator.ts         # Braintree wrappers, Luhn engine, PAN generator
│   │   └── cardValidator.test.ts    # Vitest unit test suite
│   ├── App.tsx                      # Main shell, editorial masthead, lazy tab routing
│   ├── index.css                    # Archival paper & obsidian vault design tokens
│   └── main.tsx                     # React DOM entry point
├── index.html                       # Typography & flash-free theme init
├── package.json
├── tsconfig.app.json
└── vite.config.ts
```

---

## License

MIT License. Powered by [braintree/card-validator](https://github.com/braintree/card-validator) (MIT).
