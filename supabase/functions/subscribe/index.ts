import { createClient } from 'npm:@supabase/supabase-js@2'
import { hash, options, response, token } from '../_shared/cors.ts'
import { normalizeEmail } from '../_shared/email.ts'

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const { email: rawEmail } = await request.json()
    const email = normalizeEmail(rawEmail)
    if (!email) return response({ error: 'Enter a valid email address.' }, 400, request)

    const confirmationToken = token()
    const { data: existing } = await supabase.from('subscribers').select('id,status').eq('email', email).maybeSingle()
    if (existing?.status === 'active') return response({ message: 'You are already on the list.' }, 200, request)
    if (existing) {
      await supabase.from('subscribers').update({ status: 'pending', confirmation_token_hash: await hash(confirmationToken), unsubscribed_at: null }).eq('id', existing.id)
    } else {
      const { error } = await supabase.from('subscribers').insert({ email, confirmation_token_hash: await hash(confirmationToken) })
      if (error) throw error
    }

    const confirmUrl = `${Deno.env.get('SITE_URL')}/newsletter/confirm?token=${confirmationToken}&email=${encodeURIComponent(email)}`
    const resend = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: Deno.env.get('RESEND_FROM'), to: email, subject: "Confirm your subscription to Vii's Art Mail", html: `<p>One tiny click and you're in.</p><p><a href="${confirmUrl}">Confirm my subscription</a></p><p>If you didn’t ask for this, you can ignore this email.</p>` }),
    })
    if (!resend.ok) {
      const details = await resend.text().catch(() => '')
      console.error('Resend rejected confirmation email', { status: resend.status, details })
      throw new Error('Unable to send confirmation email')
    }
    return response({ message: 'Check your inbox for a confirmation link.' }, 200, request)
  } catch (error) {
    console.error(error)
    return response({ error: 'Something went wrong. Please try again.' }, 500, request)
  }
})
