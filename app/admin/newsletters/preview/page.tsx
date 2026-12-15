'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AdminShell } from '../../AdminShell'
import { functionsUrl, supabase, supabasePublishableKey } from '@/lib/supabase/client'
import type { Newsletter } from '@/lib/supabase/types'

function safeImageUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

function NewsletterPreviewContent() {
  const searchParams = useSearchParams()
  const [newsletter, setNewsletter] = useState<Newsletter | null>(null)
  const [missing, setMissing] = useState(false)
  const [testRecipients, setTestRecipients] = useState('')
  const [testMessage, setTestMessage] = useState('')

  useEffect(() => {
    const id = searchParams.get('id')
    if (!id) {
      setMissing(true)
      return
    }
    supabase?.from('newsletters').select('*').eq('id', id).maybeSingle().then(({ data }) => {
      setNewsletter((data as Newsletter | null) ?? null)
      setMissing(!data)
    })
  }, [searchParams])

  async function sendTest() {
    if (!newsletter) return
    const emails = testRecipients.split(/[\s,;]+/).map((email) => email.trim()).filter(Boolean)
    if (!emails.length) {
      setTestMessage('Enter at least one email address.')
      return
    }
    setTestMessage('Sending test...')
    const { data: session } = await supabase!.auth.getSession()
    const result = await fetch(functionsUrl('send-newsletter'), { method: 'POST', headers: { apikey: supabasePublishableKey(), Authorization: `Bearer ${session.session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ newsletterId: newsletter.id, testEmails: emails }) })
    const body = await result.json().catch(() => ({}))
    setTestMessage(body.message ?? body.error ?? 'Unable to send test email.')
  }

  return <AdminShell><div className="mb-8"><Link href="/admin/newsletters" className="text-sm text-blue-600 hover:underline">← Back to newsletters</Link><p className="mt-6 text-sm uppercase tracking-[0.2em] text-blue-500">Email preview</p><h1 className="mt-2 text-4xl font-light">How your letter will look</h1><p className="mt-2 text-purple-600">This preview is built from the newsletter currently stored in Supabase.</p></div>{missing ? <div className="rounded-2xl bg-white p-8 text-purple-600">Newsletter not found.</div> : !newsletter ? <div className="rounded-2xl bg-white p-8 text-purple-600">Loading preview...</div> : <div className="grid gap-8 xl:grid-cols-[minmax(0,680px)_280px]"><article className="overflow-hidden rounded-3xl border border-pink-100 bg-white shadow-xl shadow-purple-100/50"><div className="bg-gradient-to-r from-blue-100 via-purple-100 to-pink-100 px-7 py-8 text-center"><p className="text-sm font-medium uppercase tracking-[0.2em] text-purple-600">Vii&apos;s Art Mail</p><h2 className="mt-4 text-3xl font-semibold text-purple-950">{newsletter.subject}</h2>{newsletter.preview_text && <p className="mx-auto mt-3 max-w-lg text-purple-700">{newsletter.preview_text}</p>}</div><div className="space-y-6 p-7 md:p-10">{newsletter.body_html ? <iframe title="Stored newsletter HTML" srcDoc={newsletter.body_html} sandbox="" className="h-[720px] w-full rounded-2xl border border-purple-100" /> : <div className="whitespace-pre-wrap break-words text-[15px] leading-7 text-purple-950">{newsletter.body_markdown}</div>}{!newsletter.body_html && newsletter.image_urls?.filter(Boolean).map((image, index) => { const src = safeImageUrl(image); return src ? <img key={`${src}-${index}`} src={src} alt="Newsletter artwork" className="w-full rounded-2xl object-cover" /> : null })}<div className="border-t border-pink-100 pt-5 text-xs leading-5 text-purple-400">You are receiving this because you subscribed to Vii&apos;s Art Mail.<br />Unsubscribe link will be included here for each recipient.</div></div></article><aside className="h-fit space-y-5"><div className="rounded-2xl border border-pink-100 bg-white p-5 text-sm text-purple-700"><p className="font-medium text-purple-950">Send a test email</p><p className="mt-2 text-xs leading-5 text-purple-500">Enter up to 10 addresses separated by commas, spaces, or new lines. Test sends do not mark the newsletter as sent.</p><textarea value={testRecipients} onChange={(event) => setTestRecipients(event.target.value)} rows={4} placeholder="you@example.com, friend@example.com" className="mt-3 w-full rounded-xl border border-purple-100 px-3 py-2 text-sm outline-none focus:border-purple-400" /><button type="button" onClick={sendTest} className="mt-3 w-full rounded-xl bg-purple-500 px-4 py-3 text-sm font-medium text-white hover:bg-purple-600">Send test</button><p className="mt-3 text-xs text-purple-600" aria-live="polite">{testMessage}</p></div><div className="rounded-2xl border border-pink-100 bg-white p-5 text-sm text-purple-700"><p className="font-medium text-purple-950">Stored details</p><dl className="mt-4 space-y-3"><div><dt className="text-purple-400">Status</dt><dd className="capitalize">{newsletter.status}</dd></div><div><dt className="text-purple-400">Created</dt><dd>{new Date(newsletter.created_at).toLocaleString()}</dd></div>{newsletter.sent_at && <div><dt className="text-purple-400">Sent</dt><dd>{new Date(newsletter.sent_at).toLocaleString()}</dd></div>}<div><dt className="text-purple-400">Images</dt><dd>{newsletter.image_urls?.length ?? 0}</dd></div></dl></div></aside></div>}</AdminShell>
}

export default function NewsletterPreviewPage() {
  return <Suspense fallback={<AdminShell><div className="p-8 text-purple-600">Loading preview...</div></AdminShell>}><NewsletterPreviewContent /></Suspense>
}
