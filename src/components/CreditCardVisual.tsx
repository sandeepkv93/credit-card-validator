import React, { useState, useCallback, useId } from 'react'
import type { CardBrandInfo } from '../types/card'
import { getCardBrandDesign } from '../utils/cardValidator'
import { CardBrandLogo } from './CardBrandLogo'

interface CreditCardVisualProps {
  cardNumber: string
  holderName: string
  expiration: string
  cvv: string
  cardInfo: CardBrandInfo | null
  isFlipped: boolean
  onCardClick?: () => void
}

interface TiltState {
  rotateX: number
  rotateY: number
  glareX: number
  glareY: number
  active: boolean
}

const INITIAL_TILT: TiltState = {
  rotateX: 0,
  rotateY: 0,
  glareX: 20,
  glareY: 16,
  active: false,
}

export const CreditCardVisual: React.FC<CreditCardVisualProps> = ({
  cardNumber,
  holderName,
  expiration,
  cvv,
  cardInfo,
  isFlipped,
  onCardClick,
}) => {
  const [tilt, setTilt] = useState<TiltState>(INITIAL_TILT)
  const svgId = useId()
  const emvGoldId = `${svgId}-emv-gold`
  const emvSheenId = `${svgId}-emv-sheen`
  const foilSealId = `${svgId}-foil-seal`

  const brandDesign = getCardBrandDesign(cardInfo?.type)
  const isAmex = cardInfo?.type === 'american-express'

  // Determine gaps for card number formatting
  const gaps = cardInfo?.gaps || [4, 8, 12]
  const expectedLength = cardInfo?.lengths[0] || 16
  const rawDigits = cardNumber.replace(/\D/g, '')

  // Create formatted number display with placeholders
  const getMaskedFormattedNumber = () => {
    if (!rawDigits) {
      if (isAmex) {
        return '••••  ••••••  •••••'
      }
      return '••••  ••••  ••••  ••••'
    }

    const chars = rawDigits.split('')
    const groups: string[] = []
    let prevGap = 0

    for (const gap of gaps) {
      if (chars.length > gap) {
        groups.push(chars.slice(prevGap, gap).join(''))
        prevGap = gap
      } else {
        break
      }
    }
    groups.push(chars.slice(prevGap).join(''))

    return groups.join('  ')
  }

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height

    setTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 9,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      active: true,
    })
  }, [])

  const handleMouseLeave = useCallback(() => {
    setTilt(INITIAL_TILT)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!onCardClick) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onCardClick()
      }
    },
    [onCardClick]
  )

  const cardSurfaceShadow = `0 22px 42px -18px ${brandDesign.glowColor}, 0 8px 18px -10px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 255, 255, 0.14)`
  const fallbackLogoClass = !cardInfo?.type
    ? 'bg-white/10! border-white/15! text-white/60!'
    : ''

  return (
    <div className="w-full max-w-[400px] mx-auto select-none">
      {/* ISO/IEC 7810 ID-1 Proportion Stage (85.60 × 53.98 mm ≈ 1.586:1) */}
      <div
        className="perspective-1000 w-full aspect-[1.586/1] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--surface)] rounded-[14px]"
        onClick={onCardClick}
        onKeyDown={handleKeyDown}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        role="button"
        tabIndex={0}
        aria-label={isFlipped ? 'Card back face. Activate to flip to front.' : 'Card front face. Activate to flip to back.'}
        title="Click card to flip"
      >
        {/* Subtle mouse-tilt outer layer */}
        <div
          className={`w-full h-full transform-style-3d transition-transform ease-out ${
            tilt.active ? 'duration-150' : 'duration-500'
          }`}
          style={{
            transform: `rotateX(${tilt.rotateX.toFixed(2)}deg) rotateY(${tilt.rotateY.toFixed(2)}deg)`,
          }}
        >
          {/* 3D flip inner layer */}
          <div
            className={`relative w-full h-full transform-style-3d transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
          >
            {/* ================= CARD FRONT ================= */}
            <div
              className={`absolute inset-0 w-full h-full rounded-[14px] p-5 sm:p-6 flex flex-col justify-between backface-hidden overflow-hidden bg-gradient-to-br ${brandDesign.bgGradient}`}
              style={{ boxShadow: cardSurfaceShadow }}
            >
              {/* Banknote guilloché engraving + brushed metal texture */}
              <div className="absolute inset-0 card-guilloche opacity-65 pointer-events-none" />
              <div className="absolute inset-0 card-brushed pointer-events-none" />

              {/* Static top-left studio light reflection */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 18% 12%, rgba(255, 255, 255, 0.11), transparent 55%)',
                }}
              />

              {/* Subtle interactive specular sheen */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                style={{
                  opacity: tilt.active && !isFlipped ? 1 : 0,
                  background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 255, 255, 0.10), transparent 48%)`,
                }}
              />

              {/* Bottom hairline network accent */}
              <div
                className="absolute inset-x-0 bottom-0 h-[2px] pointer-events-none opacity-80"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${brandDesign.accentColor} 22%, ${brandDesign.accentColor} 78%, transparent 100%)`,
                }}
              />

              {/* Top Row: Precision EMV Chip + Contactless + Network Mark */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {/* Precision Metallic EMV Contact Chip (ISO 7816-2) */}
                  <svg
                    viewBox="0 0 46 35"
                    className="w-10 h-[30px] sm:w-[44px] sm:h-[33px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={emvGoldId} x1="0" y1="0" x2="46" y2="35" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#EAD6A3" />
                        <stop offset="32%" stopColor="#CBA65D" />
                        <stop offset="68%" stopColor="#E1C686" />
                        <stop offset="100%" stopColor="#9E7935" />
                      </linearGradient>
                      <linearGradient id={emvSheenId} x1="0" y1="0" x2="0" y2="35" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
                        <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
                        <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
                      </linearGradient>
                    </defs>
                    <rect x="0.75" y="0.75" width="44.5" height="33.5" rx="5" fill={`url(#${emvGoldId})`} />
                    <rect x="0.75" y="0.75" width="44.5" height="33.5" rx="5" fill={`url(#${emvSheenId})`} />
                    <rect
                      x="0.75"
                      y="0.75"
                      width="44.5"
                      height="33.5"
                      rx="5"
                      stroke="#F6E9C4"
                      strokeOpacity="0.6"
                      strokeWidth="0.75"
                    />
                    {/* Etched contact pad channels */}
                    <path
                      d="M15.5 1V11.5M15.5 23.5V34M30.5 1V11.5M30.5 23.5V34M1 11.5H15.5M30.5 11.5H45M1 17.5H12.5M33.5 17.5H45M1 23.5H15.5M30.5 23.5H45"
                      stroke="#6B4E1A"
                      strokeOpacity="0.58"
                      strokeWidth="0.95"
                    />
                    <rect
                      x="12.5"
                      y="10.25"
                      width="21"
                      height="14.5"
                      rx="3"
                      stroke="#6B4E1A"
                      strokeOpacity="0.62"
                      strokeWidth="0.95"
                    />
                    <path
                      d="M17.5 10.25V24.75M28.5 10.25V24.75"
                      stroke="#6B4E1A"
                      strokeOpacity="0.45"
                      strokeWidth="0.85"
                    />
                  </svg>

                  {/* Authentic EMVCo Contactless Arcs */}
                  <svg
                    viewBox="0 0 22 24"
                    className="w-[18px] h-[20px] text-white/55"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.5 9.25C5.6 10.75 5.6 13.25 4.5 14.75"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M8.1 6.9C10.1 9.8 10.1 14.2 8.1 17.1"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M11.8 4.6C14.7 8.9 14.7 15.1 11.8 19.4"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M15.6 2.4C19.4 8 19.4 16 15.6 21.6"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>

                {/* Network Mark */}
                <CardBrandLogo type={cardInfo?.type} size="md" className={fallbackLogoClass} />
              </div>

              {/* Middle Row: Embossed Tabular PAN + Specimen Metadata */}
              <div className="relative z-10 my-auto">
                <div className="flex items-baseline justify-between gap-2">
                  <div
                    className="font-mono text-[17px] sm:text-[20px] tracking-[0.14em] sm:tracking-[0.16em] font-medium text-[#F7F4EE] whitespace-nowrap"
                    style={{
                      textShadow:
                        '0 1px 2px rgba(0, 0, 0, 0.65), 0 -0.5px 0 rgba(255, 255, 255, 0.2)',
                    }}
                  >
                    {getMaskedFormattedNumber()}
                  </div>

                  {/* Front 4-digit CID for American Express */}
                  {isAmex && (
                    <div className="shrink-0 text-right">
                      <div className="text-[7.5px] font-mono uppercase tracking-[0.16em] text-white/55">
                        CID
                      </div>
                      <div className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#F7F4EE] bg-black/35 px-1.5 py-0.5 rounded-[3px] border border-white/15">
                        {cvv ? cvv.slice(0, 4) : '••••'}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 mt-1.5 text-[9.5px] font-mono tracking-[0.12em] uppercase">
                  {cardInfo ? (
                    <>
                      <span className="text-white/75">{cardInfo.niceType}</span>
                      <span className="text-white/30" aria-hidden="true">
                        /
                      </span>
                      <span className="text-white/55">
                        {rawDigits.length}/{expectedLength} digits
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-white/45">ISO/IEC 7812 Specimen</span>
                      <span className="text-white/25" aria-hidden="true">
                        /
                      </span>
                      <span className="text-white/40">
                        {rawDigits.length}/{expectedLength}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Bottom Row: Cardholder & Valid Thru */}
              <div className="relative z-10 flex items-end justify-between gap-4 pt-1">
                <div className="flex-1 min-w-0">
                  <div className="text-[8px] font-mono uppercase tracking-[0.18em] text-white/50 mb-0.5">
                    Cardholder
                  </div>
                  <div
                    className={`font-mono text-[12px] sm:text-[13px] font-medium tracking-[0.12em] uppercase truncate ${
                      holderName ? 'text-[#F7F4EE]' : 'text-white/45'
                    }`}
                  >
                    {holderName ? holderName : 'CARDHOLDER NAME'}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[8px] font-mono uppercase tracking-[0.18em] text-white/50 mb-0.5">
                    Valid Thru
                  </div>
                  <div
                    className={`font-mono text-[12px] sm:text-[13px] font-medium tracking-[0.14em] ${
                      expiration ? 'text-[#F7F4EE]' : 'text-white/45'
                    }`}
                  >
                    {expiration ? expiration : 'MM / YY'}
                  </div>
                </div>
              </div>
            </div>

            {/* ================= CARD BACK ================= */}
            <div
              className={`absolute inset-0 w-full h-full rounded-[14px] py-3.5 sm:py-4 flex flex-col justify-between backface-hidden rotate-y-180 overflow-hidden bg-gradient-to-br ${brandDesign.bgGradient}`}
              style={{ boxShadow: cardSurfaceShadow }}
            >
              {/* Banknote guilloché engraving + brushed metal texture */}
              <div className="absolute inset-0 card-guilloche opacity-45 pointer-events-none" />
              <div className="absolute inset-0 card-brushed pointer-events-none" />

              {/* Static top-left studio reflection */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 18% 12%, rgba(255, 255, 255, 0.09), transparent 55%)',
                }}
              />

              {/* Subtle interactive specular sheen on back */}
              <div
                className="absolute inset-0 pointer-events-none transition-opacity duration-300"
                style={{
                  opacity: tilt.active && isFlipped ? 1 : 0,
                  background: `radial-gradient(circle at ${100 - tilt.glareX}% ${tilt.glareY}%, rgba(255, 255, 255, 0.09), transparent 48%)`,
                }}
              />

              {/* Bottom hairline network accent */}
              <div
                className="absolute inset-x-0 bottom-0 h-[2px] pointer-events-none opacity-75"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, ${brandDesign.accentColor} 22%, ${brandDesign.accentColor} 78%, transparent 100%)`,
                }}
              />

              {/* Top Micro-line + Matte Charcoal Magnetic Stripe */}
              <div className="relative z-10">
                <div className="px-5 sm:px-6 mb-1 flex items-center justify-between text-[7px] font-mono uppercase tracking-[0.16em] text-white/35">
                  <span>Electronic Verification Specimen</span>
                  <span>ID-1</span>
                </div>
                <div
                  className="w-full h-9 sm:h-10 bg-[#0D0D0C] border-y border-white/[0.06] relative"
                  style={{
                    backgroundImage:
                      'linear-gradient(180deg, rgba(255,255,255,0.06) 0%, transparent 18%, transparent 82%, rgba(0,0,0,0.45) 100%)',
                  }}
                />
              </div>

              {/* Signature Band + Recessed Security Code Window */}
              <div className="relative z-10 px-5 sm:px-6 my-auto">
                <div className="text-[7.5px] font-mono uppercase tracking-[0.16em] text-white/50 text-right mb-1">
                  Authorized Signature · {cardInfo?.code?.name || 'CVV'}
                </div>

                <div className="flex items-stretch h-9 rounded-[4px] overflow-hidden border border-black/35 shadow-[inset_0_1px_2px_rgba(0,0,0,0.22)]">
                  {/* Ivory Signature Strip */}
                  <div className="flex-1 bg-[#EFECE3] signature-pattern flex items-center px-3 min-w-0">
                    <span className="font-editorial italic text-[14px] text-[#35322C] truncate">
                      {holderName ? holderName : 'Authorized Signature'}
                    </span>
                  </div>

                  {/* Recessed Security Code Window */}
                  <div className="w-[62px] bg-[#FAF8F2] border-l border-[#D4CDBD] flex items-center justify-center font-mono font-semibold text-[13px] tracking-[0.16em] text-[#171614] shadow-[inset_0_1px_3px_rgba(23,22,20,0.12)]">
                    {cvv ? cvv : '•••'}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[7.5px] font-mono tracking-[0.06em] text-white/45 mt-1.5">
                  <span>
                    {cardInfo?.code?.name || 'CVV'} ({cardInfo?.code?.size ?? '3–4'} digits)
                  </span>
                  <span>NOT VALID UNLESS SIGNED</span>
                </div>
              </div>

              {/* Metallic Foil Security Seal + Security Micro-print + Network Mark */}
              <div className="relative z-10 px-5 sm:px-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Geometric Metallic Foil Security Seal */}
                  <svg
                    viewBox="0 0 34 22"
                    className="w-[30px] h-[20px] shrink-0 opacity-85"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id={foilSealId} x1="0" y1="0" x2="34" y2="22" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#E4DFD4" />
                        <stop offset="45%" stopColor="#A8A194" />
                        <stop offset="75%" stopColor="#F0ECE2" />
                        <stop offset="100%" stopColor="#857E72" />
                      </linearGradient>
                    </defs>
                    <rect
                      x="0.5"
                      y="0.5"
                      width="33"
                      height="21"
                      rx="3"
                      fill={`url(#${foilSealId})`}
                      fillOpacity="0.22"
                      stroke={`url(#${foilSealId})`}
                      strokeWidth="0.9"
                    />
                    <ellipse cx="17" cy="11" rx="11.5" ry="6.5" stroke={`url(#${foilSealId})`} strokeWidth="0.7" />
                    <ellipse cx="17" cy="11" rx="7.5" ry="4" stroke={`url(#${foilSealId})`} strokeWidth="0.7" />
                    <ellipse cx="17" cy="11" rx="3.2" ry="6.5" stroke={`url(#${foilSealId})`} strokeWidth="0.65" />
                    <line x1="5.5" y1="11" x2="28.5" y2="11" stroke={`url(#${foilSealId})`} strokeWidth="0.6" />
                  </svg>

                  <span className="text-[7px] font-mono tracking-[0.11em] uppercase text-white/45 leading-snug truncate">
                    ISO/IEC 7812 Specimen • Client-Side Verification
                  </span>
                </div>

                <CardBrandLogo type={cardInfo?.type} size="sm" className={fallbackLogoClass} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet ISO specimen note below the card */}
      <div className="mt-3 flex items-center justify-center">
        <span className="text-[10.5px] font-mono tracking-wide text-[var(--ink-muted)]">
          ISO/IEC 7810 ID-1 · {isFlipped ? 'Reverse security face' : 'Click specimen to inspect reverse'}
        </span>
      </div>
    </div>
  )
}
