import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
import { isTokenHash, normalizeEmail } from '../_shared/email.ts'
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const url = new URL(request.url)
    const contentType = request.headers.get('Content-Type') ?? ''
    const input = request.method === 'GET'
      ? Object.fromEntries(url.searchParams)
      : contentType.includes('application/x-www-form-urlencoded')
        ? Object.fromEntries(new URLSearchParams(await request.text()))
        : await request.json()
    const { email: rawEmail, token } = input
    const email = normalizeEmail(rawEmail)
    if (!email || !isTokenHash(token)) return response({ error: 'This unsubscribe link is invalid.' }, 400, request)
    // The mailer only exposes the already-hashed token stored for this subscriber.
    const { data } = await supabase.from('subscribers').update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString(), unsubscribe_token_expires_at: null }).eq('email', email).eq('unsubscribe_token_hash', token).gt('unsubscribe_token_expires_at', new Date().toISOString()).select('id').maybeSingle()
    if (!data) return response({ error: 'This unsubscribe link is invalid.' }, 400, request)
    return response({ message: 'You have been unsubscribed.' }, 200, request)
  } catch { return response({ error: 'Unable to unsubscribe.' }, 400, request) }
})
