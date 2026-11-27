import { describe, it, expect } from 'vitest'
import {
  validateCardNumber,
  validateExpirationDate,
  validateExpirationMonth,
  validateExpirationYear,
  validateCvv,
  validateCardholderName,
  validatePostalCode,
  formatCardNumber,
  formatExpirationDate,
  getCardBrandDesign,
  computeLuhnReport,
  computeLuhnCheckDigit,
  buildCheckDigitAnalysis,
  getSupportedNetworkSpecs,
  generateTestCard,
  generateTestCardBatch,
  processBatchValidation,
  PRESET_CARDS,
} from './cardValidator'

describe('Braintree validation wrappers', () => {
  it('validates known good card numbers across networks', () => {
    const visa = validateCardNumber('4000 0000 0000 0002')
    expect(visa.isValid).toBe(true)
    expect(visa.card?.type).toBe('visa')
    expect(visa.card?.code.size).toBe(3)

    const amex = validateCardNumber('3400 000000 00009')
    expect(amex.isValid).toBe(true)
    expect(amex.card?.type).toBe('american-express')
    expect(amex.card?.code.name).toBe('CID')
    expect(amex.card?.code.size).toBe(4)
  })

  it('rejects invalid Luhn checksums and unrecognized prefixes', () => {
    const badLuhn = validateCardNumber('4000000000000009')
    expect(badLuhn.isValid).toBe(false)
    expect(badLuhn.card?.type).toBe('visa')

    const unknown = validateCardNumber('1234567890123456')
    expect(unknown.isValid).toBe(false)
    expect(unknown.isPotentiallyValid).toBe(false)
    expect(unknown.card).toBeNull()
  })

  it('validates expiration dates, months, and years', () => {
    const futureYear = String((new Date().getFullYear() + 3) % 100).padStart(2, '0')
    const validExp = validateExpirationDate(`12 / ${futureYear}`)
    expect(validExp.isValid).toBe(true)
    expect(validExp.month).toBe('12')
    expect(validExp.year).toBe(futureYear)

    const pastYear = String((new Date().getFullYear() - 3) % 100).padStart(2, '0')
    const expired = validateExpirationDate(`01 / ${pastYear}`)
    expect(expired.isValid).toBe(false)

    expect(validateExpirationMonth('12').isValid).toBe(true)
    expect(validateExpirationMonth('13').isValid).toBe(false)
    expect(validateExpirationYear(futureYear).isValid).toBe(true)
  })

  it('validates CVV with dynamic expected lengths', () => {
    expect(validateCvv('123', 3).isValid).toBe(true)
    expect(validateCvv('1234', 3).isValid).toBe(false)
    expect(validateCvv('1234', 4).isValid).toBe(true)
    expect(validateCvv('123', 4).isValid).toBe(false)
    expect(validateCvv('123', [3, 4]).isValid).toBe(true)
    expect(validateCvv('1234', [3, 4]).isValid).toBe(true)
  })

  it('validates cardholder names and international postal codes', () => {
    expect(validateCardholderName('ALEXANDER SMITH').isValid).toBe(true)
    expect(validateCardholderName('').isValid).toBe(false)
    expect(validatePostalCode('94103').isValid).toBe(true)
    expect(validatePostalCode('EC1A 1BB').isValid).toBe(true)
    expect(validatePostalCode('12').isValid).toBe(false)
  })
})

describe('Formatting utilities', () => {
  it('formats PANs according to network gap specifications', () => {
    expect(formatCardNumber('4000000000000002', [4, 8, 12])).toBe(
      '4000 0000 0000 0002'
    )
    expect(formatCardNumber('340000000000009', [4, 10])).toBe('3400 000000 00009')
    expect(formatCardNumber('30000000000004', [4, 10])).toBe('3000 000000 0004')
    expect(formatCardNumber('4000-0000-0000-0002', [4, 8, 12])).toBe(
      '4000 0000 0000 0002'
    )
    expect(formatCardNumber('')).toBe('')
  })

  it('formats expiration dates into MM / YY or MM / YYYY', () => {
    expect(formatExpirationDate('1229')).toBe('12 / 29')
    expect(formatExpirationDate('082029')).toBe('08 / 2029')
    expect(formatExpirationDate('08')).toBe('08')
    expect(formatExpirationDate('12/29')).toBe('12 / 29')
  })
})

