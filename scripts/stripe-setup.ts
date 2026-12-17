// One-time setup: creates (or reuses) the "Socio Base" product and its
// $199/month price with a 14-day trial. Idempotent — safe to run again,
// it just reports what already exists instead of creating a duplicate.
//
// Run it from GitHub: Actions → "Configurar Stripe" → Run workflow
// (.github/workflows/stripe-setup.yml), which shows only the price id. Or:
//   STRIPE_SECRET_KEY=sk_... deno run --node-modules-dir=none --allow-net --allow-env scripts/stripe-setup.ts
// Prints the price id to put in STRIPE_PRICE_ID.
//
// Also creates (or reuses) the Billing Meter for extra minutes and its
// metered price ($0.25 per minute past the 500 included), and prints it as
// STRIPE_OVERAGE_PRICE_ID. Checked against docs.stripe.com/api/billing/meter/create
// and docs.stripe.com/api/billing/meter-event/create (2026-12-16).

import Stripe from 'npm:stripe@23.0.0'

const PRODUCT_NAME = 'Socio Base'
const UNIT_AMOUNT = 19900 // $199.00, in cents
const CURRENCY = 'usd'
const TRIAL_PERIOD_DAYS = 14

const OVERAGE_METER_EVENT_NAME = 'socio_overage_minutes' // = _shared/usage.ts
const OVERAGE_METER_DISPLAY_NAME = 'Socio minutos extra'
const OVERAGE_PRODUCT_NAME = 'Socio minutos extra'
const OVERAGE_UNIT_AMOUNT = 25 // $0.25 per minute, in cents

const secretKey = Deno.env.get('STRIPE_SECRET_KEY')
if (!secretKey) {
  console.error('Falta STRIPE_SECRET_KEY en el entorno.')
  Deno.exit(1)
}

const apiVersion = Deno.env.get('STRIPE_API_VERSION')
const stripe = new Stripe(secretKey, apiVersion ? { apiVersion: apiVersion as Stripe.LatestApiVersion } : {})

async function findExistingProduct(): Promise<Stripe.Product | null> {
  const products = await stripe.products.list({ active: true, limit: 100 })
  return products.data.find((product) => product.name === PRODUCT_NAME) ?? null
}

async function findExistingPrice(productId: string): Promise<Stripe.Price | null> {
  const prices = await stripe.prices.list({ product: productId, active: true, limit: 100 })
  return (
    prices.data.find(
      (price) =>
        price.unit_amount === UNIT_AMOUNT &&
        price.currency === CURRENCY &&
        price.recurring?.interval === 'month',
    ) ?? null
  )
}

async function findOrCreateOverageMeter(): Promise<Stripe.Billing.Meter> {
  const meters = await stripe.billing.meters.list({ status: 'active', limit: 100 })
  const existing = meters.data.find((meter) => meter.event_name === OVERAGE_METER_EVENT_NAME)
  if (existing) {
    console.log(`Medidor ya existe: ${existing.id} (${existing.event_name})`)
    return existing
  }
  const meter = await stripe.billing.meters.create({
    display_name: OVERAGE_METER_DISPLAY_NAME,
    event_name: OVERAGE_METER_EVENT_NAME,
    default_aggregation: { formula: 'sum' },
    customer_mapping: { type: 'by_id', event_payload_key: 'stripe_customer_id' },
    value_settings: { event_payload_key: 'value' },
  })
  console.log(`Medidor creado: ${meter.id} (${meter.event_name})`)
  return meter
}

async function findOrCreateOveragePrice(meterId: string): Promise<Stripe.Price> {
  const products = await stripe.products.list({ active: true, limit: 100 })
  let product = products.data.find((item) => item.name === OVERAGE_PRODUCT_NAME) ?? null
  if (!product) {
    product = await stripe.products.create({ name: OVERAGE_PRODUCT_NAME })
    console.log(`Producto creado: ${product.id} (${product.name})`)
  }
  const prices = await stripe.prices.list({ product: product.id, active: true, limit: 100 })
  const existing = prices.data.find(
    (price) =>
      price.unit_amount === OVERAGE_UNIT_AMOUNT &&
      price.currency === CURRENCY &&
      price.recurring?.usage_type === 'metered' &&
      price.recurring?.meter === meterId,
  )
  if (existing) {
    console.log(`Precio de minutos extra ya existe: ${existing.id}`)
    return existing
  }
  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: OVERAGE_UNIT_AMOUNT,
    currency: CURRENCY,
    recurring: { interval: 'month', usage_type: 'metered', meter: meterId },
  })
  console.log(`Precio de minutos extra creado: ${price.id} ($${OVERAGE_UNIT_AMOUNT / 100}/min)`)
  return price
}

async function main() {
  let product = await findExistingProduct()
  if (product) {
    console.log(`Producto ya existe: ${product.id} (${product.name})`)
  } else {
    product = await stripe.products.create({ name: PRODUCT_NAME })
    console.log(`Producto creado: ${product.id} (${product.name})`)
  }

  let price = await findExistingPrice(product.id)
  if (price) {
    console.log(`Precio ya existe: ${price.id} ($${UNIT_AMOUNT / 100}/mes)`)
  } else {
    price = await stripe.prices.create({
      product: product.id,
      unit_amount: UNIT_AMOUNT,
      currency: CURRENCY,
      recurring: { interval: 'month' },
    })
    console.log(`Precio creado: ${price.id} ($${UNIT_AMOUNT / 100}/mes)`)
  }

  console.log(
    `\nNota: el período de prueba de ${TRIAL_PERIOD_DAYS} días se aplica al crear cada Checkout\n` +
      `Session (subscription_data.trial_period_days), no en el precio — Stripe no soporta un\n` +
      `trial fijo en el Price mismo. Ver supabase/functions/create-checkout-link/index.ts.\n`,
  )
  console.log(`STRIPE_PRICE_ID=${price.id}`)

  const meter = await findOrCreateOverageMeter()
  const overagePrice = await findOrCreateOveragePrice(meter.id)
  console.log(`STRIPE_OVERAGE_PRICE_ID=${overagePrice.id}`)
}

await main()
