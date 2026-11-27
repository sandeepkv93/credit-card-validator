import React, { useEffect, useRef, useState } from 'react'
import { Download, Copy, Check } from 'lucide-react'
import { processBatchValidation, PRESET_CARDS } from '../utils/cardValidator'
import { CardBrandLogo } from './CardBrandLogo'
import type { BatchItemResult } from '../types/card'

const SAMPLE_BATCH_INPUT = Array.from(
  new Set([
    ...PRESET_CARDS.map((p) => p.number),
    '1234567890123456',
    '5555555555554444',
  ])
).join('\n')

type FilterMode = 'all' | 'valid' | 'invalid'

interface BatchValidatorProps {
  inputText?: string
  onInputTextChange?: (next: string) => void
}

export const BatchValidator: React.FC<BatchValidatorProps> = ({
  inputText: controlledInput,
  onInputTextChange,
}) => {
  const [internalInput, setInternalInput] = useState(SAMPLE_BATCH_INPUT)
  const inputText = controlledInput !== undefined ? controlledInput : internalInput
  const setInputText = (next: string) => {
    if (onInputTextChange) {
      onInputTextChange(next)
    } else {
      setInternalInput(next)
    }
  }
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const results: BatchItemResult[] = processBatchValidation(inputText)

  const totalCount = results.length
  const validCount = results.filter((r) => r.isValid).length
  const invalidCount = totalCount - validCount
  const passRate = totalCount > 0 ? Math.round((validCount / totalCount) * 100) : 0

  const filteredResults = results.filter((r) => {
    if (filterMode === 'valid') return r.isValid
    if (filterMode === 'invalid') return !r.isValid
    return true
  })

  const handleDownloadCsv = () => {
    const headers = [
      'Card Number',
      'Brand',
      'Is Valid',
      'Is Potentially Valid',
      'Length',
      'Expected Lengths',
      'Security Code',
    ]
    const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`
    const rows = filteredResults.map((r) => [
      escapeCsv(r.cleanedNumber),
      escapeCsv(r.brand),
      r.isValid,
      r.isPotentiallyValid,
      r.length,
      escapeCsv(r.expectedLengths.join(';')),
      escapeCsv(`${r.codeName} (${r.codeSize})`),
    ])
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'card-validator-batch-results.csv')
    document.body.appendChild(link)
    try {
      link.click()
    } finally {
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }

  const handleCopyResults = async () => {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(JSON.stringify(filteredResults, null, 2))
      setCopied(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false)
        copyTimerRef.current = null
      }, 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section
      aria-labelledby="batch-audit-heading"
      className="ledger-panel rounded-lg overflow-hidden animate-panel-enter"
    >
      {/* Header Bar */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="batch-audit-heading"
            className="font-editorial text-xl font-medium tracking-tight text-[var(--ink)] leading-snug"
          >
            Input &amp; Verification Ledger
          </h2>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
            Paste one PAN per line or delimiter-separated rows for instant Luhn and network classification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyResults}
            disabled={filteredResults.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[var(--ink-secondary)]" />
            )}
            <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={filteredResults.length === 0}
            className="inline-flex items-center gap-1.5 text-xs font-medium py-1.5 px-3 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fcfbf8] dark:text-[#0d1511] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Input Tray */}
      <div className="p-5 sm:p-6 border-b border-[var(--border)] bg-[var(--surface-subtle)]/40">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <label htmlFor="batchCardNumbers" className="ledger-label">
            PAN Input Stream
          </label>
          <div className="flex items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => setInputText(SAMPLE_BATCH_INPUT)}
              className="text-[var(--accent)] hover:underline font-medium transition-colors cursor-pointer"
            >
              Load Sample Set
            </button>
            <span aria-hidden="true" className="text-[var(--border-strong)] select-none">
              /
            </span>
            <button
              type="button"
              onClick={() => setInputText('')}
              disabled={inputText.length === 0}
              className="text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>
        </div>
        <textarea
          id="batchCardNumbers"
          rows={5}
          spellCheck={false}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Paste card numbers separated by newlines, commas, or semicolons..."
          className="ledger-input rounded-md w-full p-3 font-mono text-xs leading-relaxed resize-y"
        />
      </div>

      {/* KPI Ledger Strip */}
      <div className="grid grid-cols-3 divide-x divide-[var(--border)] border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="px-4 sm:px-6 py-4">
          <div className="ledger-label">Records Inspected</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[var(--ink)] tracking-tight">
            {totalCount}
          </div>
        </div>

        <div className="px-4 sm:px-6 py-4">
          <div className="ledger-label">Luhn Verified</div>
          <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
            <span className="font-mono text-2xl font-semibold text-[var(--ok)] tracking-tight">
              {validCount}
            </span>
            <span className="font-mono text-xs text-[var(--ink-muted)]">
              {passRate}%
            </span>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-4">
          <div className="ledger-label">Failed / Incomplete</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-[var(--err)] tracking-tight">
            {invalidCount}
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="px-5 sm:px-6 flex flex-wrap items-center justify-between gap-3 bg-[var(--surface)]">
        <div
          role="tablist"
          aria-label="Filter validation records"
          className="flex items-center gap-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'all'}
            onClick={() => setFilterMode('all')}
            className={`py-3 text-xs font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'border-[var(--ink)] text-[var(--ink)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
            }`}
          >
            All
            <span className="ml-1.5 font-mono text-[11px] opacity-80">{totalCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'valid'}
            onClick={() => setFilterMode('valid')}
            className={`py-3 text-xs font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
              filterMode === 'valid'
                ? 'border-[var(--ok)] text-[var(--ok)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
            }`}
          >
            Valid
            <span className="ml-1.5 font-mono text-[11px] opacity-80">{validCount}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'invalid'}
            onClick={() => setFilterMode('invalid')}
            className={`py-3 text-xs font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
              filterMode === 'invalid'
                ? 'border-[var(--err)] text-[var(--err)]'
                : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink-secondary)]'
            }`}
          >
            Invalid
            <span className="ml-1.5 font-mono text-[11px] opacity-80">{invalidCount}</span>
          </button>
        </div>

        <span className="py-2 text-[11px] font-mono text-[var(--ink-muted)]">
          Showing {filteredResults.length} of {totalCount} records
        </span>
      </div>

      {/* Results Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[var(--surface-subtle)]/70 border-y border-[var(--border)]">
            <tr>
              <th scope="col" className="ledger-label py-2.5 pl-5 sm:pl-6 pr-3 whitespace-nowrap">
                #
              </th>
              <th scope="col" className="ledger-label py-2.5 px-3 whitespace-nowrap">
                Network
              </th>
              <th scope="col" className="ledger-label py-2.5 px-3 whitespace-nowrap">
                Formatted PAN
              </th>
              <th scope="col" className="ledger-label py-2.5 px-3 whitespace-nowrap">
                Status
              </th>
              <th scope="col" className="ledger-label py-2.5 px-3 whitespace-nowrap">
                Length
              </th>
              <th scope="col" className="ledger-label py-2.5 pl-3 pr-5 sm:pr-6 whitespace-nowrap text-right">
                Security Code
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)]">
            {filteredResults.length > 0 ? (
              filteredResults.map((item, idx) => (
                <tr
                  key={item.id}
                  className="hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <td className="py-2.5 pl-5 sm:pl-6 pr-3 font-mono text-[11px] text-[var(--ink-muted)] whitespace-nowrap">
                    {String(idx + 1).padStart(2, '0')}
                  </td>

                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <CardBrandLogo type={item.brandType} size="sm" />
                      <span className="font-medium text-[var(--ink)]">{item.brand}</span>
                    </div>
                  </td>

                  <td className="py-2.5 px-3 font-mono font-medium text-[var(--ink)] tracking-wide whitespace-nowrap">
                    {item.formattedNumber || item.cleanedNumber}
                  </td>

                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {item.isValid ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm border font-mono text-[10px] font-semibold tracking-wider uppercase text-[var(--ok)] bg-[var(--ok-bg)] border-[var(--ok-border)]">
                        VALID
                      </span>
                    ) : item.isPotentiallyValid ? (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm border font-mono text-[10px] font-semibold tracking-wider uppercase text-[var(--warn)] bg-[var(--warn-bg)] border-[var(--warn-border)]">
                        PENDING
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm border font-mono text-[10px] font-semibold tracking-wider uppercase text-[var(--err)] bg-[var(--err-bg)] border-[var(--err-border)]">
                        INVALID
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap">
                    <span>{item.length}d</span>
                    {item.expectedLengths.length > 0 && (
                      <span className="text-[var(--ink-muted)] ml-1.5">
                        / {item.expectedLengths.join(',')}
                      </span>
                    )}
                  </td>

                  <td className="py-2.5 pl-3 pr-5 sm:pr-6 font-mono text-[11px] text-[var(--ink-secondary)] whitespace-nowrap text-right">
                    {item.codeName} ({item.codeSize}d)
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-10 px-6 text-center">
                  <p className="text-xs text-[var(--ink-muted)]">
                    {totalCount === 0
                      ? 'No PAN entries in the input stream.'
                      : 'No records matched the active filter.'}
                  </p>
                  {totalCount === 0 ? (
                    <button
                      type="button"
                      onClick={() => setInputText(SAMPLE_BATCH_INPUT)}
                      className="mt-2 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Load Sample Set
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className="mt-2 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Show all records
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
