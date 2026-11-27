export interface CardCode {
  name: string
  size: number
}

export interface CardBrandInfo {
  niceType: string
  type: string
  patterns: (number | number[])[]
  gaps: number[]
  lengths: number[]
  code: CardCode
  matchStrength?: number
}

export interface CardNumberValidation {
  card: CardBrandInfo | null
  isPotentiallyValid: boolean
  isValid: boolean
}

export interface ExpirationDateValidation {
  isValid: boolean
  isPotentiallyValid: boolean
  month: string | null
  year: string | null
}

export interface ExpirationMonthValidation {
  isValid: boolean
  isPotentiallyValid: boolean
  isValidForThisYear: boolean
}

export interface ExpirationYearValidation {
  isValid: boolean
  isPotentiallyValid: boolean
  isCurrentYear: boolean
}

export interface GenericValidation {
  isValid: boolean
  isPotentiallyValid: boolean
}

export interface CardFormData {
  number: string
  holderName: string
  expiration: string
  cvv: string
  postalCode: string
}

export interface PresetCardItem {
  id: string
  name: string
  type: string
  number: string
  cvv: string
  expMonth: string
  expYear: string
  postalCode: string
  holderName: string
  description: string
  codeName: string
  codeSize: number
  isValid: boolean
}

export interface BatchItemResult {
  id: string
  rawInput: string
  cleanedNumber: string
  formattedNumber: string
  brand: string
  brandType: string
  isValid: boolean
  isPotentiallyValid: boolean
  length: number
  expectedLengths: number[]
  codeName: string
  codeSize: number
}

export interface GenerateCardOptions {
  /** Target Braintree card type slug (e.g. 'visa', 'american-express'), or 'custom' for arbitrary BIN prefix. */
  networkType: string
  /** Desired total PAN length including the Luhn check digit. */
  length: number
  /** Optional custom numeric BIN/IIN prefix (e.g. '424242'). */
  customPrefix?: string
}

export interface GeneratedCardItem {
  id: string
  rawNumber: string
  formattedNumber: string
  bin: string
  checkDigit: number
  networkType: string | null
  networkName: string
  length: number
  expMonth: string
  expYear: string
  cvv: string
  codeName: string
  codeSize: number
  isValid: boolean
  isPotentiallyValid: boolean
}

export interface CheckDigitAnalysis {
  payloadDigits: string
  checkDigit: number
  completedNumber: string
  formattedNumber: string
  payloadSum: number
  completedSum: number
  validation: CardNumberValidation
}

