import React from 'react'
import { Moon, Sun } from 'lucide-react'

export type ActiveTab = 'interactive' | 'generator' | 'batch' | 'inspector' | 'brands'

interface NavbarProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  isDark: boolean
  onToggleTheme: () => void
}

const NAV_ITEMS: ReadonlyArray<{ id: ActiveTab; label: string }> = [
  { id: 'interactive', label: 'Validator' },
  { id: 'generator', label: 'Generator' },
  { id: 'inspector', label: 'API & Luhn' },
  { id: 'batch', label: 'Batch Audit' },
  { id: 'brands', label: 'Networks (15)' },
]

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
}) => {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md sticky top-0 z-50 transition-colors">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Brand Monogram & Wordmark */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="w-7 h-7 rounded-[6px] bg-[var(--accent)] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 28 28"
              className="w-7 h-7"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Engraved card frame */}
              <rect
                x="4.25"
                y="6.75"
                width="19.5"
                height="14.5"
                rx="2.25"
                stroke="#FCFBF8"
                strokeWidth="1.35"
              />
              {/* Precision top hairline */}
              <line
                x1="4.75"
                y1="10.75"
                x2="23.25"
                y2="10.75"
                stroke="#FCFBF8"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
              {/* Brass EMV chip engraving */}
              <rect
                x="7"
                y="13.25"
                width="4.5"
                height="3.5"
                rx="0.75"
                fill="#E0B667"
              />
              <line
                x1="9.25"
                y1="13.25"
                x2="9.25"
                y2="16.75"
                stroke="#5C3E14"
                strokeWidth="0.6"
              />
              {/* Micro ledger bars */}
              <line
                x1="14"
                y1="14.25"
                x2="20.75"
                y2="14.25"
                stroke="#FCFBF8"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <line
                x1="14"
                y1="17"
                x2="18.25"
                y2="17"
                stroke="#FCFBF8"
                strokeOpacity="0.65"
                strokeWidth="1.1"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[15px] font-semibold tracking-tight text-[var(--ink)] leading-none">
              CardValidator
            </span>
            <span className="hidden sm:inline font-mono text-[10px] tracking-widest uppercase text-[var(--ink-muted)] border-l border-[var(--border)] pl-2.5 leading-none">
              ISO 7812
            </span>
          </div>
        </div>

        {/* Center Architectural Underline Navigation (Desktop) */}
        <nav
          className="hidden md:flex items-stretch h-full gap-1"
          aria-label="Primary navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`h-full inline-flex items-center px-3 text-[13px] tracking-[-0.005em] border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] font-medium'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle dark mode"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-[var(--brass)]" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>

          <a
            href="https://github.com/braintree/card-validator"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-strong)] text-[11px] font-mono text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            title="braintree/card-validator on GitHub"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span className="hidden lg:inline">braintree/card-validator</span>
            <span className="hidden sm:inline lg:hidden">card-validator</span>
          </a>
        </div>
      </div>

      {/* Architectural Underline Navigation (Mobile) */}
      <nav
        className="md:hidden border-t border-[var(--border)] px-4 flex items-center gap-1 overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-2.5 px-3 text-xs whitespace-nowrap border-b-2 -mb-px transition-colors cursor-pointer ${
                isActive
                  ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </nav>
    </header>
  )
}
