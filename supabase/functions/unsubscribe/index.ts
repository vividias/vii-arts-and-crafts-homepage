import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const { email, token } = await request.json()
    // The mailer only exposes the already-hashed token stored for this subscriber.
    const { data } = await supabase.from('subscribers').update({ status: 'unsubscribed', unsubscribed_at: new Date().toISOString() }).eq('email', String(email).toLowerCase()).eq('unsubscribe_token_hash', token).select('id').maybeSingle()
    if (!data) return response({ error: 'This unsubscribe link is invalid.' }, 400)
    return response({ message: 'You have been unsubscribed.' })
  } catch { return response({ error: 'Unable to unsubscribe.' }, 400) }
})
