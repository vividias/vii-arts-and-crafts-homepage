import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
import { isTokenHash, normalizeEmail } from '../_shared/email.ts'
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const { email: rawEmail, token } = await request.json()
    const email = normalizeEmail(rawEmail)
    if (!email || !isTokenHash(token)) return response({ error: 'This unsubscribe link is invalid.' }, 400, request)
    // The mailer only exposes the already-hashed token stored for this subscriber.
    const { data } = await supabase.from('subscribers').update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() }).eq('email', email).eq('unsubscribe_token_hash', token).select('id').maybeSingle()
    if (!data) return response({ error: 'This unsubscribe link is invalid.' }, 400, request)
    return response({ message: 'You have been unsubscribed.' }, 200, request)
  } catch { return response({ error: 'Unable to unsubscribe.' }, 400, request) }
})
