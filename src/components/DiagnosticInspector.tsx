import React, { useState } from 'react'
import { Copy, Check } from 'lucide-react'
import type {
  CardFormData,
  CardNumberValidation,
  ExpirationDateValidation,
  ExpirationMonthValidation,
  ExpirationYearValidation,
  GenericValidation,
} from '../types/card'
import {
  computeLuhnReport,
  validateExpirationMonth,
  validateExpirationYear,
} from '../utils/cardValidator'

interface DiagnosticInspectorProps {
  formData: CardFormData
  numberValidation: CardNumberValidation
  expirationValidation: ExpirationDateValidation
  cvvValidation: GenericValidation
  nameValidation: GenericValidation
  postalValidation: GenericValidation
}

type InspectorTab = 'overview' | 'luhn' | 'rawJson'
type CellVerdict = 'VALID' | 'PENDING' | 'INVALID'

function getCellVerdict(isValid: boolean, isPotentiallyValid: boolean): CellVerdict {
  if (isValid) return 'VALID'
  if (isPotentiallyValid) return 'PENDING'
  return 'INVALID'
}

const StatusTag: React.FC<{ verdict: CellVerdict }> = ({ verdict }) => {
  const styles =
    verdict === 'VALID'
      ? 'bg-[var(--ok-bg)] text-[var(--ok)] border-[var(--ok-border)]'
      : verdict === 'PENDING'
      ? 'bg-[var(--warn-bg)] text-[var(--warn)] border-[var(--warn-border)]'
      : 'bg-[var(--err-bg)] text-[var(--err)] border-[var(--err-border)]'

  return (
    <span
      className={`px-1.5 py-0.5 rounded-[3px] border font-mono text-[10px] font-semibold tracking-[0.07em] uppercase shrink-0 ${styles}`}
    >
      {verdict}
    </span>
  )
}

interface TelemetryRowProps {
  label: string
  value: React.ReactNode
  tone?: 'default' | 'ok' | 'err' | 'accent' | 'muted'
}

const TelemetryRow: React.FC<TelemetryRowProps> = ({
  label,
  value,
  tone = 'default',
}) => {
  const valueClass =
    tone === 'ok'
      ? 'text-[var(--ok)] font-semibold'
      : tone === 'err'
      ? 'text-[var(--err)] font-semibold'
      : tone === 'accent'
      ? 'text-[var(--accent)] font-semibold'
      : tone === 'muted'
      ? 'text-[var(--ink-muted)]'
      : 'text-[var(--ink)] font-medium'

  return (
    <div className="flex items-baseline justify-between gap-2 font-mono text-[11px] leading-relaxed">
      <span className="text-[var(--ink-muted)] shrink-0">{label}</span>
      <span
        aria-hidden="true"
        className="flex-1 border-b border-dotted border-[var(--border)] min-w-[16px] -translate-y-[3px]"
      />
      <span className={`text-right truncate ${valueClass}`}>{value}</span>
    </div>
  )
}

const JSON_TOKEN_REGEX =
  /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:]/g

function renderJsonLine(line: string, lineIndex: number): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  let tokenIdx = 0

  JSON_TOKEN_REGEX.lastIndex = 0
  let match: RegExpExecArray | null = JSON_TOKEN_REGEX.exec(line)

  while (match !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index))
    }

    const fullMatch = match[0]
    const quotedString = match[1]
    const colonAfterKey = match[2]
    const keyword = match[3]

    if (quotedString !== undefined) {
      if (colonAfterKey !== undefined) {
        nodes.push(
          <span key={`k-${lineIndex}-${tokenIdx}`} className="text-[#EAE4D8]">
            {quotedString}
          </span>
        )
        nodes.push(
          <span key={`c-${lineIndex}-${tokenIdx}`} className="text-[#756E63]">
            {colonAfterKey}
          </span>
        )
      } else {
        nodes.push(
          <span key={`s-${lineIndex}-${tokenIdx}`} className="text-[#A8C9B5]">
            {quotedString}
          </span>
        )
      }
    } else if (keyword !== undefined) {
      const keywordClass =
        keyword === 'true'
          ? 'text-[#49C68D] font-medium'
          : keyword === 'false'
          ? 'text-[#E66464] font-medium'
          : 'text-[#8A8275] italic'
      nodes.push(
        <span key={`kw-${lineIndex}-${tokenIdx}`} className={keywordClass}>
          {keyword}
        </span>
      )
    } else if (/^-?\d/.test(fullMatch)) {
      nodes.push(
        <span key={`n-${lineIndex}-${tokenIdx}`} className="text-[#D5A358]">
          {fullMatch}
        </span>
      )
    } else {
      nodes.push(
        <span key={`p-${lineIndex}-${tokenIdx}`} className="text-[#756E63]">
          {fullMatch}
        </span>
      )
    }

    lastIndex = match.index + fullMatch.length
    tokenIdx += 1
    match = JSON_TOKEN_REGEX.exec(line)
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex))
  }

  return nodes
}

