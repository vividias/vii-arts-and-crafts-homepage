import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

const allowedEvents = new Set(['email.sent', 'email.delivered', 'email.delivery_delayed', 'email.opened', 'email.clicked', 'email.bounced', 'email.complained', 'email.failed'])

function decodeBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0))
}

function equalBytes(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index += 1) difference |= left[index] ^ right[index]
  return difference === 0
}

async function verifyWebhook(request: Request, body: string) {
  const secret = Deno.env.get('RESEND_WEBHOOK_SIGNING_SECRET')
  const webhookId = request.headers.get('svix-id')
  const timestamp = request.headers.get('svix-timestamp')
  const signatures = request.headers.get('svix-signature')?.split(' ') ?? []
  if (!secret || !webhookId || !timestamp || !signatures.length) return false

  const timestampSeconds = Number(timestamp)
  if (!Number.isFinite(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) >  fiveMinutes) return false
  const encodedSecret = secret.replace(/^whsec_/, '')
  const key = await crypto.subtle.importKey('raw', decodeBase64(encodedSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signedContent = `${webhookId}.${timestamp}.${body}`
  const expected = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedContent)))
  return signatures.some((signature) => {
    const [version, value] = signature.split(',', 2)
    return version === 'v1' && value ? equalBytes(expected, decodeBase64(value)) : false
  })
}

const fiveMinutes = 300

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  if (request.method !== 'POST') return response({ error: 'Method not allowed.' }, 405, request)
  try {
    const body = await request.text()
    if (!(await verifyWebhook(request, body))) return response({ error: 'Invalid webhook signature.' }, 401, request)
    const event = JSON.parse(body)
    if (!allowedEvents.has(event.type) || typeof event.data?.email_id !== 'string' || event.data.email_id.length > 256) {
      return response({ error: 'Invalid webhook event.' }, 400, request)
    }
    const emailId = event.data.email_id
    const update = event.type === 'email.opened'
      ? { status: 'opened', opened_at: new Date().toISOString() }
      : { status: event.type.replace('email.', '') }
    const query = db.from('newsletter_deliveries').update(update).eq('resend_id', emailId)
    if (event.type === 'email.delivered') query.neq('status', 'opened')
    await query
    return response({ received: true }, 200, request)
  } catch { return response({ error: 'Invalid webhook request.' }, 400, request) }
})
