import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const event = await request.json()
  const emailId = event.data?.email_id
  if (emailId) await db.from('newsletter_deliveries').update({ status: event.type === 'email.delivered' ? 'delivered' : event.type.replace('email.', '') }).eq('resend_id', emailId)
  return response({ received: true }, 200, request)
})
