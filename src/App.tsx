import { useState, useEffect, lazy, Suspense } from 'react'
import { Navbar, type ActiveTab } from './components/Navbar'
import { CreditCardVisual } from './components/CreditCardVisual'
import { CardForm } from './components/CardForm'
import { DiagnosticInspector } from './components/DiagnosticInspector'
import { Footer } from './components/Footer'
import type { CardFormData, GeneratedCardItem, PresetCardItem } from './types/card'

const PanGenerator = lazy(() =>
  import('./components/PanGenerator').then((m) => ({ default: m.PanGenerator }))
)
const BatchValidator = lazy(() =>
  import('./components/BatchValidator').then((m) => ({ default: m.BatchValidator }))
)
const BrandShowcase = lazy(() =>
  import('./components/BrandShowcase').then((m) => ({ default: m.BrandShowcase }))
)
import {
  validateCardNumber,
  validateExpirationDate,
  validateCvv,
  validateCardholderName,
  validatePostalCode,
  formatCardNumber,
  formatExpirationDate,
  PRESET_CARDS,
} from './utils/cardValidator'
import { RotateCw } from 'lucide-react'

function buildFormDataFromPreset(preset: PresetCardItem): CardFormData {
  const presetValidation = validateCardNumber(preset.number)
  const gaps = presetValidation.card?.gaps || [4, 8, 12]
  return {
    number: formatCardNumber(preset.number, gaps),
    holderName: preset.holderName,
    expiration: formatExpirationDate(`${preset.expMonth}${preset.expYear}`),
    cvv: preset.cvv,
    postalCode: preset.postalCode,
  }
}

const DEFAULT_BATCH_INPUT = Array.from(
  new Set([
    ...PRESET_CARDS.map((p) => p.number),
    '1234567890123456',
    '5555555555554444',
  ])
).join('\n')

const TAB_COPY: Record<
  ActiveTab,
  { eyebrow: string; title: string; subtitle: string }
