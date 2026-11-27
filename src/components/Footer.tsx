import React from 'react'
import { Lock } from 'lucide-react'

export const Footer: React.FC = () => {
  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]/60">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11.5px] text-[var(--ink-muted)]">
        <div className="flex items-center gap-2 text-center sm:text-left">
          <Lock className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0 stroke-[1.75]" aria-hidden="true" />
          <span>Local browser execution only — card numbers never leave this device.</span>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] shrink-0">
          <a
            href="https://github.com/braintree/card-validator"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] hover:text-[var(--ink)] underline-offset-4 hover:underline transition-colors"
          >
            braintree/card-validator
          </a>
          <span className="text-[var(--border-strong)]" aria-hidden="true">
            /
          </span>
          <a
            href="https://en.wikipedia.org/wiki/ISO/IEC_7812"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] hover:text-[var(--ink)] underline-offset-4 hover:underline transition-colors"
          >
            ISO/IEC 7812
          </a>
          <span className="text-[var(--border-strong)]" aria-hidden="true">
            /
          </span>
          <a
            href="https://pages.github.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--ink-secondary)] hover:text-[var(--ink)] underline-offset-4 hover:underline transition-colors"
          >
            GitHub Pages
          </a>
        </div>
      </div>
    </footer>
  )
}
