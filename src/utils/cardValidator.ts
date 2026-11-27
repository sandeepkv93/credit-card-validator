import cardValidator from 'card-validator'
import type {
  CardBrandInfo,
  CardNumberValidation,
  ExpirationDateValidation,
  ExpirationMonthValidation,
  ExpirationYearValidation,
  GenericValidation,
  PresetCardItem,
  BatchItemResult,
  GenerateCardOptions,
  GeneratedCardItem,
  CheckDigitAnalysis,
} from '../types/card'

/**
 * Validates a credit card number using Braintree card-validator.
 */
export function validateCardNumber(
  value: string,
  options: { luhnValidateUnionPay?: boolean; maxLength?: number } = { luhnValidateUnionPay: true }
): CardNumberValidation {
  const result = cardValidator.number(value, options)
  return {
    card: (result.card as CardBrandInfo) || null,
    isPotentiallyValid: result.isPotentiallyValid,
    isValid: result.isValid,
  }
}

/**
 * Validates card expiration date using Braintree card-validator.
 */
export function validateExpirationDate(
  value: string,
  maxElapsedYear = 19
): ExpirationDateValidation {
  const result = cardValidator.expirationDate(value, maxElapsedYear)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
    month: result.month,
    year: result.year,
  }
}

/**
 * Validates expiration month specifically.
 */
export function validateExpirationMonth(value: string): ExpirationMonthValidation {
  const result = cardValidator.expirationMonth(value)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
    isValidForThisYear: result.isValidForThisYear,
  }
}

/**
 * Validates expiration year specifically.
 */
export function validateExpirationYear(
  value: string,
  maxElapsedYear = 19
): ExpirationYearValidation {
  const result = cardValidator.expirationYear(value, maxElapsedYear)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
    isCurrentYear: result.isCurrentYear,
  }
}

/**
 * Validates CVV/CVC/CID code with dynamic size.
 */
export function validateCvv(
  value: string,
  maxLength: number | number[] = 3
): GenericValidation {
  const result = cardValidator.cvv(value, maxLength)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
  }
}

/**
 * Validates cardholder name.
 */
export function validateCardholderName(value: string): GenericValidation {
  const result = cardValidator.cardholderName(value)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
  }
}

/**
 * Validates postal code / billing ZIP.
 */
export function validatePostalCode(
  value: string,
  options: { minLength?: number } = { minLength: 3 }
): GenericValidation {
  const result = cardValidator.postalCode(value, options)
  return {
    isValid: result.isValid,
    isPotentiallyValid: result.isPotentiallyValid,
  }
}

/**
 * Access to credit-card-type registry
 */
export const creditCardType = cardValidator.creditCardType

/**
 * Formats a raw card number string using card gaps (e.g. [4, 8, 12] -> "4444 4444 4444 4444")
 */
export function formatCardNumber(value: string, gaps: number[] = [4, 8, 12]): string {
  const cleaned = value.replace(/\D/g, '')
  if (!cleaned) return ''

  const parts: string[] = []
  let previousIndex = 0

  for (const gap of gaps) {
    if (cleaned.length > gap) {
      parts.push(cleaned.slice(previousIndex, gap))
      previousIndex = gap
    } else {
      break
    }
  }

  parts.push(cleaned.slice(previousIndex))
  return parts.filter(Boolean).join(' ')
}

/**
 * Formats expiration date string to MM / YY or MM / YYYY
 */
export function formatExpirationDate(value: string): string {
  const cleaned = value.replace(/\D/g, '').slice(0, 6)
  if (cleaned.length >= 3) {
    return `${cleaned.slice(0, 2)} / ${cleaned.slice(2)}`
  }
  return cleaned
}

/**
 * Card brand visual styling specifications
 */
export interface CardBrandDesign {
  name: string
  bgGradient: string
  textColor: string
  accentColor: string
  badgeBg: string
  glowColor: string
}

