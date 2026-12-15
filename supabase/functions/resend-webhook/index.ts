import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const event = await request.json()
  const emailId = event.data?.email_id
  if (emailId) {
    const update = event.type === 'email.opened'
      ? { status: 'opened', opened_at: new Date().toISOString() }
      : { status: event.type === 'email.delivered' ? 'delivered' : event.type.replace('email.', '') }
    const query = db.from('newsletter_deliveries').update(update).eq('resend_id', emailId)
    if (event.type === 'email.delivered') query.neq('status', 'opened')
    await query
  }
  return response({ received: true }, 200, request)
})
