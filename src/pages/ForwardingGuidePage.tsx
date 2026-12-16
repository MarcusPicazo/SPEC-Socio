import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import {
  buildCarrierGuide,
  CARRIERS,
  formatUsNumber,
  telHref,
  usTenDigits,
  type Carrier,
} from '../lib/forwarding'

// Public, owner-facing (Spanish). Opened from a link the operator sends:
// /desvio?n=+17135550199  (n = the business's Socio/Twilio number).
export function ForwardingGuidePage() {
  const [params] = useSearchParams()
  const socioNumber = params.get('n') ?? ''
  const digits = usTenDigits(socioNumber)
  const [carrier, setCarrier] = useState<Carrier | null>(null)
  const guide = carrier ? buildCarrierGuide(carrier, socioNumber) : null

  return (
    <main className="mx-auto max-w-md space-y-4 px-4 py-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-tinta">Conecta tu celular con Socio 📞</h1>
        <p className="text-sm text-gris-texto">
          Tú sigues contestando normal. Las llamadas que no alcances van a Socio, que las contesta en inglés y te
          manda el resumen por WhatsApp.
        </p>
      </header>

      {!digits ? (
        <Card title="Falta el número">
          <p className="text-sm text-gris-texto">
            Este link no trae tu número de Socio. Pídele al equipo de Socio el link correcto.
          </p>
        </Card>
      ) : (
        <>
          <Card title="Tu número de Socio">
            <p className="text-lg font-semibold text-tinta">{formatUsNumber(digits)}</p>
          </Card>

          <Card title="1. ¿Qué compañía tienes?">
            <div className="grid gap-2">
              {CARRIERS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setCarrier(option.key)}
                  className={`rounded-lg border px-3 py-2 text-left text-sm ${
                    carrier === option.key ? 'border-terracota-texto font-semibold text-tinta' : 'text-tinta'
                  }`}
                >
                  {option.name}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-gris-texto">
              ¿Otra compañía? Escríbenos por WhatsApp y te decimos el código.
            </p>
          </Card>

          {guide && (
            <>
              <Card title="2. Marca estos códigos desde tu celular">
                <ol className="space-y-3">
                  {guide.steps.map((step) => (
                    <li key={step.code} className="space-y-1">
                      <p className="text-sm text-gris-texto">{step.label}</p>
                      <a
                        href={telHref(step.code)}
                        className="block rounded-lg border px-3 py-2 font-mono text-base text-tinta"
                      >
                        {step.code}
                      </a>
                    </li>
                  ))}
                </ol>
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-gris-texto">
                  {guide.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </Card>

              <Card title="3. Pruébalo">
                <p className="text-sm text-gris-texto">
                  Pídele a alguien que te llame y no contestes. Debe contestar Socio, y en unos minutos te llega el
                  resumen por WhatsApp ✅
                </p>
              </Card>

              <Card title={guide.turnOff.label}>
                <a
                  href={telHref(guide.turnOff.code)}
                  className="block rounded-lg border px-3 py-2 font-mono text-base text-tinta"
                >
                  {guide.turnOff.code}
                </a>
              </Card>
            </>
          )}
        </>
      )}
    </main>
  )
}
