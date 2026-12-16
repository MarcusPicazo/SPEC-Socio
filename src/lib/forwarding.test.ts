import { describe, expect, it } from 'vitest'
import { buildCarrierGuide, formatUsNumber, telHref, usTenDigits } from './forwarding'

describe('forwarding guide', () => {
  it('only accepts US/Canada E.164 numbers', () => {
    expect(usTenDigits('+17135550199')).toBe('7135550199')
    expect(usTenDigits('+527351060241')).toBeNull()
    expect(usTenDigits('7135550199')).toBeNull()
  })

  it('formats the number for display', () => {
    expect(formatUsNumber('7135550199')).toBe('(713) 555-0199')
  })

  it('gives AT&T and T-Mobile the three GSM codes and ##004# to turn off', () => {
    for (const carrier of ['att', 'tmobile'] as const) {
      const guide = buildCarrierGuide(carrier, '+17135550199')
      expect(guide?.steps.map((s) => s.code)).toEqual([
        '**61*17135550199#',
        '**67*17135550199#',
        '**62*17135550199#',
      ])
      expect(guide?.turnOff.code).toBe('##004#')
    }
  })

  it('gives Verizon *71 and *73', () => {
    const guide = buildCarrierGuide('verizon', '+17135550199')
    expect(guide?.steps.map((s) => s.code)).toEqual(['*717135550199'])
    expect(guide?.turnOff.code).toBe('*73')
  })

  it('returns null for a non-US Socio number', () => {
    expect(buildCarrierGuide('att', '+527351060241')).toBeNull()
  })

  it('escapes # in tel: links', () => {
    expect(telHref('##004#')).toBe('tel:%23%23004%23')
  })
})
