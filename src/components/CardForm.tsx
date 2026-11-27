import React, { useState, useRef } from 'react'
import {
  RotateCcw,
  Copy,
  Check,
  ShieldCheck,
  Shuffle,
  Eye,
  EyeOff,
  X,
} from 'lucide-react'
import type {
  CardFormData,
  CardNumberValidation,
  ExpirationDateValidation,
  GenericValidation,
  PresetCardItem,
} from '../types/card'
import {
  validateCardNumber,
  formatCardNumber,
  formatExpirationDate,
  computeLuhnReport,
  PRESET_CARDS,
} from '../utils/cardValidator'
import { CardBrandLogo } from './CardBrandLogo'

interface CardFormProps {
  formData: CardFormData
  onChange: (data: CardFormData) => void
  onFlipCard: (isFlipped: boolean) => void
  numberValidation: CardNumberValidation
  expirationValidation: ExpirationDateValidation
  cvvValidation: GenericValidation
  nameValidation: GenericValidation
  postalValidation: GenericValidation
  onSelectPreset: (preset: PresetCardItem) => void
}

type FieldState = 'valid' | 'warn' | 'error' | undefined

const QUICK_SPECIMENS: { id: string; label: string }[] = [
  { id: 'visa-valid', label: 'Visa' },
  { id: 'mastercard-valid', label: 'Mastercard' },
  { id: 'amex-valid', label: 'Amex' },
  { id: 'discover-valid', label: 'Discover' },
  { id: 'invalid-luhn', label: 'Invalid Luhn' },
]

function getFieldState(
  value: string,
  validation: { isValid: boolean; isPotentiallyValid: boolean }
): FieldState {
  if (!value.trim()) return undefined
  if (validation.isValid) return 'valid'
  if (validation.isPotentiallyValid) return 'warn'
  return 'error'
}

interface FieldStatusProps {
  state: FieldState
  validText: string
  warnText?: string
  errorText: string
}

const FieldStatus: React.FC<FieldStatusProps> = ({
  state,
  validText,
  warnText = 'Incomplete',
  errorText,
}) => {
  if (!state) return null

  const dotClass =
    state === 'valid'
      ? 'bg-[var(--ok)]'
      : state === 'warn'
      ? 'bg-[var(--warn)]'
      : 'bg-[var(--err)]'

  const textClass =
    state === 'valid'
      ? 'text-[var(--ok)]'
      : state === 'warn'
      ? 'text-[var(--warn)]'
      : 'text-[var(--err)]'

  const label =
    state === 'valid' ? validText : state === 'warn' ? warnText : errorText

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-medium ${textClass}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
      <span>{label}</span>
    </span>
  )
}

