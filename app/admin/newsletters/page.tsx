'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AdminShell } from '../AdminShell'
import { functionsUrl, supabase, supabasePublishableKey } from '@/lib/supabase/client'
import type { Newsletter } from '@/lib/supabase/types'

export default function NewslettersPage() {
  const [rows, setRows] = useState<Newsletter[]>([])
  const [message, setMessage] = useState('')
  async function load() { const { data } = await supabase?.from('newsletters').select('*').order('created_at', { ascending: false }) ?? {}; setRows((data ?? []) as Newsletter[]) }
  useEffect(() => { load() }, [])
  async function send(id: string) { setMessage('Sending...'); const { data: session } = await supabase!.auth.getSession(); const result = await fetch(functionsUrl('send-newsletter'), { method: 'POST', headers: { apikey: supabasePublishableKey(), Authorization: `Bearer ${session.session?.access_token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ newsletterId: id }) }); setMessage((await result.json()).message ?? 'Could not send newsletter.'); load() }
  return <AdminShell><header className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm uppercase tracking-[0.2em] text-blue-500">Publishing</p><h1 className="mt-2 text-4xl font-light">Newsletters</h1></div><Link href="/admin/newsletters/new" className="rounded-xl bg-purple-500 px-5 py-3 text-sm font-medium text-white hover:bg-purple-600">New newsletter</Link></header><p className="mb-4 text-sm text-purple-600" aria-live="polite">{message}</p><div className="space-y-3">{rows.map((row) => <article key={row.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-pink-100 bg-white p-5"><div><h2 className="font-medium">{row.subject}</h2><p className="mt-1 text-sm text-purple-500">{row.status} {row.sent_at ? `· sent ${new Date(row.sent_at).toLocaleDateString()}` : ''}</p></div><div className="flex items-center gap-2"><Link href={`/admin/newsletters/preview?id=${row.id}`} className="rounded-xl border border-blue-200 px-4 py-2 text-sm text-blue-700 hover:bg-blue-50">Preview</Link><Link href={`/admin/newsletters/edit?id=${row.id}`} className="rounded-xl border border-purple-200 px-4 py-2 text-sm text-purple-700 hover:bg-purple-50">Edit</Link><Link href={`/admin/newsletters/deliveries?id=${row.id}`} className="rounded-xl border border-pink-200 px-4 py-2 text-sm text-pink-700 hover:bg-pink-50">Recipients</Link>{row.status !== 'sent' && <button onClick={() => send(row.id)} className="rounded-xl border border-purple-200 px-4 py-2 text-sm text-purple-700 hover:bg-purple-50">Send to active readers</button>}</div></article>)}{!rows.length && <div className="rounded-2xl bg-white p-8 text-purple-500">Your first letter is waiting to be written.</div>}</div></AdminShell>
}