export function getCardBrandDesign(type?: string | null): CardBrandDesign {
  switch (type) {
    case 'visa':
      return {
        name: 'Visa',
        bgGradient: 'from-[#162742] via-[#101C31] to-[#0A101B]',
        textColor: 'text-white',
        accentColor: '#3B6CB7',
        badgeBg: 'bg-white/10 text-[#DCE6F5] border-white/15',
        glowColor: 'rgba(16, 28, 49, 0.45)',
      }
    case 'mastercard':
      return {
        name: 'Mastercard',
        bgGradient: 'from-[#2A1D19] via-[#1E1512] to-[#120D0B]',
        textColor: 'text-white',
        accentColor: '#C86432',
        badgeBg: 'bg-white/10 text-[#F5E4D8] border-white/15',
        glowColor: 'rgba(42, 29, 25, 0.45)',
      }
    case 'american-express':
      return {
        name: 'American Express',
        bgGradient: 'from-[#15393A] via-[#0F2A2C] to-[#081718]',
        textColor: 'text-white',
        accentColor: '#4BA3A1',
        badgeBg: 'bg-white/10 text-[#D4ECEB] border-white/15',
        glowColor: 'rgba(15, 42, 44, 0.45)',
      }
    case 'discover':
      return {
        name: 'Discover',
        bgGradient: 'from-[#3B2618] via-[#271911] to-[#140D09]',
        textColor: 'text-white',
        accentColor: '#D67B35',
        badgeBg: 'bg-white/10 text-[#F4E1D1] border-white/15',
        glowColor: 'rgba(39, 25, 17, 0.45)',
      }
    case 'diners-club':
      return {
        name: 'Diners Club',
        bgGradient: 'from-[#25313E] via-[#1B242E] to-[#10151B]',
        textColor: 'text-white',
        accentColor: '#7A99B8',
        badgeBg: 'bg-white/10 text-[#DDE6F0] border-white/15',
        glowColor: 'rgba(27, 36, 46, 0.45)',
      }
    case 'jcb':
      return {
        name: 'JCB',
        bgGradient: 'from-[#17352B] via-[#122624] to-[#0B1618]',
        textColor: 'text-white',
        accentColor: '#419E7B',
        badgeBg: 'bg-white/10 text-[#D7EDE5] border-white/15',
        glowColor: 'rgba(18, 38, 36, 0.45)',
      }
    case 'unionpay':
      return {
        name: 'UnionPay',
        bgGradient: 'from-[#3A1C1E] via-[#231922] to-[#111319]',
        textColor: 'text-white',
        accentColor: '#C95458',
        badgeBg: 'bg-white/10 text-[#F2DADB] border-white/15',
        glowColor: 'rgba(35, 25, 34, 0.45)',
      }
    case 'maestro':
      return {
        name: 'Maestro',
        bgGradient: 'from-[#1D283B] via-[#241C24] to-[#131116]',
        textColor: 'text-white',
        accentColor: '#6C8CC4',
        badgeBg: 'bg-white/10 text-[#DFE7F5] border-white/15',
        glowColor: 'rgba(29, 40, 59, 0.45)',
      }
    case 'elo':
      return {
        name: 'Elo',
        bgGradient: 'from-[#352C18] via-[#231B13] to-[#130F0C]',
        textColor: 'text-white',
        accentColor: '#C9A23F',
        badgeBg: 'bg-white/10 text-[#F4EBD2] border-white/15',
        glowColor: 'rgba(35, 27, 19, 0.45)',
      }
    case 'mir':
      return {
        name: 'Mir',
        bgGradient: 'from-[#143728] via-[#0F271D] to-[#081510]',
        textColor: 'text-white',
        accentColor: '#3BA372',
        badgeBg: 'bg-white/10 text-[#D6EEE2] border-white/15',
        glowColor: 'rgba(15, 39, 29, 0.45)',
      }
    case 'hipercard':
    case 'hiper':
      return {
        name: type === 'hiper' ? 'Hiper' : 'Hipercard',
        bgGradient: 'from-[#3D1A1F] via-[#291316] to-[#160B0C]',
        textColor: 'text-white',
        accentColor: '#C74E5B',
        badgeBg: 'bg-white/10 text-[#F3D8DB] border-white/15',
        glowColor: 'rgba(41, 19, 22, 0.45)',
      }
    case 'troy':
      return {
        name: 'Troy',
        bgGradient: 'from-[#122940] via-[#0D1E2E] to-[#08121B]',
        textColor: 'text-white',
        accentColor: '#4D94C7',
        badgeBg: 'bg-white/10 text-[#D8E9F5] border-white/15',
        glowColor: 'rgba(13, 30, 46, 0.45)',
      }
    case 'naranja':
      return {
        name: 'Naranja',
        bgGradient: 'from-[#422312] via-[#2B170D] to-[#170D08]',
        textColor: 'text-white',
        accentColor: '#DC7236',
        badgeBg: 'bg-white/10 text-[#F6E2D5] border-white/15',
        glowColor: 'rgba(43, 23, 13, 0.45)',
      }
    case 'verve':
      return {
        name: 'Verve',
        bgGradient: 'from-[#10343B] via-[#0B252A] to-[#071619]',
        textColor: 'text-white',
        accentColor: '#489E9E',
        badgeBg: 'bg-white/10 text-[#D4ECEC] border-white/15',
        glowColor: 'rgba(11, 37, 42, 0.45)',
      }
    default:
      return {
        name: 'Credit Card',
        bgGradient: 'from-[#272522] via-[#1C1A18] to-[#11100F]',
        textColor: 'text-white',
        accentColor: '#9E978B',
        badgeBg: 'bg-white/10 text-[#E5E0D7] border-white/15',
        glowColor: 'rgba(23, 22, 20, 0.42)',
      }
  }
}

