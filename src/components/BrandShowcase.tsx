import React, { useMemo, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { creditCardType, PRESET_CARDS } from '../utils/cardValidator'
import { CardBrandLogo } from './CardBrandLogo'
import type { PresetCardItem } from '../types/card'

interface BrandShowcaseProps {
  onSelectPreset: (preset: PresetCardItem) => void
  currentBrand?: string | null
}

export const BrandShowcase: React.FC<BrandShowcaseProps> = ({
  onSelectPreset,
  currentBrand,
}) => {
  const [searchQuery, setSearchQuery] = useState('')

  const allNetworks = useMemo(() => {
    const cardTypes = creditCardType.types as Record<string, string>
    return Object.keys(cardTypes).map((key) => {
      const typeId = cardTypes[key]
      const info = creditCardType.getTypeInfo(typeId)
      const matchedPreset = PRESET_CARDS.find((p) => p.type === typeId && p.isValid)
      return {
        key,
        typeId,
        info,
        matchedPreset,
      }
    })
  }, [])

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredNetworks = useMemo(() => {
    if (!normalizedQuery) return allNetworks
    return allNetworks.filter(({ info }) => {
      const haystack = [
        info.niceType,
        info.type,
        info.code.name,
        `${info.code.size}`,
        info.lengths.join(' '),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(normalizedQuery)
    })
  }, [allNetworks, normalizedQuery])

  const lgTrailingSlots = (3 - (filteredNetworks.length % 3)) % 3
  const smNeedsFiller = filteredNetworks.length % 2 === 1

  return (
    <section
      aria-labelledby="network-directory-heading"
      className="ledger-panel rounded-lg overflow-hidden animate-panel-enter"
    >
      {/* Header & Search Bar */}
      <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2
              id="network-directory-heading"
              className="font-editorial text-xl font-medium tracking-tight text-[var(--ink)] leading-snug"
            >
              ISO/IEC 7812 Network Directory
            </h2>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              {normalizedQuery
                ? `${filteredNetworks.length} / ${allNetworks.length}`
                : `${allNetworks.length} specs`}
            </span>
          </div>
          <p className="text-xs text-[var(--ink-secondary)] mt-0.5 max-w-2xl">
            15 payment networks supported by Braintree{' '}
            <code className="font-mono text-[11px] text-[var(--ink)]">card-validator</code> with
            pattern, length, gap, and security code specifications.
          </p>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Filter payment networks by name, slug, or security code"
            placeholder="Filter network, slug, or CID..."
            className="ledger-input rounded-md w-full pl-8 pr-8 py-1.5 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear network filter"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Architectural Hairline Grid */}
      {filteredNetworks.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-[var(--border)]">
          {filteredNetworks.map(({ key, typeId, info, matchedPreset }) => {
            const isCurrent = currentBrand === typeId

            return (
              <div
                key={key}
                style={
                  isCurrent
                    ? { boxShadow: 'inset 0 2px 0 0 var(--accent)' }
                    : undefined
                }
                className="bg-[var(--surface)] p-5 flex flex-col justify-between transition-colors hover:bg-[var(--surface-hover)]/60"
              >
                <div>
                  {/* Cell Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CardBrandLogo type={typeId} size="sm" />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[var(--ink)] leading-tight truncate">
                          {info.niceType}
                        </h3>
                        <span className="block text-[11px] font-mono text-[var(--ink-muted)] truncate mt-0.5">
                          {info.type}
                        </span>
                      </div>
                    </div>

                    {isCurrent && (
                      <span className="font-mono text-[10px] font-semibold tracking-widest uppercase text-[var(--accent)] shrink-0 pt-0.5">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  {/* Metadata Rows */}
                  <dl className="mt-4 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[11px]">
                    <div className="py-1.5 flex items-baseline justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Lengths</dt>
                      <dd className="font-mono font-medium text-[var(--ink-secondary)] text-right">
                        {info.lengths.join(', ')} digits
                      </dd>
                    </div>
                    <div className="py-1.5 flex items-baseline justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Security Code</dt>
                      <dd className="font-mono font-medium text-[var(--ink-secondary)] text-right">
                        {info.code.name} ({info.code.size}d)
                      </dd>
                    </div>
                    <div className="py-1.5 flex items-baseline justify-between gap-3">
                      <dt className="text-[var(--ink-muted)]">Gap Pattern</dt>
                      <dd className="font-mono font-medium text-[var(--ink-secondary)] text-right">
                        [{info.gaps.join(', ')}]
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Cell Footer Action */}
                {matchedPreset ? (
                  <button
                    type="button"
                    onClick={() => onSelectPreset(matchedPreset)}
                    className="mt-4 w-full py-1.5 px-3 rounded-md border border-[var(--border-strong)] bg-transparent text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)]/45 transition-colors flex items-center justify-between cursor-pointer"
                  >
                    <span>Load Specimen</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <div className="mt-4 py-1.5 px-3 rounded-md border border-dashed border-[var(--border)] text-center font-mono text-[11px] text-[var(--ink-muted)]">
                    Detection spec only
                  </div>
                )}
              </div>
            )
          })}

          {/* Subtle trailing fillers keep 1px hairline rules clean without border-color voids */}
          {smNeedsFiller && (
            <div
              aria-hidden="true"
              className="hidden sm:block lg:hidden bg-[var(--surface-subtle)]/30"
            />
          )}
          {Array.from({ length: lgTrailingSlots }).map((_, index) => (
            <div
              key={`lg-filler-${index}`}
              aria-hidden="true"
              className="hidden lg:block bg-[var(--surface-subtle)]/30"
            />
          ))}
        </div>
      ) : (
        <div className="px-6 py-12 text-center bg-[var(--surface)]">
          <p className="text-xs text-[var(--ink-secondary)]">
            No payment networks matched{' '}
            <span className="font-mono text-[var(--ink)]">&ldquo;{searchQuery}&rdquo;</span>.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="mt-2.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            Reset filter
          </button>
        </div>
      )}
    </section>
  )
}
