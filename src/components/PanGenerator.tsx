import React, { useState, useMemo, useRef, useEffect } from 'react'
import {
  RefreshCw,
  Copy,
  Check,
  Download,
  ArrowRight,
  ListChecks,
  X,
} from 'lucide-react'
import type { GeneratedCardItem } from '../types/card'
import {
  getSupportedNetworkSpecs,
  generateTestCardBatch,
  buildCheckDigitAnalysis,
  validateCardNumber,
} from '../utils/cardValidator'
import { CardBrandLogo } from './CardBrandLogo'

interface PanGeneratorProps {
  onInspectCard: (item: GeneratedCardItem) => void
  onSendToBatch: (numbers: string[]) => void
}

const QUICK_NETWORKS = [
  { type: 'visa', label: 'Visa' },
  { type: 'mastercard', label: 'Mastercard' },
  { type: 'american-express', label: 'Amex' },
  { type: 'discover', label: 'Discover' },
  { type: 'jcb', label: 'JCB' },
  { type: 'unionpay', label: 'UnionPay' },
  { type: 'custom', label: 'Custom BIN' },
] as const

const BATCH_COUNTS = [1, 5, 10, 25] as const
const CUSTOM_LENGTHS = [12, 13, 14, 15, 16, 17, 18, 19] as const

const CHECK_DIGIT_SAMPLES = [
  { label: 'Visa (15d)', payload: '424242424242424' },
  { label: 'Amex (14d)', payload: '37828224631000' },
  { label: 'Mastercard (15d)', payload: '510510510510510' },
] as const