/**
 * Step-by-step Luhn algorithm inspection
 */
export interface LuhnStep {
  digit: number
  isDoubled: boolean
  doubledValue: number
  finalSumContribution: number
}

export interface LuhnReport {
  steps: LuhnStep[]
  sum: number
  isValidChecksum: boolean
}

export function computeLuhnReport(cardNumber: string): LuhnReport | null {
  const digits = cardNumber.replace(/\D/g, '')
  if (digits.length < 2) return null

  const steps: LuhnStep[] = []
  let sum = 0
  let isDoubled = false

  for (let i = digits.length - 1; i >= 0; i--) {
    const digit = parseInt(digits[i], 10)
    let contribution = digit

    if (isDoubled) {
      const doubled = digit * 2
      contribution = doubled > 9 ? doubled - 9 : doubled
      steps.unshift({
        digit,
        isDoubled: true,
        doubledValue: doubled,
        finalSumContribution: contribution,
      })
    } else {
      steps.unshift({
        digit,
        isDoubled: false,
        doubledValue: digit,
        finalSumContribution: contribution,
      })
    }

    sum += contribution
    isDoubled = !isDoubled
  }

  return {
    steps,
    sum,
    isValidChecksum: sum % 10 === 0,
  }
}

/**
 * Compute a 2-digit expiration year relative to the current year so test presets never expire.
 */
function getRelativeExpiryYear(offsetYears: number): string {
  const year = new Date().getFullYear() + offsetYears
  return String(((year % 100) + 100) % 100).padStart(2, '0')
}

/**
 * Presets of real test card numbers verified by Braintree card-validator
 */
