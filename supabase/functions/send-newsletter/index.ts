import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const auth = request.headers.get('Authorization')
  const { data: { user } } = await admin.auth.getUser(auth?.replace('Bearer ', '') ?? '')
  if (user?.app_metadata?.role !== 'admin') return response({ error: 'Forbidden' }, 403)
  const { newsletterId } = await request.json()
  try {
    const { data: newsletter } = await db.from('newsletters').select('*').eq('id', newsletterId).single()
    if (!newsletter || newsletter.status === 'sent') return response({ error: 'Newsletter is unavailable.' }, 400)
    await db.from('newsletters').update({ status: 'sending' }).eq('id', newsletterId)
    const { data: subscribers } = await db.from('subscribers').select('id,email,unsubscribe_token_hash').eq('status', 'active')
    for (const subscriber of subscribers ?? []) {
      const unsubscribeUrl = `${Deno.env.get('SITE_URL')}/newsletter/unsubscribe?email=${encodeURIComponent(subscriber.email)}&token=${subscriber.unsubscribe_token_hash}`
      const resend = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: Deno.env.get('RESEND_FROM'), to: subscriber.email, subject: newsletter.subject, text: `${newsletter.body_markdown}\n\nUnsubscribe: ${unsubscribeUrl}`, html: `<div>${newsletter.body_markdown.replaceAll('\n', '<br>')}</div><p><a href="${unsubscribeUrl}">Unsubscribe</a></p>` }) })
      const result = await resend.json().catch(() => ({}))
      await db.from('newsletter_deliveries').upsert({ newsletter_id: newsletterId, subscriber_id: subscriber.id, resend_id: result.id, status: resend.ok ? 'sent' : 'failed', delivered_at: resend.ok ? new Date().toISOString() : null }, { onConflict: 'newsletter_id,subscriber_id' })
    }
    await db.from('newsletters').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', newsletterId)
    return response({ message: 'Newsletter sent.' })
  } catch (error) { console.error(error); await db.from('newsletters').update({ status: 'draft' }).eq('id', newsletterId); return response({ error: 'Unable to send newsletter.' }, 500) }
})