describe('Luhn algorithm trace & check-digit calculator', () => {
  it('computes step-by-step Luhn reports including >9 digit reductions', () => {
    expect(computeLuhnReport('4')).toBeNull()

    const report = computeLuhnReport('4000000000000002')
    expect(report).not.toBeNull()
    expect(report!.isValidChecksum).toBe(true)
    expect(report!.sum).toBe(10)
    expect(report!.steps).toHaveLength(16)
    expect(report!.steps[0]).toEqual({
      digit: 4,
      isDoubled: true,
      doubledValue: 8,
      finalSumContribution: 8,
    })

    // 79927398713 is the classic Wikipedia Luhn test number (contains doubled >9 digits)
    const wiki = computeLuhnReport('79927398713')
    expect(wiki!.isValidChecksum).toBe(true)
    expect(wiki!.sum % 10).toBe(0)
    // Position 2 from right is 1 (doubled=2), position 4 from right is 8 (doubled=16 -> 7)
    const stepForEight = wiki!.steps[7]
    expect(stepForEight.digit).toBe(8)
    expect(stepForEight.isDoubled).toBe(true)
    expect(stepForEight.doubledValue).toBe(16)
    expect(stepForEight.finalSumContribution).toBe(7)

    const failing = computeLuhnReport('4000000000000009')
    expect(failing!.isValidChecksum).toBe(false)
  })

  it('computes exact check digits for all 15 valid preset cards', () => {
    expect(computeLuhnCheckDigit('')).toBeNull()
    expect(computeLuhnCheckDigit('424242424242424')).toBe(2)
    expect(computeLuhnCheckDigit('37828224631000')).toBe(5)

    const validPresets = PRESET_CARDS.filter((p) => p.isValid)
    expect(validPresets).toHaveLength(15)

    for (const preset of validPresets) {
      const partial = preset.number.slice(0, -1)
      const expectedCheckDigit = Number(preset.number.slice(-1))
      expect(computeLuhnCheckDigit(partial)).toBe(expectedCheckDigit)

      const analysis = buildCheckDigitAnalysis(partial)
      expect(analysis).not.toBeNull()
      expect(analysis!.completedNumber).toBe(preset.number)
      expect(analysis!.completedSum % 10).toBe(0)
      expect(analysis!.validation.isValid).toBe(true)
    }
  })
})

describe('Preset registry & brand designs', () => {
  it('ensures all 15 valid presets validate cleanly and invalid presets fail as expected', () => {
    for (const preset of PRESET_CARDS) {
      const numVal = validateCardNumber(preset.number)
      const expVal = validateExpirationDate(`${preset.expMonth}${preset.expYear}`)
      const cvvVal = validateCvv(preset.cvv, preset.codeSize)

      if (preset.isValid) {
        expect(numVal.isValid, preset.id).toBe(true)
        expect(numVal.card?.type, preset.id).toBe(preset.type)
        expect(expVal.isValid, preset.id).toBe(true)
        expect(cvvVal.isValid, preset.id).toBe(true)
      } else {
        expect(numVal.isValid && expVal.isValid, preset.id).toBe(false)
      }

      const design = getCardBrandDesign(preset.type)
      expect(design.bgGradient).toBeTruthy()
      expect(design.accentColor).toMatch(/^#/)
    }
  })

  it('exposes all 15 supported Braintree network specs', () => {
    const specs = getSupportedNetworkSpecs()
    expect(specs).toHaveLength(15)
  })
})

describe('Synthetic test PAN generator', () => {
  it('generates valid, unique PANs for all 15 networks across every permitted length', () => {
    const specs = getSupportedNetworkSpecs()

    for (const spec of specs) {
      for (const length of spec.lengths) {
        const batch = generateTestCardBatch({
          networkType: spec.type,
          length,
          count: 5,
        })

        expect(batch, `${spec.type} len ${length}`).toHaveLength(5)
        const uniqueNumbers = new Set(batch.map((c) => c.rawNumber))
        expect(uniqueNumbers.size, `${spec.type} len ${length} uniqueness`).toBe(5)

        for (const item of batch) {
          expect(item.length).toBe(length)
          expect(item.networkType).toBe(spec.type)
          expect(item.isValid).toBe(true)
          expect(computeLuhnReport(item.rawNumber)?.isValidChecksum).toBe(true)
          expect(item.cvv).toHaveLength(spec.code.size)
          expect(Number(item.rawNumber.slice(-1))).toBe(item.checkDigit)
        }
      }
    }
  })

  it('supports custom BIN prefixes, unregistered prefixes, and overflow prefix clamping', () => {
    const customVisa = generateTestCardBatch({
      networkType: 'custom',
      length: 16,
      customPrefix: '424242',
      count: 5,
    })
    expect(customVisa).toHaveLength(5)
    for (const item of customVisa) {
      expect(item.rawNumber.startsWith('424242')).toBe(true)
      expect(item.length).toBe(16)
      expect(item.networkType).toBe('visa')
      expect(item.isValid).toBe(true)
    }

    const unregistered = generateTestCard({
      networkType: 'custom',
      length: 16,
      customPrefix: '999999',
    })
    expect(unregistered.rawNumber.startsWith('999999')).toBe(true)
    expect(unregistered.length).toBe(16)
    expect(computeLuhnReport(unregistered.rawNumber)?.isValidChecksum).toBe(true)

    const overflow = generateTestCard({
      networkType: 'custom',
      length: 16,
      customPrefix: '41234567890123456789012345',
    })
    expect(overflow.length).toBe(19)
    expect(computeLuhnReport(overflow.rawNumber)?.isValidChecksum).toBe(true)
  })
})

describe('Batch validation processor', () => {
  it('parses newline and delimiter-separated card lists accurately', () => {
    const input = [
      '4000000000000002,Visa Valid',
      '  3400 000000 00009 | Amex  ',
      '',
      '1234567890123456\tInvalid',
    ].join('\n')

    const results = processBatchValidation(input)
    expect(results).toHaveLength(3)
    expect(results[0].isValid).toBe(true)
    expect(results[0].brandType).toBe('visa')
    expect(results[1].isValid).toBe(true)
    expect(results[1].brandType).toBe('american-express')
    expect(results[1].codeName).toBe('CID')
    expect(results[1].codeSize).toBe(4)
    expect(results[2].isValid).toBe(false)
    expect(results[2].brandType).toBe('unknown')
  })
})
