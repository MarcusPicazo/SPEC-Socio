// Conditional call forwarding codes per US carrier (SPEC §5.2, step 2).
// The owner keeps answering his own phone; only the calls he misses, or that
// come in while he's busy or without signal, go to the Socio number.
//
// Checked on 2026-12-16 against:
// - Verizon: verizon.com/support/how-to-use-call-forwarding — *71 + 10 digits
//   (no answer / busy), *73 turns forwarding off.
// - T-Mobile: t-mobile.com/support/plans-features/self-service-short-codes —
//   **61*1+number# (no reply), **62*1+number# (not reachable),
//   **67*1+number# (busy), ##004# resets conditional forwarding.
// - AT&T wireless uses the same GSM codes as T-Mobile.
// We give the three GSM codes one by one instead of the combined **004*,
// because some networks silently reject the combined form.

export type Carrier = 'att' | 'tmobile' | 'verizon'

export interface ForwardingStep {
  label: string
  code: string
}

export interface CarrierGuide {
  carrier: Carrier
  name: string
  steps: ForwardingStep[]
  turnOff: ForwardingStep
  notes: string[]
}

export const CARRIERS: { key: Carrier; name: string }[] = [
  { key: 'att', name: 'AT&T (y Cricket)' },
  { key: 'tmobile', name: 'T-Mobile (y Metro)' },
  { key: 'verizon', name: 'Verizon (y Visible)' },
]

/** "+17135550199" → "7135550199". Null if it's not a US/Canada E.164 number. */
export function usTenDigits(e164: string): string | null {
  const match = /^\+1(\d{10})$/.exec(e164.trim())
  return match?.[1] ?? null
}

/** "7135550199" → "(713) 555-0199" for display. */
export function formatUsNumber(tenDigits: string): string {
  return `(${tenDigits.slice(0, 3)}) ${tenDigits.slice(3, 6)}-${tenDigits.slice(6)}`
}

/** A dial code as a tel: link. # must be escaped or the dialer drops it. */
export function telHref(code: string): string {
  return `tel:${code.replace(/#/g, '%23')}`
}

function gsmGuide(carrier: Carrier, name: string, digits: string): CarrierGuide {
  return {
    carrier,
    name,
    steps: [
      { label: 'Cuando no contestas', code: `**61*1${digits}#` },
      { label: 'Cuando estás en otra llamada', code: `**67*1${digits}#` },
      { label: 'Cuando no tienes señal o el celular está apagado', code: `**62*1${digits}#` },
    ],
    turnOff: { label: 'Para quitar el desvío', code: '##004#' },
    notes: [
      'Marca cada código como si fuera una llamada y espera el mensaje de confirmación antes del siguiente.',
      'Tu buzón de voz deja de recibir esas llamadas: ahora las contesta Socio.',
    ],
  }
}

export function buildCarrierGuide(carrier: Carrier, socioNumberE164: string): CarrierGuide | null {
  const digits = usTenDigits(socioNumberE164)
  if (!digits) return null
  switch (carrier) {
    case 'att':
      return gsmGuide('att', 'AT&T', digits)
    case 'tmobile':
      return gsmGuide('tmobile', 'T-Mobile', digits)
    case 'verizon':
      return {
        carrier: 'verizon',
        name: 'Verizon',
        steps: [{ label: 'Cuando no contestas o estás en otra llamada', code: `*71${digits}` }],
        turnOff: { label: 'Para quitar el desvío', code: '*73' },
        notes: [
          'Marca el código como si fuera una llamada. Vas a oír un tono de confirmación.',
          'Verizon no desvía cuando el celular está apagado o sin señal; esas llamadas siguen yendo a tu buzón.',
          'Si el código no funciona, también se activa en la app My Verizon o llamando al 800-922-0204.',
        ],
      }
  }
}