> = {
  interactive: {
    eyebrow: 'ISO/IEC 7812 · Client-Side Verification',
    title: 'Payment Card Validator',
    subtitle:
      'Real-time BIN recognition, Luhn modulo-10 checksum tracing, expiration checks, and security code rules executed locally via Braintree card-validator.',
  },
  generator: {
    eyebrow: 'Synthetic QA Data · Luhn Mod-10',
    title: 'Test PAN & Check-Digit Generator',
    subtitle:
      'Synthesize Luhn-valid test card numbers for all 15 networks or custom BIN/IIN prefixes, and calculate exact trailing check digits for partial payloads.',
  },
  inspector: {
    eyebrow: 'Telemetry · Braintree v10.0.4',
    title: 'Diagnostic Inspector',
    subtitle:
      'Inspect live return payloads from every card-validator primitive alongside a step-by-step Luhn checksum calculation tape.',
  },
  batch: {
    eyebrow: 'Bulk Processing · CSV & JSON',
    title: 'Batch PAN Audit',
    subtitle:
      'Validate newline- or delimiter-separated test card lists locally with instant network classification and exportable reports.',
  },
  brands: {
    eyebrow: 'Network Registry · 15 Schemes',
    title: 'Supported Card Networks',
    subtitle:
      'Reference specification for all 15 payment schemes recognized by card-validator, including permitted lengths, gap patterns, and code standards.',
  },
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('interactive')
  const [isFlipped, setIsFlipped] = useState(false)
  const [batchInput, setBatchInput] = useState<string>(DEFAULT_BATCH_INPUT)
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const savedTheme = localStorage.getItem('theme')
      if (savedTheme === 'dark') return true
      if (savedTheme === 'light') return false
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  // Form State initialized with a clean preset for instant demonstration
  const [formData, setFormData] = useState<CardFormData>(() =>
    buildFormDataFromPreset(PRESET_CARDS[0])
  )

  // Theme synchronization
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [isDark])

  // Reactive Validations using Braintree card-validator
  const numberValidation = validateCardNumber(formData.number)
  const expirationValidation = validateExpirationDate(formData.expiration)
  const cvvValidation = validateCvv(
    formData.cvv,
    numberValidation.card?.code?.size || [3, 4]
  )
  const nameValidation = validateCardholderName(formData.holderName)
  const postalValidation = validatePostalCode(formData.postalCode)

  const rawDigits = formData.number.replace(/\D/g, '')
  const iinPrefix = rawDigits.length >= 6 ? rawDigits.slice(0, 6) : rawDigits || '—'

  const allChecksPassed =
    numberValidation.isValid &&
    expirationValidation.isValid &&
    cvvValidation.isValid &&
    nameValidation.isValid &&
    postalValidation.isValid

  const numberStatusLabel = numberValidation.isValid
    ? 'Passed'
    : numberValidation.isPotentiallyValid
    ? 'Incomplete'
    : !numberValidation.card
    ? 'Unknown BIN'
    : !numberValidation.card.lengths.includes(rawDigits.length)
    ? 'Invalid Length'
    : 'Checksum Failed'

  const numberStatusColor = numberValidation.isValid
    ? 'text-[var(--ok)]'
    : numberValidation.isPotentiallyValid
    ? 'text-[var(--warn)]'
    : 'text-[var(--err)]'

  const handleSelectPreset = (preset: PresetCardItem) => {
    setFormData(buildFormDataFromPreset(preset))
    setIsFlipped(false)
  }

  const handleInspectGeneratedCard = (item: GeneratedCardItem) => {
    const val = validateCardNumber(item.rawNumber)
    const gaps = val.card?.gaps || [4, 8, 12]
    setFormData({
      number: formatCardNumber(item.rawNumber, gaps),
      holderName: 'TEST SPECIMEN',
      expiration: formatExpirationDate(`${item.expMonth}${item.expYear}`),
      cvv: item.cvv,
      postalCode: '94103',
    })
    setIsFlipped(false)
    setActiveTab('interactive')
  }

  const handleSendGeneratedToBatch = (numbers: string[]) => {
    setBatchInput(numbers.join('\n'))
    setActiveTab('batch')
  }

  const headerMeta = TAB_COPY[activeTab]

  return (
    <div className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-200">
      {/* Top Architectural Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-7 sm:pt-9 pb-14">
        {/* Asymmetric Editorial Masthead + Live Status Telemetry */}
        <section className="pb-6 mb-7 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="ledger-label mb-1.5 text-[var(--brass)]">
              {headerMeta.eyebrow}
            </p>
            <h1 className="font-editorial text-3xl sm:text-[40px] leading-[1.1] font-medium tracking-[-0.015em] text-[var(--ink)]">
              {headerMeta.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              {headerMeta.subtitle}
            </p>
          </div>

          {/* Live Specimen Readout Strip */}
          <div className="flex items-stretch border border-[var(--border)] bg-[var(--surface)] rounded-md divide-x divide-[var(--border)] self-start lg:self-end shrink-0">
            <div className="px-3.5 py-2.5">
              <div className="ledger-label mb-0.5">Active Network</div>
              <div className="font-mono text-xs font-semibold text-[var(--ink)]">
                {numberValidation.card?.niceType || 'Unidentified'}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="ledger-label mb-0.5">BIN / IIN</div>
              <div className="font-mono text-xs font-semibold text-[var(--ink)]">
                {iinPrefix}
              </div>
            </div>
            <div className="px-3.5 py-2.5">
              <div className="ledger-label mb-0.5">Overall State</div>
              <div
                className={`font-mono text-xs font-semibold flex items-center gap-1.5 ${
                  allChecksPassed
                    ? 'text-[var(--ok)]'
                    : numberValidation.isPotentiallyValid
                    ? 'text-[var(--warn)]'
                    : 'text-[var(--err)]'
                }`}
              >
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full bg-current"
                  aria-hidden="true"
                />
                <span>
                  {allChecksPassed
                    ? 'Verified'
                    : numberValidation.isPotentiallyValid
                    ? 'Pending'
                    : 'Attention'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Tab 1: Interactive Validator */}
        {activeTab === 'interactive' && (
          <div className="space-y-8 animate-panel-enter">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              {/* Left Column: Physical Card Specimen & Verification Ledger */}
              <div className="lg:col-span-5">
                <div className="lg:sticky lg:top-22 space-y-5">
                  {/* Card Staging Plate */}
                  <div className="ledger-panel rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)]/65 flex items-center justify-between">
                      <span className="ledger-label">Physical Specimen</span>
                      <button
                        type="button"
                        onClick={() => setIsFlipped((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                        aria-label={isFlipped ? 'Show front of card' : 'Show back of card'}
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>{isFlipped ? 'Front Face' : 'Reverse Face'}</span>
                      </button>
                    </div>

                    <div className="p-5 sm:p-6 bg-[var(--surface-subtle)]/35">
                      <CreditCardVisual
                        cardNumber={formData.number}
                        holderName={formData.holderName}
                        expiration={formData.expiration}
                        cvv={formData.cvv}
                        cardInfo={numberValidation.card}
                        isFlipped={isFlipped}
                        onCardClick={() => setIsFlipped((prev) => !prev)}
                      />
                    </div>

                    {/* Hairline Specification Ledger directly integrated into the specimen panel */}
                    <dl className="divide-y divide-[var(--border)] border-t border-[var(--border)] text-xs">
                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <dt className="text-[var(--ink-muted)]">Payment Network</dt>
                        <dd className="font-mono font-medium text-[var(--ink)]">
                          {numberValidation.card?.niceType || 'Unrecognized'}
                        </dd>
                      </div>

                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <dt className="text-[var(--ink-muted)]">PAN / Luhn Check</dt>
                        <dd
                          className={`font-mono font-semibold flex items-center gap-1.5 ${numberStatusColor}`}
                        >
                          <span
                            className="inline-block w-1.5 h-1.5 rounded-full bg-current"
                            aria-hidden="true"
                          />
                          <span>{numberStatusLabel}</span>
                        </dd>
                      </div>

                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <dt className="text-[var(--ink-muted)]">Security Code Spec</dt>
                        <dd className="font-mono text-[var(--ink-secondary)]">
                          {numberValidation.card?.code?.name || 'CVV'} ·{' '}
                          {numberValidation.card?.code?.size ?? '3–4'} digits
                        </dd>
                      </div>

                      <div className="px-4 py-2.5 flex items-center justify-between">
                        <dt className="text-[var(--ink-muted)]">Permitted Lengths</dt>
                        <dd className="font-mono text-[var(--ink-secondary)]">
                          {numberValidation.card?.lengths.join(' / ') || '12–19'} digits
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>

              {/* Right Column: Precision Card Workbench Form */}
              <div className="lg:col-span-7">
                <CardForm
                  formData={formData}
                  onChange={setFormData}
                  onFlipCard={setIsFlipped}
                  numberValidation={numberValidation}
                  expirationValidation={expirationValidation}
                  cvvValidation={cvvValidation}
                  nameValidation={nameValidation}
                  postalValidation={postalValidation}
                  onSelectPreset={handleSelectPreset}
                />
              </div>
            </div>

            {/* Embedded Live Diagnostics below interactive form */}
            <div className="pt-2">
              <DiagnosticInspector
                formData={formData}
                numberValidation={numberValidation}
                expirationValidation={expirationValidation}
                cvvValidation={cvvValidation}
                nameValidation={nameValidation}
                postalValidation={postalValidation}
              />
            </div>
          </div>
        )}

        {/* Lazy-loaded Secondary Workbench Tabs */}
        <Suspense
          fallback={
            <div className="ledger-panel rounded-lg px-6 py-12 text-center font-mono text-xs text-[var(--ink-muted)]">
              Loading module…
            </div>
          }
        >
          {/* Tab 2: Synthetic PAN & Check-Digit Generator */}
          {activeTab === 'generator' && (
            <PanGenerator
              onInspectCard={handleInspectGeneratedCard}
              onSendToBatch={handleSendGeneratedToBatch}
            />
          )}

          {/* Tab 3: Full Diagnostic Inspector */}
          {activeTab === 'inspector' && (
            <div className="space-y-6 animate-panel-enter">
              <DiagnosticInspector
                formData={formData}
                numberValidation={numberValidation}
                expirationValidation={expirationValidation}
                cvvValidation={cvvValidation}
                nameValidation={nameValidation}
                postalValidation={postalValidation}
              />
            </div>
          )}

          {/* Tab 4: Batch Validator */}
          {activeTab === 'batch' && (
            <BatchValidator
              inputText={batchInput}
              onInputTextChange={setBatchInput}
            />
          )}

          {/* Tab 5: Supported Brands & Presets */}
          {activeTab === 'brands' && (
            <BrandShowcase
              onSelectPreset={(preset) => {
                handleSelectPreset(preset)
                setActiveTab('interactive')
              }}
              currentBrand={numberValidation.card?.type}
            />
          )}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}

export default App
