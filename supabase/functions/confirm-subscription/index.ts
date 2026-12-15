import { createClient } from 'npm:@supabase/supabase-js@2'
import { hash, options, response } from '../_shared/cors.ts'
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const { email, token } = await request.json()
    const { data, error } = await supabase.from('subscribers').update({ status: 'active', confirmed_at: new Date().toISOString(), confirmation_token_hash: null, unsubscribed_at: null }).eq('email', String(email).toLowerCase()).eq('confirmation_token_hash', await hash(token)).select('id').maybeSingle()
    if (error) throw error
    if (!data) return response({ error: 'This confirmation link is invalid or has already been used.' }, 400)
    return response({ message: 'Your subscription is confirmed. Welcome to Vii’s Art Mail!' })
  } catch { return response({ error: 'Unable to confirm this subscription.' }, 400) }
})
