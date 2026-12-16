import { createClient } from 'npm:@supabase/supabase-js@2'
import { hash, options, response, token } from '../_shared/cors.ts'
import { downloadUrl, normalizeEmail, sanitizeEmailHtml } from '../_shared/email.ts'
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)

function resolveStorageReferences(html: string) {
  const withDownloadLinks = html.replace(/(\bhref\s*=\s*["'])gcs:\/\/(images|downloads)\/([^\s"'<>]+)(["'])/gi, (_, prefix: string, bucket: 'images' | 'downloads', path: string, suffix: string) => `${prefix}${downloadUrl(path, bucket)}${suffix}`)
  return withDownloadLinks.replace(/gcs:\/\/(images|downloads)\/([^\s"'<>]+)/gi, (_, bucket: 'images' | 'downloads', path: string) => {
    if (bucket === 'downloads') return downloadUrl(path, bucket)
    const bucketName = Deno.env.get('GOOGLE_STORAGE_IMAGES_BUCKET')
    const encodedPath = path.split('/').map(encodeURIComponent).join('/')
    return bucketName ? `https://storage.googleapis.com/${bucketName}/${encodedPath}` : `gcs://${bucket}/${path}`
  })
}

function appendFooter(html: string, footer: string) {
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${footer}</body>`)
  if (/<\/html>/i.test(html)) return html.replace(/<\/html>/i, `${footer}</html>`)
  return `${html}${footer}`
}

async function sendWelcomeNewsletter(email: string, subscriberId: string, unsubscribeTokenHash: string) {
  const newsletterId = Deno.env.get('WELCOME_NEWSLETTER_ID')
  if (!newsletterId) return

  const { data: newsletter, error } = await supabase.from('newsletters').select('*').eq('id', newsletterId).single()
  if (error || !newsletter) throw new Error('Configured welcome newsletter was not found')

  const unsubscribeUrl = `${Deno.env.get('SITE_URL')}/newsletter/unsubscribe?email=${encodeURIComponent(email)}&token=${unsubscribeTokenHash}`
  const sourceHtml = newsletter.body_html || newsletter.body_html_source || `<div>${newsletter.body_markdown.replaceAll('\n', '<br>')}</div>`
   const html = sanitizeEmailHtml(sourceHtml
     .replace(/\{\{\s*unsubscribe\s*\}\}/gi, unsubscribeUrl)
     .replace(/\{\{\s*view_in_browser\s*\}\}/gi, ''))
  const text = newsletter.body_markdown || sourceHtml.replace(/<[^>]+>/g, ' ')
  const resend = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: Deno.env.get('RESEND_FROM'),
      to: email,
      subject: newsletter.subject,
      text: `${text}\n\nUnsubscribe: ${unsubscribeUrl}`,
      html: appendFooter(resolveStorageReferences(html), `<p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`),
    }),
  })
  const result = await resend.json().catch(() => ({}))
  await supabase.from('newsletter_deliveries').upsert({ newsletter_id: newsletterId, subscriber_id: subscriberId, resend_id: result.id, status: resend.ok ? 'sent' : 'failed', delivered_at: resend.ok ? new Date().toISOString() : null }, { onConflict: 'newsletter_id,subscriber_id' })
  if (!resend.ok) throw new Error('Unable to send welcome newsletter')
}

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  try {
    const { email: rawEmail, token: confirmationToken } = await request.json()
    const email = normalizeEmail(rawEmail)
    if (!email || typeof confirmationToken !== 'string' || confirmationToken.length < 32 || confirmationToken.length > 256) {
      return response({ error: 'This confirmation link is invalid or has already been used.' }, 400, request)
    }
    const unsubscribeToken = token()
    const unsubscribeTokenHash = await hash(unsubscribeToken)
    const now = new Date()
    const { data, error } = await supabase.from('subscribers').update({ status: 'active', confirmed_at: now.toISOString(), confirmation_token_hash: null, confirmation_token_expires_at: null, unsubscribe_token_hash: unsubscribeTokenHash, unsubscribe_token_expires_at: new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString(), unsubscribed_at: null }).eq('email', email).eq('confirmation_token_hash', await hash(confirmationToken)).gt('confirmation_token_expires_at', now.toISOString()).select('id').maybeSingle()
    if (error) throw error
    if (!data) return response({ error: 'This confirmation link is invalid or has already been used.' }, 400, request)
    try { await sendWelcomeNewsletter(email, data.id, unsubscribeTokenHash) } catch (welcomeError) { console.error(welcomeError) }
    return response({ message: 'Your subscription is confirmed. Welcome to Vii’s Art Mail!' }, 200, request)
  } catch { return response({ error: 'Unable to confirm this subscription.' }, 400, request) }
})