function formatLocalTimestamp(date: Date): string {
  return date.toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export const CardForm: React.FC<CardFormProps> = ({
  formData,
  onChange,
  onFlipCard,
  numberValidation,
  expirationValidation,
  cvvValidation,
  nameValidation,
  postalValidation,
  onSelectPreset,
}) => {
  const [copied, setCopied] = useState(false)
  const [showCvv, setShowCvv] = useState(false)
  const [submittedFormData, setSubmittedFormData] = useState<CardFormData | null>(null)
  const [submissionSuccess, setSubmissionSuccess] = useState<boolean | null>(null)
  const [submittedAt, setSubmittedAt] = useState<string>('')
  const numberInputRef = useRef<HTMLInputElement>(null)

  const isSubmitted = submittedFormData === formData

  const cardInfo = numberValidation.card
  const codeName = cardInfo?.code?.name || 'CVV'
  const codeSize: number | number[] = cardInfo?.code?.size ?? [3, 4]
  const rawDigits = formData.number.replace(/\D/g, '')
  const luhnReport = computeLuhnReport(formData.number)

  const isFormCompletelyValid =
    numberValidation.isValid &&
    expirationValidation.isValid &&
    cvvValidation.isValid &&
    nameValidation.isValid &&
    postalValidation.isValid

  const numberState = getFieldState(formData.number, numberValidation)
  const nameState = getFieldState(formData.holderName, nameValidation)
  const expirationState = getFieldState(formData.expiration, expirationValidation)
  const cvvState = getFieldState(formData.cvv, cvvValidation)
  const postalState = getFieldState(formData.postalCode, postalValidation)

  const numberErrorText =
    luhnReport && !luhnReport.isValidChecksum ? 'Checksum failed' : 'Invalid number'

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '')
    const nextValidation = validateCardNumber(rawVal)
    const nextLengths = nextValidation.card?.lengths
    // Cap to max length defined by the incoming card brand or fallback 19
    const maxLen =
      nextLengths && nextLengths.length > 0 ? Math.max(...nextLengths) : 19
    const trimmed = rawVal.slice(0, maxLen)
    const trimmedValidation =
      trimmed === rawVal ? nextValidation : validateCardNumber(trimmed)
    const nextGaps = trimmedValidation.card?.gaps || [4, 8, 12]
    const formatted = formatCardNumber(trimmed, nextGaps)

    onChange({
      ...formData,
      number: formatted,
    })
  }

  const handleExpirationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatExpirationDate(e.target.value)
    onChange({
      ...formData,
      expiration: formatted,
    })
  }

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/\D/g, '')
    const maxLen = Array.isArray(codeSize) ? Math.max(...codeSize) : codeSize
    onChange({
      ...formData,
      cvv: rawVal.slice(0, maxLen),
    })
  }

  const handleCopyNumber = async () => {
    if (!rawDigits || !navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(rawDigits)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const handleClear = () => {
    onChange({
      number: '',
      holderName: '',
      expiration: '',
      cvv: '',
      postalCode: '',
    })
    setSubmittedFormData(null)
    setSubmissionSuccess(null)
    setSubmittedAt('')
    onFlipCard(false)
    numberInputRef.current?.focus()
  }

  const handleRandomPreset = () => {
    const validPresets = PRESET_CARDS.filter((p) => p.isValid)
    const random = validPresets[Math.floor(Math.random() * validPresets.length)]
    onSelectPreset(random)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittedFormData(formData)
    setSubmissionSuccess(isFormCompletelyValid)
    setSubmittedAt(formatLocalTimestamp(new Date()))
  }

  const auditChecks = [
    { label: 'PAN', passed: numberValidation.isValid },
    { label: 'Luhn', passed: Boolean(luhnReport?.isValidChecksum) },
    { label: 'Expiry', passed: expirationValidation.isValid },
    { label: 'Code', passed: cvvValidation.isValid },
    { label: 'Name', passed: nameValidation.isValid },
    { label: 'Postal', passed: postalValidation.isValid },
  ]

  return (
    <div className="ledger-panel rounded-lg overflow-hidden">
      {/* Top Specimen Bar */}
      <div className="bg-[var(--surface-subtle)]/65 px-5 py-3 border-b border-[var(--border)] space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="ledger-label mr-1.5">Specimens</span>
          {QUICK_SPECIMENS.map(({ id, label }) => {
            const preset = PRESET_CARDS.find((p) => p.id === id)
            if (!preset) return null
            const isActive =
              rawDigits === preset.number &&
              formData.expiration === `${preset.expMonth} / ${preset.expYear}`
            const isInvalidSpecimen = !preset.isValid

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? isInvalidSpecimen
                      ? 'border-[var(--err-border)] bg-[var(--err-bg)] text-[var(--err)]'
                      : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : isInvalidSpecimen
                    ? 'border-[var(--border)] bg-[var(--surface)] text-[var(--err)] hover:border-[var(--err-border)] hover:bg-[var(--err-bg)]/50'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]/70">
          <select
            aria-label="Load preset test card"
            className="text-[11px] font-medium py-1 px-2.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
            onChange={(e) => {
              const selected = PRESET_CARDS.find((p) => p.id === e.target.value)
              if (selected) onSelectPreset(selected)
            }}
            value=""
          >
            <option value="" disabled>
              All 17 network presets…
            </option>
            {PRESET_CARDS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name} {preset.isValid ? '✓' : '✗'}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleRandomPreset}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium py-1 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              title="Load a random valid specimen"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Random</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium py-1 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              title="Clear all fields"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
        {/* FIELD 1: Card Number */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="cardNumber"
              className="ledger-label flex items-center gap-2"
            >
              <span>Card Number</span>
              {cardInfo && (
                <>
                  <span className="text-[var(--border-strong)]" aria-hidden="true">
                    /
                  </span>
                  <span className="font-mono text-[11px] font-medium normal-case tracking-normal text-[var(--ink-secondary)]">
                    {cardInfo.niceType}
                  </span>
                </>
              )}
            </label>

            <FieldStatus
              state={numberState}
              validText="Luhn verified"
              warnText="Incomplete"
              errorText={numberErrorText}
            />
          </div>

          <div className="relative flex items-center">
            {/* Embedded Card Brand Icon */}
            <div className="absolute left-3 flex items-center pointer-events-none">
              <CardBrandLogo type={cardInfo?.type} size="sm" />
            </div>

            <input
              ref={numberInputRef}
              id="cardNumber"
              name="cardNumber"
              type="text"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              value={formData.number}
              onChange={handleNumberChange}
              onFocus={() => onFlipCard(false)}
              data-state={numberState}
              className="ledger-input rounded-md w-full pl-14 pr-11 py-2.5 font-mono text-[14px] sm:text-base tracking-[0.06em] sm:tracking-[0.12em]"
            />

            {/* Copy Digits Action */}
            {rawDigits && (
              <button
                type="button"
                onClick={handleCopyNumber}
                className="absolute right-2.5 p-1.5 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                title={copied ? 'Digits copied' : 'Copy raw card digits'}
                aria-label="Copy raw card digits"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[var(--ok)]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          {/* Quiet BIN/IIN & Length Helper Line */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] mt-1.5 font-mono">
            <span>
              {rawDigits.length >= 6
                ? `BIN/IIN ${rawDigits.slice(0, 6)}`
                : rawDigits.length > 0
                ? `Prefix ${rawDigits}…`
                : '15 networks: Visa, MC, Amex, Discover, JCB, Diners, UnionPay, Maestro + 7'}
            </span>
            <span>
              {cardInfo
                ? `Lengths: ${cardInfo.lengths.join(', ')} (${rawDigits.length} entered)`
                : rawDigits.length > 0
                ? `${rawDigits.length} digits`
                : 'ISO/IEC 7812'}
            </span>
          </div>
        </div>

        {/* FIELD 2: Cardholder Name */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="holderName" className="ledger-label">
              Cardholder Name
            </label>
            <FieldStatus
              state={nameState}
              validText="Verified"
              warnText="Incomplete"
              errorText="Invalid"
            />
          </div>

          <input
            id="holderName"
            name="holderName"
            type="text"
            autoComplete="cc-name"
            placeholder="ALEXANDER SMITH"
            value={formData.holderName}
            onChange={(e) =>
              onChange({
                ...formData,
                holderName: e.target.value,
              })
            }
            onFocus={() => onFlipCard(false)}
            data-state={nameState}
            className="ledger-input rounded-md w-full px-3.5 py-2.5 text-sm font-medium uppercase tracking-[0.08em]"
          />
        </div>

        {/* ROW 3: Expires, Security Code, Billing Postal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Expiration Date */}
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <label htmlFor="expiration" className="ledger-label">
                Expires
              </label>
              <FieldStatus
                state={expirationState}
                validText="Current"
                warnText="Incomplete"
                errorText="Invalid"
              />
            </div>

            <input
              id="expiration"
              name="expiration"
              type="text"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              value={formData.expiration}
              onChange={handleExpirationChange}
              onFocus={() => onFlipCard(false)}
              data-state={expirationState}
              className="ledger-input rounded-md w-full px-3.5 py-2.5 font-mono text-sm tracking-[0.08em]"
            />
          </div>

          {/* Security Code (CVV / CVC / CID / CVN / CVE / CVP2) */}
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <label
                htmlFor="cvv"
                className="ledger-label flex items-center gap-1"
                title={`${codeName} security code`}
              >
                <span>{codeName}</span>
                <span className="font-mono text-[10px] font-normal normal-case tracking-normal text-[var(--ink-muted)]">
                  ({Array.isArray(codeSize) ? codeSize.join('–') : codeSize}d)
                </span>
              </label>
              <FieldStatus
                state={cvvState}
                validText="Valid"
                warnText="Incomplete"
                errorText="Invalid"
              />
            </div>

            <div className="relative flex items-center">
              <input
                id="cvv"
                name="cvv"
                type={showCvv ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="cc-csc"
                placeholder={'•'.repeat(Array.isArray(codeSize) ? codeSize[0] : codeSize)}
                value={formData.cvv}
                onChange={handleCvvChange}
                onFocus={() => onFlipCard(true)}
                data-state={cvvState}
                className="ledger-input rounded-md w-full pl-3.5 pr-9 py-2.5 font-mono text-sm tracking-[0.14em]"
              />
              <button
                type="button"
                onClick={() => {
                  setShowCvv((prev) => !prev)
                  onFlipCard(true)
                }}
                className="absolute right-2 p-1 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                aria-label={showCvv ? `Hide ${codeName}` : `Show ${codeName}`}
                title={showCvv ? `Hide ${codeName}` : `Show ${codeName}`}
              >
                {showCvv ? (
                  <EyeOff className="w-3.5 h-3.5" />
                ) : (
                  <Eye className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Billing Postal Code */}
          <div>
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <label htmlFor="postalCode" className="ledger-label">
                Billing Postal
              </label>
              <FieldStatus
                state={postalState}
                validText="Valid"
                warnText="Incomplete"
                errorText="Invalid"
              />
            </div>

            <input
              id="postalCode"
              name="postalCode"
              type="text"
              autoComplete="postal-code"
              placeholder="90210"
              value={formData.postalCode}
              onChange={(e) =>
                onChange({
                  ...formData,
                  postalCode: e.target.value.toUpperCase(),
                })
              }
              onFocus={() => onFlipCard(false)}
              data-state={postalState}
              className="ledger-input rounded-md w-full px-3.5 py-2.5 font-mono text-sm tracking-[0.06em]"
            />
          </div>
        </div>

        {/* Primary Verification Action */}
        <div className="pt-1">
          <button
            type="submit"
            className={`w-full py-2.5 px-4 rounded-md text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              isFormCompletelyValid
                ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#FCFBF8] dark:text-[#0E1411] border border-transparent'
                : 'bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--ink-secondary)] border border-[var(--border-strong)]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Verify &amp; Audit Card Details</span>
          </button>
        </div>

        {/* Verification Audit Certificate / Receipt */}
        {isSubmitted && (
          <div
            role="status"
            aria-live="polite"
            className={`animate-panel-enter rounded-md border border-[var(--border-strong)] border-l-[3px] bg-[var(--surface-subtle)]/55 overflow-hidden ${
              submissionSuccess
                ? 'border-l-[var(--ok)]'
                : 'border-l-[var(--err)]'
            }`}
          >
            <div className="px-4 py-3 flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 w-4 h-4 rounded-[3px] flex items-center justify-center shrink-0 border ${
                    submissionSuccess
                      ? 'bg-[var(--ok-bg)] border-[var(--ok-border)] text-[var(--ok)]'
                      : 'bg-[var(--err-bg)] border-[var(--err-border)] text-[var(--err)]'
                  }`}
                >
                  {submissionSuccess ? (
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  ) : (
                    <X className="w-3 h-3 stroke-[2.5]" />
                  )}
                </span>
                <div>
                  <div className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                    {submissionSuccess
                      ? 'Verification Certificate — Passed'
                      : 'Verification Audit — Discrepancy Detected'}
                  </div>
                  <p className="text-[11px] text-[var(--ink-secondary)] mt-0.5">
                    {submissionSuccess
                      ? `${cardInfo?.niceType || 'Payment instrument'} passed Luhn mod-10 checksum, length, expiry, ${codeName}, cardholder, and postal validation.`
                      : 'One or more instrument fields failed Braintree card-validator checks. Review highlighted fields above.'}
                  </p>
                </div>
              </div>

              {submittedAt && (
                <span className="font-mono text-[10.5px] text-[var(--ink-muted)] shrink-0">
                  {submittedAt}
                </span>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface)]/75 flex flex-wrap items-center gap-1.5">
              {auditChecks.map((check) => (
                <span
                  key={check.label}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border font-mono text-[10px] font-semibold tracking-[0.04em] uppercase ${
                    check.passed
                      ? 'bg-[var(--ok-bg)] border-[var(--ok-border)] text-[var(--ok)]'
                      : 'bg-[var(--err-bg)] border-[var(--err-border)] text-[var(--err)]'
                  }`}
                >
                  {check.passed ? (
                    <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                  ) : (
                    <X className="w-2.5 h-2.5 stroke-[2.5]" />
                  )}
                  <span>{check.label}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