export const PanGenerator: React.FC<PanGeneratorProps> = ({
  onInspectCard,
  onSendToBatch,
}) => {
  const networkSpecs = useMemo(() => getSupportedNetworkSpecs(), [])

  // Generator controls
  const [networkType, setNetworkType] = useState<string>('visa')
  const [panLength, setPanLength] = useState<number>(16)
  const [customPrefix, setCustomPrefix] = useState<string>('')
  const [batchCount, setBatchCount] = useState<number>(5)
  const [generationSeed, setGenerationSeed] = useState<number>(0)

  // Copy states
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState<boolean>(false)
  const [copiedCalc, setCopiedCalc] = useState<boolean>(false)
  const copyTimerRef = useRef<number | null>(null)

  // Check-Digit Calculator state
  const [partialPan, setPartialPan] = useState<string>('424242424242424')

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const activeNetworkSpec = useMemo(
    () => networkSpecs.find((spec) => spec.type === networkType) ?? null,
    [networkSpecs, networkType]
  )

  const availableLengths = useMemo<number[]>(() => {
    if (networkType === 'custom' || !activeNetworkSpec) {
      return [...CUSTOM_LENGTHS]
    }
    return activeNetworkSpec.lengths
  }, [networkType, activeNetworkSpec])

  // Keep panLength aligned when network changes
  const effectiveLength = availableLengths.includes(panLength)
    ? panLength
    : availableLengths[0] ?? 16

  const cleanedPrefix = customPrefix.replace(/\D/g, '').slice(0, 18)

  // Live prefix analysis when custom prefix is entered
  const prefixValidation = useMemo(
    () => (cleanedPrefix ? validateCardNumber(cleanedPrefix) : null),
    [cleanedPrefix]
  )

  const prefixMismatchNetwork =
    networkType !== 'custom' &&
    cleanedPrefix.length > 0 &&
    prefixValidation?.card &&
    prefixValidation.card.type !== networkType
      ? prefixValidation.card
      : null

  // Generated batch
  const generatedCards = useMemo<GeneratedCardItem[]>(() => {
    // Include generationSeed so clicking Regenerate produces fresh entropy
    void generationSeed
    return generateTestCardBatch({
      networkType,
      length: effectiveLength,
      customPrefix: cleanedPrefix || undefined,
      count: batchCount,
    })
  }, [networkType, effectiveLength, cleanedPrefix, batchCount, generationSeed])

  // Check-Digit Calculator analysis
  const checkDigitAnalysis = useMemo(
    () => buildCheckDigitAnalysis(partialPan),
    [partialPan]
  )

  const handleSelectNetwork = (nextType: string) => {
    setNetworkType(nextType)
    if (nextType === 'custom') {
      if (!CUSTOM_LENGTHS.includes(panLength as (typeof CUSTOM_LENGTHS)[number])) {
        setPanLength(16)
      }
      return
    }
    const spec = networkSpecs.find((s) => s.type === nextType)
    if (spec && !spec.lengths.includes(panLength)) {
      setPanLength(spec.lengths[0] ?? 16)
    }
    // Clear mismatched prefix when explicitly switching networks
    if (cleanedPrefix) {
      const check = validateCardNumber(cleanedPrefix)
      if (check.card && check.card.type !== nextType) {
        setCustomPrefix('')
      }
    }
  }

  const triggerTimedFlag = (setter: () => void, reset: () => void) => {
    setter()
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => {
      reset()
      copyTimerRef.current = null
    }, 1800)
  }

  const handleCopySingle = async (item: GeneratedCardItem) => {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(item.rawNumber)
      triggerTimedFlag(
        () => setCopiedId(item.id),
        () => setCopiedId(null)
      )
    } catch {
      setCopiedId(null)
    }
  }

  const handleCopyAll = async () => {
    if (!navigator.clipboard?.writeText || generatedCards.length === 0) return
    try {
      const payload = generatedCards.map((c) => c.rawNumber).join('\n')
      await navigator.clipboard.writeText(payload)
      triggerTimedFlag(
        () => setCopiedAll(true),
        () => setCopiedAll(false)
      )
    } catch {
      setCopiedAll(false)
    }
  }

  const handleCopyCalculated = async () => {
    if (!navigator.clipboard?.writeText || !checkDigitAnalysis) return
    try {
      await navigator.clipboard.writeText(checkDigitAnalysis.completedNumber)
      triggerTimedFlag(
        () => setCopiedCalc(true),
        () => setCopiedCalc(false)
      )
    } catch {
      setCopiedCalc(false)
    }
  }

  const handleExportCsv = () => {
    if (generatedCards.length === 0) return
    const headers = [
      'Card Number',
      'Formatted PAN',
      'Network',
      'BIN',
      'Check Digit',
      'Length',
      'Expiry',
      'Security Code',
      'Braintree Valid',
    ]
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`
    const rows = generatedCards.map((c) => [
      escapeCsv(c.rawNumber),
      escapeCsv(c.formattedNumber),
      escapeCsv(c.networkName),
      escapeCsv(c.bin),
      c.checkDigit,
      c.length,
      escapeCsv(`${c.expMonth}/${c.expYear}`),
      escapeCsv(`${c.codeName} ${c.cvv}`),
      c.isValid,
    ])
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `synthetic-test-cards-${networkType}.csv`)
    document.body.appendChild(link)
    try {
      link.click()
    } finally {
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }

  const handleInspectCalculated = () => {
    if (!checkDigitAnalysis) return
    const detected = checkDigitAnalysis.validation.card
    const codeSize = detected?.code?.size || 3
    const codeName = detected?.code?.name || 'CVV'
    const year = String((new Date().getFullYear() + 3) % 100).padStart(2, '0')
    onInspectCard({
      id: `calc-${checkDigitAnalysis.completedNumber}`,
      rawNumber: checkDigitAnalysis.completedNumber,
      formattedNumber: checkDigitAnalysis.formattedNumber,
      bin: checkDigitAnalysis.completedNumber.slice(0, 6),
      checkDigit: checkDigitAnalysis.checkDigit,
      networkType: detected?.type ?? null,
      networkName: detected?.niceType || 'Custom / Unregistered BIN',
      length: checkDigitAnalysis.completedNumber.length,
      expMonth: '12',
      expYear: year,
      cvv: '1'.repeat(codeSize),
      codeName,
      codeSize,
      isValid: checkDigitAnalysis.validation.isValid,
      isPotentiallyValid: checkDigitAnalysis.validation.isPotentiallyValid,
    })
  }

  const luhnValidCount = generatedCards.filter((c) => c.isValid).length
  const finalEffectiveLength = generatedCards[0]?.length ?? effectiveLength

  return (
    <div className="space-y-7 animate-panel-enter">
      {/* ==================== PANEL 1: SYNTHETIC TEST PAN GENERATOR ==================== */}
      <section
        aria-labelledby="pan-generator-heading"
        className="ledger-panel rounded-lg overflow-hidden"
      >
        {/* Header Bar */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="pan-generator-heading"
              className="font-editorial text-xl font-medium tracking-tight text-[var(--ink)] leading-snug"
            >
              Synthetic PAN Specimen Generator
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Produce Luhn-valid test numbers for any of the 15 ISO/IEC 7812 networks or a custom BIN/IIN prefix.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyAll}
              disabled={generatedCards.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {copiedAll ? (
                <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
              )}
              <span>{copiedAll ? 'Copied All' : 'Copy All'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSendToBatch(generatedCards.map((c) => c.rawNumber))}
              disabled={generatedCards.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              title="Send generated numbers to the Batch PAN Audit tab"
            >
              <ListChecks className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
              <span>Audit in Batch</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={generatedCards.length === 0}
              className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setGenerationSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold py-1.5 px-3.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FCFBF8] dark:text-[#0E1411] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </button>
          </div>
        </div>

        {/* Control Workbench Strip */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-subtle)]/50 space-y-4">
          {/* Row 1: Network Quick-Picks + All 15 Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="ledger-label mr-1.5">Network</span>
              {QUICK_NETWORKS.map((item) => {
                const isActive = networkType === item.type
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => handleSelectNetwork(item.type)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            <select
              aria-label="Select payment network"
              value={networkType}
              onChange={(e) => handleSelectNetwork(e.target.value)}
              className="text-xs font-medium py-1.5 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <option value="custom">Custom BIN / Arbitrary Prefix</option>
              <optgroup label="ISO/IEC 7812 Networks (15)">
                {networkSpecs.map((spec) => (
                  <option key={spec.type} value={spec.type}>
                    {spec.niceType} ({spec.lengths.join('/')}-digit · {spec.code.name})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Row 2: Custom BIN Prefix, PAN Length, Batch Count */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-[var(--border)]/75">
            {/* Custom BIN Prefix */}
            <div className="md:col-span-5">
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="customBinPrefix" className="ledger-label">
                  {networkType === 'custom' ? 'BIN / IIN Prefix' : 'Optional BIN Override'}
                </label>
                {cleanedPrefix && (
                  <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">
                    {prefixValidation?.card?.niceType || 'Unregistered prefix'}
                  </span>
                )}
              </div>
              <div className="relative flex items-center">
                <input
                  id="customBinPrefix"
                  type="text"
                  inputMode="numeric"
                  value={customPrefix}
                  onChange={(e) =>
                    setCustomPrefix(e.target.value.replace(/\D/g, '').slice(0, 18))
                  }
                  placeholder={
                    networkType === 'custom'
                      ? 'e.g. 424242 or 510510'
                      : `Auto (${activeNetworkSpec?.niceType ?? 'Network'} IIN)`
                  }
                  className="ledger-input rounded-md w-full pl-3 pr-8 py-1.5 font-mono text-xs tracking-wider"
                />
                {customPrefix && (
                  <button
                    type="button"
                    onClick={() => setCustomPrefix('')}
                    aria-label="Clear BIN prefix"
                    className="absolute right-2 p-0.5 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {prefixMismatchNetwork && (
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--warn)]">
                  <span>
                    Prefix matches <strong>{prefixMismatchNetwork.niceType}</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => setNetworkType(prefixMismatchNetwork.type)}
                    className="font-mono underline hover:text-[var(--ink)] cursor-pointer shrink-0"
                  >
                    Switch network
                  </button>
                </div>
              )}
            </div>

            {/* PAN Length */}
            <div className="md:col-span-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="ledger-label">PAN Length</span>
                <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">
                  {finalEffectiveLength} digits
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {availableLengths.map((len) => {
                  const isActive = effectiveLength === len
                  const isTooShortForPrefix = cleanedPrefix.length >= len
                  return (
                    <button
                      key={len}
                      type="button"
                      disabled={isTooShortForPrefix}
                      onClick={() => setPanLength(len)}
                      className={`px-2.5 py-1.5 rounded-md font-mono text-xs border transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {len}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Batch Quantity */}
            <div className="md:col-span-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="ledger-label">Quantity</span>
                <span className="font-mono text-[10.5px] text-[var(--ink-muted)]">
                  1–25 unique
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {BATCH_COUNTS.map((cnt) => {
                  const isActive = batchCount === cnt
                  return (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setBatchCount(cnt)}
                      className={`py-1.5 rounded-md font-mono text-xs border transition-colors cursor-pointer ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      {cnt}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Hairline KPI Readout Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--border)] border-b border-[var(--border)]">
          <div className="px-5 py-3 bg-[var(--surface)]">
            <div className="ledger-label mb-0.5">Specimens</div>
            <div className="font-mono text-lg font-semibold text-[var(--ink)]">
              {generatedCards.length}
            </div>
          </div>
          <div className="px-5 py-3 bg-[var(--surface)]">
            <div className="ledger-label mb-0.5">Scheme</div>
            <div className="font-mono text-sm font-semibold text-[var(--ink)] truncate pt-1">
              {networkType === 'custom'
                ? 'Custom BIN'
                : activeNetworkSpec?.niceType ?? 'Network'}
            </div>
          </div>
          <div className="px-5 py-3 bg-[var(--surface)]">
            <div className="ledger-label mb-0.5">Length / Code</div>
            <div className="font-mono text-sm font-medium text-[var(--ink-secondary)] pt-1">
              {finalEffectiveLength}d · {generatedCards[0]?.codeName ?? 'CVV'} (
              {generatedCards[0]?.codeSize ?? 3}d)
            </div>
          </div>
          <div className="px-5 py-3 bg-[var(--surface)]">
            <div className="ledger-label mb-0.5">Braintree Valid</div>
            <div className="font-mono text-sm font-semibold text-[var(--ok)] pt-1">
              {luhnValidCount}/{generatedCards.length} verified
            </div>
          </div>
        </div>

        {/* Generated Specimens Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--surface-subtle)]/70 border-b border-[var(--border)]">
                <th scope="col" className="py-2.5 pl-5 pr-3 ledger-label font-semibold w-10">
                  #
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  Network
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  Formatted PAN (Check Digit Highlighted)
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  BIN
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  Expiry
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  Code
                </th>
                <th scope="col" className="py-2.5 px-3 ledger-label font-semibold">
                  Status
                </th>
                <th
                  scope="col"
                  className="py-2.5 pl-3 pr-5 ledger-label font-semibold text-right"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {generatedCards.map((item, idx) => {
                const bodyPart = item.formattedNumber.slice(0, -1)
                const checkPart = item.formattedNumber.slice(-1)
                const isCopied = copiedId === item.id

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <td className="py-2.5 pl-5 pr-3 font-mono text-[11px] text-[var(--ink-muted)]">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <CardBrandLogo type={item.networkType} size="sm" />
                        <span className="font-medium text-[var(--ink)] whitespace-nowrap">
                          {item.networkName}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[12.5px] font-medium text-[var(--ink)] whitespace-nowrap tracking-wide">
                      <span>{bodyPart}</span>
                      <span
                        title={`Computed Luhn check digit: ${item.checkDigit}`}
                        className="inline-block ml-px px-1 py-px rounded bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold"
                      >
                        {checkPart}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {item.bin}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {item.expMonth}/{item.expYear}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                      {item.codeName} {item.cvv}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {item.isValid ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold tracking-wider uppercase border bg-[var(--ok-bg)] text-[var(--ok)] border-[var(--ok-border)]">
                          VALID
                        </span>
                      ) : (
                        <span
                          title="Passes Luhn mod-10 checksum; BIN or length is outside Braintree's 15 registered networks"
                          className="inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold tracking-wider uppercase border bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--warn-border)]"
                        >
                          LUHN OK
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleCopySingle(item)}
                          className="inline-flex items-center gap-1 py-1 px-2 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] transition-colors cursor-pointer font-mono text-[10.5px]"
                          title="Copy raw digits"
                          aria-label={`Copy ${item.formattedNumber}`}
                        >
                          {isCopied ? (
                            <Check className="w-3 h-3 text-[var(--ok)]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{isCopied ? 'Copied' : 'Copy'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onInspectCard(item)}
                          className="inline-flex items-center gap-1 py-1 px-2.5 rounded border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer font-medium text-[11px]"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Quiet Compliance Footnote */}
        <div className="px-5 sm:px-6 py-2.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]/35 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
          <span>
            Synthetic Luhn-compliant test specimens for development and QA only — never issued payment accounts.
          </span>
          <span className="font-mono text-[10.5px]">
            Highlighted final digit = Luhn mod-10 check digit
          </span>
        </div>
      </section>

      {/* ==================== PANEL 2: LUHN CHECK-DIGIT CALCULATOR ==================== */}
      <section
        aria-labelledby="check-digit-heading"
        className="ledger-panel rounded-lg overflow-hidden"
      >
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="check-digit-heading"
              className="font-editorial text-xl font-medium tracking-tight text-[var(--ink)] leading-snug"
            >
              Luhn Check-Digit Calculator
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              Enter any partial PAN payload (without its final check digit) to compute the exact modulo-10 check digit.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="ledger-label mr-1">Samples</span>
            {CHECK_DIGIT_SAMPLES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setPartialPan(sample.payload)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  partialPan.replace(/\D/g, '') === sample.payload
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)]'
                }`}
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Partial Payload Input */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label htmlFor="partialPanPayload" className="ledger-label">
                Partial PAN Payload (1–18 digits, excluding check digit)
              </label>
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {checkDigitAnalysis
                  ? `${checkDigitAnalysis.payloadDigits.length} payload → ${checkDigitAnalysis.completedNumber.length}-digit PAN`
                  : 'Enter digits to compute'}
              </span>
            </div>

            <div className="relative flex items-center">
              <input
                id="partialPanPayload"
                type="text"
                inputMode="numeric"
                value={partialPan}
                onChange={(e) =>
                  setPartialPan(e.target.value.replace(/\D/g, '').slice(0, 18))
                }
                placeholder="e.g. 424242424242424"
                className="ledger-input rounded-md w-full pl-3.5 pr-9 py-2.5 font-mono text-sm sm:text-base tracking-[0.12em]"
              />
              {partialPan && (
                <button
                  type="button"
                  onClick={() => setPartialPan('')}
                  aria-label="Clear partial payload"
                  className="absolute right-2.5 p-1 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Calculation Result Strip */}
          {checkDigitAnalysis ? (
            <div className="border border-[var(--border)] rounded-md overflow-hidden grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
              {/* Computed Check Digit */}
              <div className="md:col-span-3 p-4 bg-[var(--surface-subtle)]/45 flex flex-col justify-between">
                <div className="ledger-label">Check Digit</div>
                <div className="my-2 flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl font-semibold text-[var(--accent)]">
                    {checkDigitAnalysis.checkDigit}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    Σ {checkDigitAnalysis.completedSum} mod 10 = 0
                  </span>
                </div>
                <div className="font-mono text-[10.5px] text-[var(--ink-secondary)]">
                  (10 − ({checkDigitAnalysis.payloadSum} mod 10)) mod 10
                </div>
              </div>

              {/* Completed Formatted PAN */}
              <div className="md:col-span-6 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="ledger-label mb-1.5">Completed Luhn-Valid PAN</div>
                  <div className="font-mono text-base sm:text-lg font-semibold text-[var(--ink)] tracking-[0.08em] break-all">
                    <span>{checkDigitAnalysis.formattedNumber.slice(0, -1)}</span>
                    <span className="inline-block ml-0.5 px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-ink)]">
                      {checkDigitAnalysis.formattedNumber.slice(-1)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyCalculated}
                    className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                  >
                    {copiedCalc ? (
                      <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
                    )}
                    <span>{copiedCalc ? 'Copied PAN' : 'Copy Full PAN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleInspectCalculated}
                    className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-md border border-[var(--accent)] bg-[var(--accent-soft)] text-xs font-medium text-[var(--accent-ink)] hover:bg-[var(--accent)] hover:text-[#FCFBF8] dark:hover:text-[#0E1411] transition-colors cursor-pointer"
                  >
                    <span>Load in Validator</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Network & Length Verdict */}
              <div className="md:col-span-3 p-4 flex flex-col justify-between gap-2">
                <div className="ledger-label">Network Verdict</div>
                <div className="flex items-center gap-2">
                  <CardBrandLogo
                    type={checkDigitAnalysis.validation.card?.type}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--ink)] truncate">
                      {checkDigitAnalysis.validation.card?.niceType || 'Custom Prefix'}
                    </div>
                    <div className="font-mono text-[10.5px] text-[var(--ink-muted)]">
                      {checkDigitAnalysis.validation.card
                        ? `Permitted: ${checkDigitAnalysis.validation.card.lengths.join('/')}d`
                        : 'Not in 15 schemes'}
                    </div>
                  </div>
                </div>
                <div>
                  {checkDigitAnalysis.validation.isValid ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold tracking-wider uppercase border bg-[var(--ok-bg)] text-[var(--ok)] border-[var(--ok-border)]">
                      BRAINTREE VALID
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold tracking-wider uppercase border bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--warn-border)]">
                      {checkDigitAnalysis.validation.card
                        ? 'LUHN OK · LENGTH DIFFERS'
                        : 'LUHN OK · CUSTOM BIN'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-[var(--border-strong)] rounded-md py-7 px-4 text-center text-xs text-[var(--ink-muted)]">
              Enter 1 to 18 leading digits above to calculate the exact trailing Luhn modulo-10 check digit.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