export const PRESET_CARDS: PresetCardItem[] = [
  {
    id: 'visa-valid',
    name: 'Visa (Valid)',
    type: 'visa',
    number: '4000000000000002',
    cvv: '123',
    expMonth: '12',
    expYear: getRelativeExpiryYear(3),
    postalCode: '94103',
    holderName: 'ALEXANDER SMITH',
    description: 'Standard 16-digit Visa card with 3-digit CVV',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'mastercard-valid',
    name: 'Mastercard (Valid)',
    type: 'mastercard',
    number: '5100000000000008',
    cvv: '876',
    expMonth: '08',
    expYear: getRelativeExpiryYear(4),
    postalCode: '10001',
    holderName: 'EMILY R. JOHNSON',
    description: 'Mastercard 16-digit with 3-digit CVC code',
    codeName: 'CVC',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'amex-valid',
    name: 'American Express (Valid)',
    type: 'american-express',
    number: '340000000000009',
    cvv: '9876',
    expMonth: '11',
    expYear: getRelativeExpiryYear(2),
    postalCode: '90210',
    holderName: 'JORDAN T. BLAKE',
    description: '15-digit Amex with 4-digit front CID and 4-6-5 gap layout',
    codeName: 'CID',
    codeSize: 4,
    isValid: true,
  },
  {
    id: 'discover-valid',
    name: 'Discover (Valid)',
    type: 'discover',
    number: '6011000000000004',
    cvv: '542',
    expMonth: '04',
    expYear: getRelativeExpiryYear(3),
    postalCode: '60601',
    holderName: 'MORGAN REESE',
    description: 'Discover card with 3-digit CID code',
    codeName: 'CID',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'diners-club-valid',
    name: 'Diners Club (Valid)',
    type: 'diners-club',
    number: '30000000000004',
    cvv: '321',
    expMonth: '09',
    expYear: getRelativeExpiryYear(2),
    postalCode: '75001',
    holderName: 'SEBASTIAN VANE',
    description: '14-digit Diners Club with 4-6-4 spacing',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'jcb-valid',
    name: 'JCB (Valid)',
    type: 'jcb',
    number: '2131000000000008',
    cvv: '654',
    expMonth: '06',
    expYear: getRelativeExpiryYear(3),
    postalCode: '100-0001',
    holderName: 'KENJI SATO',
    description: 'Japan Credit Bureau international card',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'unionpay-valid',
    name: 'UnionPay (Valid)',
    type: 'unionpay',
    number: '62000000000005',
    cvv: '789',
    expMonth: '10',
    expYear: getRelativeExpiryYear(4),
    postalCode: '200000',
    holderName: 'WEI ZHANG',
    description: 'China UnionPay with 3-digit CVN security code',
    codeName: 'CVN',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'maestro-valid',
    name: 'Maestro (Valid)',
    type: 'maestro',
    number: '493698000004',
    cvv: '444',
    expMonth: '03',
    expYear: getRelativeExpiryYear(2),
    postalCode: 'EC1A 1BB',
    holderName: 'LUCAS MOREAU',
    description: '12-digit Maestro debit card',
    codeName: 'CVC',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'elo-valid',
    name: 'Elo (Valid)',
    type: 'elo',
    number: '4011780000000006',
    cvv: '321',
    expMonth: '05',
    expYear: getRelativeExpiryYear(3),
    postalCode: '01310-100',
    holderName: 'GABRIEL SILVA',
    description: 'Brazilian national payment scheme with CVE',
    codeName: 'CVE',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'mir-valid',
    name: 'Mir (Valid)',
    type: 'mir',
    number: '2200000000000004',
    cvv: '129',
    expMonth: '07',
    expYear: getRelativeExpiryYear(3),
    postalCode: '101000',
    holderName: 'DMITRI IVANOV',
    description: 'Mir payment system card with CVP2',
    codeName: 'CVP2',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'hipercard-valid',
    name: 'Hipercard (Valid)',
    type: 'hipercard',
    number: '6062820000000003',
    cvv: '912',
    expMonth: '02',
    expYear: getRelativeExpiryYear(4),
    postalCode: '04538-133',
    holderName: 'JULIANA COSTA',
    description: 'Brazilian credit card brand',
    codeName: 'CVC',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'hiper-valid',
    name: 'Hiper (Valid)',
    type: 'hiper',
    number: '6370950000000005',
    cvv: '458',
    expMonth: '09',
    expYear: getRelativeExpiryYear(3),
    postalCode: '20040-020',
    holderName: 'RAFAEL OLIVEIRA',
    description: 'Brazilian Hiper card network with 3-digit CVC',
    codeName: 'CVC',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'troy-valid',
    name: 'Troy (Valid)',
    type: 'troy',
    number: '9792000000000003',
    cvv: '371',
    expMonth: '11',
    expYear: getRelativeExpiryYear(4),
    postalCode: '34000',
    holderName: 'EMRE YILMAZ',
    description: 'Turkish national card payment scheme',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'verve-valid',
    name: 'Verve (Valid)',
    type: 'verve',
    number: '5060990000000008',
    cvv: '619',
    expMonth: '05',
    expYear: getRelativeExpiryYear(3),
    postalCode: '100001',
    holderName: 'CHINEDU OKAFOR',
    description: 'Pan-African Verve payment card network',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'naranja-valid',
    name: 'Naranja (Valid)',
    type: 'naranja',
    number: '5895620000000002',
    cvv: '842',
    expMonth: '08',
    expYear: getRelativeExpiryYear(2),
    postalCode: 'C1001',
    holderName: 'SOFIA FERNANDEZ',
    description: 'Argentine Naranja credit card network',
    codeName: 'CVV',
    codeSize: 3,
    isValid: true,
  },
  {
    id: 'invalid-luhn',
    name: 'Invalid Luhn Checksum',
    type: 'visa',
    number: '4000000000000009', // Last digit wrong
    cvv: '123',
    expMonth: '12',
    expYear: getRelativeExpiryYear(3),
    postalCode: '90210',
    holderName: 'TEST FAILING LUHN',
    description: 'Card number with valid Visa prefix and length, but failed Luhn mod 10',
    codeName: 'CVV',
    codeSize: 3,
    isValid: false,
  },
  {
    id: 'invalid-expired',
    name: 'Expired Date Card',
    type: 'mastercard',
    number: '5100000000000008',
    cvv: '321',
    expMonth: '01',
    expYear: getRelativeExpiryYear(-3), // Always expired
    postalCode: '10001',
    holderName: 'EXPIRED CARDHOLDER',
    description: 'Valid Mastercard number but past expiration year',
    codeName: 'CVC',
    codeSize: 3,
    isValid: false,
  },
]

