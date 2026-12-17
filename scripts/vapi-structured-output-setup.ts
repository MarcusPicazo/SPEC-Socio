// One-time setup: creates (or reuses) the Vapi structured output that pulls
// the caller's data out of every call (the replacement for the deprecated
// analysisPlan.structuredDataPlan). Idempotent — run it again and it only
// reports the one that already exists.
//
// Run it from GitHub: Actions → "Configurar Vapi (extracción)" → Run workflow.
// Or:  VAPI_API_KEY=... deno run --node-modules-dir=none --allow-net --allow-env --allow-read scripts/vapi-structured-output-setup.ts
// Prints VAPI_STRUCTURED_OUTPUT_ID=... — save it as a GitHub secret, run
// "Desplegar Supabase", then press "Reactivar línea" on each business in
// /admin so its assistant starts using it.
//
// Checked on 2026-12-16 against the Vapi API reference:
// GET /structured-output?name=... → { results, metadata }; POST /structured-output → { id, ... }.

import { buildStructuredOutputDefinition } from '../supabase/functions/_shared/vapi-assistant.ts'
import { CALL_EXTRACTION_OUTPUT_NAME } from '../supabase/functions/_shared/vapi-report.ts'

const apiKey = Deno.env.get('VAPI_API_KEY')
if (!apiKey) {
  console.error('Falta VAPI_API_KEY en el entorno.')
  Deno.exit(1)
}

const headers = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }

async function vapi<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`https://api.vapi.ai${path}`, { ...init, headers })
  const text = await response.text()
  if (!response.ok) throw new Error(`Vapi ${init.method ?? 'GET'} ${path} -> ${response.status}: ${text}`)
  return JSON.parse(text) as T
}

const list = await vapi<{ results?: Array<{ id: string; name: string }> }>(
  `/structured-output?name=${encodeURIComponent(CALL_EXTRACTION_OUTPUT_NAME)}`,
)
const existing = (list.results ?? []).find((output) => output.name === CALL_EXTRACTION_OUTPUT_NAME)

let id: string
if (existing) {
  id = existing.id
  console.log(`Ya existe la extracción: ${id}`)
} else {
  const created = await vapi<{ id: string }>('/structured-output', {
    method: 'POST',
    body: JSON.stringify(buildStructuredOutputDefinition()),
  })
  id = created.id
  console.log(`Extracción creada: ${id}`)
}
console.log(`VAPI_STRUCTURED_OUTPUT_ID=${id}`)
