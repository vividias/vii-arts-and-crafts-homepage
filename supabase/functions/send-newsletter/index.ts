import { createClient } from 'npm:@supabase/supabase-js@2'
import { options, response } from '../_shared/cors.ts'
import { downloadUrl, normalizeEmail, sanitizeEmailHtml } from '../_shared/email.ts'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const publicFunctionsUrl = Deno.env.get('PUBLIC_FUNCTIONS_URL') ?? Deno.env.get('SUPABASE_URL')!

function safeImageUrl(value: unknown) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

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

function replaceUnsubscribePlaceholder(html: string, url: string) {
  return html
    .replace(/\{\{\s*unsubscribe\s*\}\}/gi, url)
    .replace(/\{\{\s*view_in_browser\s*\}\}/gi, '')
}

Deno.serve(async (request) => {
  const preflight = options(request)
  if (preflight) return preflight
  const auth = request.headers.get('Authorization')
  const { data: { user } } = await db.auth.getUser(auth?.replace('Bearer ', '') ?? '')
  if (user?.app_metadata?.role !== 'admin') return response({ error: 'Forbidden' }, 403, request)
  const { newsletterId, testEmails } = await request.json()
  const requestedTestEmails = Array.isArray(testEmails) ? testEmails : []
  const normalizedTestEmails = [...new Set(requestedTestEmails.map(normalizeEmail).filter((email): email is string => Boolean(email)))]
  const isTest = requestedTestEmails.length > 0
  if (isTest && (normalizedTestEmails.length !== requestedTestEmails.length || normalizedTestEmails.length > 10)) {
    return response({ error: 'Enter up to 10 valid test email addresses.' }, 400, request)
  }
  try {
    const { data: newsletter } = await db.from('newsletters').select('*').eq('id', newsletterId).single()
    if (!newsletter || (!isTest && newsletter.status === 'sent')) return response({ error: 'Newsletter is unavailable.' }, 400, request)
    if (!isTest) await db.from('newsletters').update({ status: 'sending' }).eq('id', newsletterId)
    const { data: subscribers } = isTest
      ? { data: normalizedTestEmails.map((email) => ({ id: null, email, unsubscribe_token_hash: null })) }
      : await db.from('subscribers').select('id,email,unsubscribe_token_hash').eq('status', 'active')
    for (const subscriber of subscribers ?? []) {
      if (!isTest && subscriber.id && subscriber.unsubscribe_token_hash) {
        await db.from('subscribers').update({ unsubscribe_token_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() }).eq('id', subscriber.id)
      }
      const unsubscribeUrl = subscriber.unsubscribe_token_hash
        ? `${Deno.env.get('SITE_URL')}/newsletter/unsubscribe?email=${encodeURIComponent(subscriber.email)}&token=${subscriber.unsubscribe_token_hash}`
        : ''
      const oneClickUnsubscribeUrl = subscriber.unsubscribe_token_hash
         ? `${publicFunctionsUrl}/functions/v1/unsubscribe?email=${encodeURIComponent(subscriber.email)}&token=${subscriber.unsubscribe_token_hash}`
        : ''
      const imageUrls = (newsletter.image_urls ?? []).map(safeImageUrl).filter((image): image is string => Boolean(image))
      const images = imageUrls.map((image) => `<p><img src="${image}" alt="Newsletter artwork" style="max-width:100%;height:auto;border-radius:12px"></p>`).join('')
      const sourceHtml = newsletter.body_html || newsletter.body_html_source || `${images}<div>${newsletter.body_markdown.replaceAll('\n', '<br>')}</div>`
      const unsubscribeLink = unsubscribeUrl || '#'
      const html = sanitizeEmailHtml(replaceUnsubscribePlaceholder(resolveStorageReferences(sourceHtml), unsubscribeLink))
      const text = newsletter.body_markdown || sourceHtml.replace(/<[^>]+>/g, ' ')
      const footer = isTest
        ? '<p>This is a test email.</p>'
        : unsubscribeUrl
          ? `<p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`
          : '<p>To unsubscribe, contact the sender.</p>'
      const emailHeaders: Record<string, string> = { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' }
      if (oneClickUnsubscribeUrl) {
        emailHeaders['List-Unsubscribe'] = `<${oneClickUnsubscribeUrl}>`
        emailHeaders['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
      }
      const resend = await fetch('https://api.resend.com/emails', { method: 'POST', headers: emailHeaders, body: JSON.stringify({ from: Deno.env.get('RESEND_FROM'), to: subscriber.email, subject: isTest ? `[TEST] ${newsletter.subject}` : newsletter.subject, text: `${text}\n\n${imageUrls.join('\n')}\n\n${isTest ? 'This is a test email.' : unsubscribeUrl ? `Unsubscribe: ${unsubscribeUrl}` : 'To unsubscribe, contact the sender.'}`, html: appendFooter(html, footer) }) })
      const result = await resend.json().catch(() => ({}))
      if (!isTest && subscriber.id) await db.from('newsletter_deliveries').upsert({ newsletter_id: newsletterId, subscriber_id: subscriber.id, resend_id: result.id, status: resend.ok ? 'sent' : 'failed', delivered_at: resend.ok ? new Date().toISOString() : null }, { onConflict: 'newsletter_id,subscriber_id' })
    }
    if (!isTest) await db.from('newsletters').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', newsletterId)
    return response({ message: isTest ? 'Test email sent.' : 'Newsletter sent.' }, 200, request)
  } catch (error) { console.error(error); if (!isTest) await db.from('newsletters').update({ status: 'draft' }).eq('id', newsletterId); return response({ error: 'Unable to send newsletter.' }, 500, request) }
})