/**
 * Runs batch validation across multiple card lines
 */
export function processBatchValidation(input: string): BatchItemResult[] {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  return lines.map((line, index) => {
    // Check if line contains CSV or raw number
    const parts = line.split(/[,\t|]/)
    const rawNum = parts[0]?.trim() || line
    const cleaned = rawNum.replace(/\D/g, '')

    const valResult = validateCardNumber(cleaned)
    const cardInfo = valResult.card

    const formatted = formatCardNumber(cleaned, cardInfo?.gaps || [4, 8, 12])

    return {
      id: `batch-${index + 1}`,
      rawInput: line,
      cleanedNumber: cleaned,
      formattedNumber: formatted,
      brand: cardInfo?.niceType || 'Unknown Brand',
      brandType: cardInfo?.type || 'unknown',
      isValid: valResult.isValid,
      isPotentiallyValid: valResult.isPotentiallyValid,
      length: cleaned.length,
      expectedLengths: cardInfo?.lengths || [],
      codeName: cardInfo?.code?.name || 'CVV',
      codeSize: cardInfo?.code?.size || 3,
    }
  })
}

/**
 * Cryptographically unbiased random integer in [0, maxExclusive - 1].
 */
function randomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive
    const buf = new Uint32Array(1)
    let value = 0
    do {
      globalThis.crypto.getRandomValues(buf)
      value = buf[0]
    } while (value >= limit)
    return value % maxExclusive
  }
  return Math.floor(Math.random() * maxExclusive)
}

/**
 * Computes the Luhn modulo-10 check digit (0-9) for a partial PAN payload
 * (all digits EXCEPT the final check digit).
 */