export const DiagnosticInspector: React.FC<DiagnosticInspectorProps> = ({
  formData,
  numberValidation,
  expirationValidation,
  cvvValidation,
  nameValidation,
  postalValidation,
}) => {
  const [activeTab, setActiveTab] = useState<InspectorTab>('overview')
  const [copiedJson, setCopiedJson] = useState(false)

  // Compute month & year specific validators
  const expMonthValidation: ExpirationMonthValidation = validateExpirationMonth(
    expirationValidation.month || ''
  )
  const expYearValidation: ExpirationYearValidation = validateExpirationYear(
    expirationValidation.year || ''
  )

  // Compute live Luhn step-by-step report
  const luhnReport = computeLuhnReport(formData.number)

  const rawInspectionData = {
    cardValidator: {
      number: {
        rawInput: formData.number,
        cleaned: formData.number.replace(/\D/g, ''),
        isValid: numberValidation.isValid,
        isPotentiallyValid: numberValidation.isPotentiallyValid,
        card: numberValidation.card,
      },
      expirationDate: {
        rawInput: formData.expiration,
        isValid: expirationValidation.isValid,
        isPotentiallyValid: expirationValidation.isPotentiallyValid,
        month: expirationValidation.month,
        year: expirationValidation.year,
      },
      expirationMonth: {
        month: expirationValidation.month,
        isValid: expMonthValidation.isValid,
        isPotentiallyValid: expMonthValidation.isPotentiallyValid,
        isValidForThisYear: expMonthValidation.isValidForThisYear,
      },
      expirationYear: {
        year: expirationValidation.year,
        isValid: expYearValidation.isValid,
        isPotentiallyValid: expYearValidation.isPotentiallyValid,
        isCurrentYear: expYearValidation.isCurrentYear,
      },
      cvv: {
        rawInput: formData.cvv,
        isValid: cvvValidation.isValid,
        isPotentiallyValid: cvvValidation.isPotentiallyValid,
        expectedCode: numberValidation.card?.code || { name: 'CVV', size: [3, 4] },
      },
      cardholderName: {
        rawInput: formData.holderName,
        isValid: nameValidation.isValid,
        isPotentiallyValid: nameValidation.isPotentiallyValid,
      },
      postalCode: {
        rawInput: formData.postalCode,
        isValid: postalValidation.isValid,
        isPotentiallyValid: postalValidation.isPotentiallyValid,
      },
    },
  }

  const formattedJson = JSON.stringify(rawInspectionData, null, 2)
  const jsonLines = formattedJson.split('\n')

  const handleCopyJson = async () => {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(formattedJson)
      setCopiedJson(true)
      setTimeout(() => setCopiedJson(false), 2000)
    } catch {
      setCopiedJson(false)
    }
  }

  const numberVerdict = getCellVerdict(
    numberValidation.isValid,
    numberValidation.isPotentiallyValid
  )
  const expiryVerdict = getCellVerdict(
    expirationValidation.isValid,
    expirationValidation.isPotentiallyValid
  )
  const cvvVerdict = getCellVerdict(
    cvvValidation.isValid,
    cvvValidation.isPotentiallyValid
  )
  const identityVerdict: CellVerdict =
    nameValidation.isValid && postalValidation.isValid
      ? 'VALID'
      : !nameValidation.isPotentiallyValid || !postalValidation.isPotentiallyValid
      ? 'INVALID'
      : 'PENDING'

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: 'overview', label: 'API Matrix' },
    { id: 'luhn', label: 'Luhn Mod-10' },
    { id: 'rawJson', label: 'JSON Payload' },
  ]

  return (
    <div className="ledger-panel rounded-lg overflow-hidden">
      {/* Instrument Header & Underlined Tab Switch */}
      <div className="px-5 border-b border-[var(--border)] bg-[var(--surface-subtle)]/55 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="py-3.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h3 className="text-sm font-semibold tracking-tight text-[var(--ink)]">
            Validation Engine Telemetry
          </h3>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            ISO/IEC 7812 · Luhn Mod-10
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Diagnostic inspector views"
          className="flex items-center gap-5 -mb-px"
        >
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 pt-2 text-xs transition-colors border-b-2 cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab 1: API Matrix (2x2 Architectural Hairline Ledger Grid) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 animate-panel-enter">
          {/* Cell 1: Number */}
          <div className="p-5 border-b border-[var(--border)] md:border-r">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                cardValidator.number()
              </span>
              <StatusTag verdict={numberVerdict} />
            </div>
            <div className="space-y-1.5">
              <TelemetryRow
                label="isValid"
                value={String(numberValidation.isValid)}
                tone={numberValidation.isValid ? 'ok' : 'err'}
              />
              <TelemetryRow
                label="isPotentiallyValid"
                value={String(numberValidation.isPotentiallyValid)}
              />
              <TelemetryRow
                label="card.niceType"
                value={numberValidation.card?.niceType || 'null'}
                tone={numberValidation.card ? 'accent' : 'muted'}
              />
              <TelemetryRow
                label="card.lengths"
                value={numberValidation.card?.lengths.join(', ') || '—'}
                tone={numberValidation.card ? 'default' : 'muted'}
              />
              <TelemetryRow
                label="card.gaps"
                value={
                  numberValidation.card
                    ? `[${numberValidation.card.gaps.join(', ')}]`
                    : '—'
                }
                tone={numberValidation.card ? 'default' : 'muted'}
              />
            </div>
          </div>

          {/* Cell 2: Expiration Date */}
          <div className="p-5 border-b border-[var(--border)]">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                cardValidator.expirationDate()
              </span>
              <StatusTag verdict={expiryVerdict} />
            </div>
            <div className="space-y-1.5">
              <TelemetryRow
                label="isValid"
                value={String(expirationValidation.isValid)}
                tone={expirationValidation.isValid ? 'ok' : 'err'}
              />
              <TelemetryRow
                label="month"
                value={expirationValidation.month || 'null'}
                tone={expirationValidation.month ? 'default' : 'muted'}
              />
              <TelemetryRow
                label="year"
                value={expirationValidation.year || 'null'}
                tone={expirationValidation.year ? 'default' : 'muted'}
              />
              <TelemetryRow
                label="month.isValidForThisYear"
                value={String(expMonthValidation.isValidForThisYear)}
              />
              <TelemetryRow
                label="year.isCurrentYear"
                value={String(expYearValidation.isCurrentYear)}
              />
            </div>
          </div>

          {/* Cell 3: CVV */}
          <div className="p-5 border-b md:border-b-0 border-[var(--border)] md:border-r">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                cardValidator.cvv()
              </span>
              <StatusTag verdict={cvvVerdict} />
            </div>
            <div className="space-y-1.5">
              <TelemetryRow
                label="isValid"
                value={String(cvvValidation.isValid)}
                tone={cvvValidation.isValid ? 'ok' : 'err'}
              />
              <TelemetryRow
                label="isPotentiallyValid"
                value={String(cvvValidation.isPotentiallyValid)}
              />
              <TelemetryRow
                label="code.name"
                value={numberValidation.card?.code?.name || 'CVV'}
                tone="accent"
              />
              <TelemetryRow
                label="code.size"
                value={`${numberValidation.card?.code?.size ?? '3–4'} digits`}
              />
              <TelemetryRow
                label="input.length"
                value={`${formData.cvv.length} digits`}
                tone={formData.cvv.length > 0 ? 'default' : 'muted'}
              />
            </div>
          </div>

          {/* Cell 4: Cardholder Name + Postal Code */}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <span className="font-mono text-xs font-semibold text-[var(--ink)] truncate">
                cardValidator.cardholderName() + postalCode()
              </span>
              <StatusTag verdict={identityVerdict} />
            </div>
            <div className="space-y-1.5">
              <TelemetryRow
                label="name.isValid"
                value={String(nameValidation.isValid)}
                tone={nameValidation.isValid ? 'ok' : 'err'}
              />
              <TelemetryRow
                label="name.isPotentiallyValid"
                value={String(nameValidation.isPotentiallyValid)}
              />
              <TelemetryRow
                label="postal.isValid"
                value={String(postalValidation.isValid)}
                tone={postalValidation.isValid ? 'ok' : 'err'}
              />
              <TelemetryRow
                label="postal.isPotentiallyValid"
                value={String(postalValidation.isPotentiallyValid)}
              />
              <TelemetryRow
                label="postal.minLength"
                value="3 chars"
                tone="muted"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Luhn Mod-10 Mathematical Calculation Tape */}
      {activeTab === 'luhn' && (
        <div className="animate-panel-enter">
          {/* Summary Equation Strip */}
          <div className="px-5 py-4 bg-[var(--surface-subtle)]/45 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="ledger-label">Luhn Modulo-10 Calculation Tape</div>
              <p className="text-[11px] text-[var(--ink-secondary)] mt-1">
                From right to left, digits at even positions are multiplied by 2; products exceeding 9 subtract 9. Valid PANs satisfy Σ mod 10 = 0.
              </p>
            </div>

            {luhnReport && (
              <div className="flex items-center gap-2 shrink-0">
                <div className="px-2.5 py-1 rounded-[4px] border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-xs text-[var(--ink)] font-medium">
                  Σ {luhnReport.sum} mod 10 = {luhnReport.sum % 10}
                </div>
                <span
                  className={`px-2 py-1 rounded-[4px] border font-mono text-[11px] font-semibold tracking-[0.07em] uppercase ${
                    luhnReport.isValidChecksum
                      ? 'bg-[var(--ok-bg)] border-[var(--ok-border)] text-[var(--ok)]'
                      : 'bg-[var(--err-bg)] border-[var(--err-border)] text-[var(--err)]'
                  }`}
                >
                  {luhnReport.isValidChecksum ? 'PASS' : 'FAIL'}
                </span>
              </div>
            )}
          </div>

          {luhnReport ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center font-mono">
                  <tbody>
                    {/* Row 1: 1-based Index from right */}
                    <tr className="border-b border-[var(--border)] text-[10px]">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-4 py-2 text-left font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)] whitespace-nowrap"
                      >
                        Index (R→L)
                      </th>
                      {luhnReport.steps.map((_, idx) => {
                        const rightIndex = luhnReport.steps.length - idx
                        const isCheckDigit = rightIndex === 1
                        return (
                          <td
                            key={`idx-${idx}`}
                            className={`px-2 py-2 min-w-[38px] ${
                              isCheckDigit
                                ? 'text-[var(--accent)] font-semibold'
                                : 'text-[var(--ink-muted)]'
                            }`}
                            title={isCheckDigit ? 'Check digit (position 1)' : `Position ${rightIndex} from right`}
                          >
                            {rightIndex}
                          </td>
                        )
                      })}
                    </tr>

                    {/* Row 2: Raw Digit */}
                    <tr className="border-b border-[var(--border)]">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)] whitespace-nowrap"
                      >
                        Raw Digit
                      </th>
                      {luhnReport.steps.map((step, idx) => (
                        <td
                          key={`raw-${idx}`}
                          className="px-2 py-2.5 text-sm font-semibold text-[var(--ink)]"
                        >
                          {step.digit}
                        </td>
                      ))}
                    </tr>

                    {/* Row 3: Weight */}
                    <tr className="border-b border-[var(--border)] text-[11px]">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)] whitespace-nowrap"
                      >
                        Weight
                      </th>
                      {luhnReport.steps.map((step, idx) => (
                        <td
                          key={`wt-${idx}`}
                          className={`px-2 py-2 ${
                            step.isDoubled
                              ? 'bg-[var(--brass-soft)] text-[var(--brass)] font-semibold'
                              : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {step.isDoubled ? '×2' : '×1'}
                        </td>
                      ))}
                    </tr>

                    {/* Row 4: Product (showing -9 reduction explicitly) */}
                    <tr className="border-b border-[var(--border)] text-[11px]">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-4 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-muted)] whitespace-nowrap"
                      >
                        Product
                      </th>
                      {luhnReport.steps.map((step, idx) => {
                        const wasReduced = step.isDoubled && step.doubledValue > 9
                        return (
                          <td
                            key={`prod-${idx}`}
                            className={`px-2 py-2 whitespace-nowrap ${
                              wasReduced
                                ? 'bg-[var(--brass-soft)] text-[var(--brass)] font-semibold'
                                : step.isDoubled
                                ? 'bg-[var(--brass-soft)]/55 text-[var(--brass)]'
                                : 'text-[var(--ink-muted)]'
                            }`}
                            title={
                              wasReduced
                                ? `${step.digit} × 2 = ${step.doubledValue}; ${step.doubledValue} − 9 = ${step.finalSumContribution}`
                                : undefined
                            }
                          >
                            {wasReduced
                              ? `${step.doubledValue}→${step.finalSumContribution}`
                              : step.doubledValue}
                          </td>
                        )
                      })}
                    </tr>

                    {/* Row 5: Final Sum Contribution */}
                    <tr className="text-xs">
                      <th
                        scope="row"
                        className="sticky left-0 z-10 bg-[var(--surface-subtle)] border-r border-[var(--border)] px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.07em] text-[var(--ink)] whitespace-nowrap"
                      >
                        Contribution
                      </th>
                      {luhnReport.steps.map((step, idx) => (
                        <td
                          key={`sum-${idx}`}
                          className={`px-2 py-2.5 font-bold ${
                            step.isDoubled
                              ? 'bg-[var(--brass-soft)]/35 text-[var(--ink)]'
                              : 'text-[var(--ink)]'
                          }`}
                        >
                          {step.finalSumContribution}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Footer Summation Tape */}
              <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-subtle)]/35 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--ink-secondary)]">
                <div className="truncate">
                  <span className="text-[var(--ink-muted)] mr-1.5">Σ =</span>
                  <span>
                    {luhnReport.steps.map((s) => s.finalSumContribution).join(' + ')}
                  </span>
                  <span className="font-semibold text-[var(--ink)] ml-1.5">
                    = {luhnReport.sum}
                  </span>
                </div>
                <span className="text-[var(--ink-muted)] shrink-0">
                  Index 1 ({luhnReport.steps[luhnReport.steps.length - 1]?.digit}) = check digit
                </span>
              </div>
            </>
          ) : (
            <div className="px-5 py-10 text-center">
              <p className="font-mono text-xs text-[var(--ink-muted)]">
                Enter at least 2 PAN digits to compute the Luhn Mod-10 calculation tape.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Raw JSON Payload in Obsidian Code Tray */}
      {activeTab === 'rawJson' && (
        <div className="bg-[#141311] text-[#EAE4D8] border-t border-[var(--border)] animate-panel-enter">
          {/* Code Tray Toolbar */}
          <div className="px-4 py-2.5 bg-[#1B1917] border-b border-[#2C2A25] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 font-mono text-[11px]">
              <span className="px-1.5 py-0.5 rounded-[3px] border border-[#3A3630] bg-[#24211E] text-[#D8CEBE] text-[10px] font-semibold tracking-[0.06em]">
                JSON
              </span>
              <span className="text-[#8A8275]">
                {jsonLines.length} lines · {formattedJson.length} chars
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium py-1 px-2.5 rounded-[4px] border border-[#3A3630] bg-[#24211E] text-[#EAE4D8] hover:bg-[#2F2C27] transition-colors cursor-pointer"
            >
              {copiedJson ? (
                <Check className="w-3.5 h-3.5 text-[#49C68D]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#B8AE9B]" />
              )}
              <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
            </button>
          </div>

          {/* Syntax-Colored Code Body */}
          <div className="overflow-auto max-h-[380px] p-4 font-mono text-[11.5px] leading-[1.6]">
            <table className="w-full border-collapse">
              <tbody>
                {jsonLines.map((line, idx) => (
                  <tr key={`json-line-${idx}`}>
                    <td
                      aria-hidden="true"
                      className="select-none pr-4 text-right align-top text-[#5D5850] w-8"
                    >
                      {idx + 1}
                    </td>
                    <td className="whitespace-pre align-top">
                      {renderJsonLine(line, idx)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