export function computeLuhnCheckDigit(partialDigits: string): number | null {
  const digits = partialDigits.replace(/\D/g, '')
  if (!digits) return null

  let sum = 0
  // Because the check digit will sit at position 1 from the right (×1),
  // the rightmost payload digit sits at position 2 from the right (×2).
  let isDoubled = true

  for (let i = digits.length - 1; i >= 0; i--) {
    const digit = parseInt(digits[i], 10)
    if (isDoubled) {
      const doubled = digit * 2
      sum += doubled > 9 ? doubled - 9 : doubled
    } else {
      sum += digit
    }
    isDoubled = !isDoubled
  }

  return (10 - (sum % 10)) % 10
}

/**
 * Produces a full check-digit analysis for a partial PAN payload, including
 * payload sum, exact check digit, completed formatted PAN, and Braintree validation.
 */
export function buildCheckDigitAnalysis(partialInput: string): CheckDigitAnalysis | null {
  const payloadDigits = partialInput.replace(/\D/g, '').slice(0, 18)
  if (!payloadDigits) return null

  let payloadSum = 0
  let isDoubled = true
  for (let i = payloadDigits.length - 1; i >= 0; i--) {
    const digit = parseInt(payloadDigits[i], 10)
    if (isDoubled) {
      const doubled = digit * 2
      payloadSum += doubled > 9 ? doubled - 9 : doubled
    } else {
      payloadSum += digit
    }
    isDoubled = !isDoubled
  }

  const checkDigit = (10 - (payloadSum % 10)) % 10
  const completedNumber = `${payloadDigits}${checkDigit}`
  const validation = validateCardNumber(completedNumber)
  const gaps = validation.card?.gaps || [4, 8, 12]
  const formattedNumber = formatCardNumber(completedNumber, gaps)

  return {
    payloadDigits,
    checkDigit,
    completedNumber,
    formattedNumber,
    payloadSum,
    completedSum: payloadSum + checkDigit,
    validation,
  }
}

/**
 * Returns all 15 supported Braintree network specifications.
 */
export function getSupportedNetworkSpecs(): CardBrandInfo[] {
  const types = creditCardType.types as Record<string, string>
  return Object.keys(types).map((key) => {
    const info = creditCardType.getTypeInfo(types[key])
    return info as CardBrandInfo
  })
}

function pickRandomPrefixFromPatterns(patterns: (number | number[])[]): string {
  if (!patterns || patterns.length === 0) return '4'
  const chosen = patterns[randomInt(patterns.length)]
  if (Array.isArray(chosen) && chosen.length === 2) {
    const min = Math.min(chosen[0], chosen[1])
    const max = Math.max(chosen[0], chosen[1])
    return String(min + randomInt(max - min + 1))
  }
  return String(chosen)
}

function generateRandomDigits(count: number): string {
  let out = ''
  for (let i = 0; i < count; i++) {
    out += String(randomInt(10))
  }
  return out
}

function generateSyntheticExpiry(): { expMonth: string; expYear: string } {
  const month = String(1 + randomInt(12)).padStart(2, '0')
  const year = getRelativeExpiryYear(1 + randomInt(5))
  return { expMonth: month, expYear: year }
}

/**
 * Generates a single Luhn-valid synthetic test card for a chosen Braintree
 * network (or custom BIN/IIN prefix) and target PAN length.
 */
export function generateTestCard(
  options: GenerateCardOptions,
  idPrefix = 'gen'
): GeneratedCardItem {
  const isCustomMode = options.networkType === 'custom'
  const cleanedCustomPrefix = (options.customPrefix || '').replace(/\D/g, '').slice(0, 18)
  const networkInfo = !isCustomMode
    ? (creditCardType.getTypeInfo(options.networkType) as CardBrandInfo | undefined)
    : undefined

  const defaultLength = networkInfo?.lengths?.[0] ?? 16
  const requestedLength = Number.isFinite(options.length) ? options.length : defaultLength
  const clampedRequested = Math.min(19, Math.max(12, Math.round(requestedLength)))
  const targetLength = Math.min(19, Math.max(cleanedCustomPrefix.length + 1, clampedRequested))

  const mustMatchNetwork = !isCustomMode && !cleanedCustomPrefix && Boolean(networkInfo)
  let rawNumber = ''
  let validation: CardNumberValidation = validateCardNumber('')
  let checkDigit = 0

  // Retry loop prevents overlapping BIN prefixes (e.g. Visa '4' accidentally landing on Elo '401178')
  const maxAttempts = mustMatchNetwork ? 64 : 1
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let prefix = cleanedCustomPrefix
    if (!prefix) {
      prefix = networkInfo
        ? pickRandomPrefixFromPatterns(networkInfo.patterns)
        : '4'
    }

    const bodyLimit = Math.max(1, targetLength - 1)
    const truncatedPrefix = prefix.slice(0, bodyLimit)
    const fillerCount = Math.max(0, bodyLimit - truncatedPrefix.length)
    const payload = `${truncatedPrefix}${generateRandomDigits(fillerCount)}`
    const computed = computeLuhnCheckDigit(payload) ?? 0
    const candidate = `${payload}${computed}`
    const candidateVal = validateCardNumber(candidate)

    rawNumber = candidate
    validation = candidateVal
    checkDigit = computed

    if (!mustMatchNetwork) break
    if (candidateVal.isValid && candidateVal.card?.type === options.networkType) {
      break
    }
  }

  // Deterministic fallback to a known-safe preset prefix if random draws all collided
  if (
    mustMatchNetwork &&
    (!validation.isValid || validation.card?.type !== options.networkType)
  ) {
    const safePreset = PRESET_CARDS.find(
      (p) => p.type === options.networkType && p.isValid
    )
    if (safePreset) {
      const bodyLimit = Math.max(1, targetLength - 1)
      const safeBin = safePreset.number.slice(0, Math.min(6, bodyLimit))
      const payload = `${safeBin}${generateRandomDigits(Math.max(0, bodyLimit - safeBin.length))}`
      const computed = computeLuhnCheckDigit(payload) ?? 0
      rawNumber = `${payload}${computed}`
      validation = validateCardNumber(rawNumber)
      checkDigit = computed
    }
  }

  const detectedCard = validation.card
  const gaps = detectedCard?.gaps || networkInfo?.gaps || [4, 8, 12]
  const codeName = detectedCard?.code?.name || networkInfo?.code?.name || 'CVV'
  const codeSize = detectedCard?.code?.size || networkInfo?.code?.size || 3
  const { expMonth, expYear } = generateSyntheticExpiry()
  const cvv = generateRandomDigits(codeSize)

  return {
    id: `${idPrefix}-${rawNumber}-${randomInt(1_000_000)}`,
    rawNumber,
    formattedNumber: formatCardNumber(rawNumber, gaps),
    bin: rawNumber.slice(0, 6),
    checkDigit,
    networkType: detectedCard?.type ?? null,
    networkName: detectedCard?.niceType || 'Custom / Unregistered BIN',
    length: rawNumber.length,
    expMonth,
    expYear,
    cvv,
    codeName,
    codeSize,
    isValid: validation.isValid,
    isPotentiallyValid: validation.isPotentiallyValid,
  }
}

/**
 * Generates a batch of unique Luhn-valid synthetic test cards.
 */
export function generateTestCardBatch(
  options: GenerateCardOptions & { count: number }
): GeneratedCardItem[] {
  const safeCount = Math.max(1, Math.min(50, Math.round(options.count)))
  const results: GeneratedCardItem[] = []
  const seen = new Set<string>()
  const maxIterations = safeCount * 8

  for (let i = 0; i < maxIterations && results.length < safeCount; i++) {
    const item = generateTestCard(options, `gen-${results.length + 1}`)
    if (!seen.has(item.rawNumber)) {
      seen.add(item.rawNumber)
      results.push(item)
    }
  }

  return results
}

