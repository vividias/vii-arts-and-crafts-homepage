'use client'

import Link from 'next/link'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AdminShell } from '../../AdminShell'
import { supabase } from '@/lib/supabase/client'

type Delivery = { id: string; status: string; delivered_at: string | null; opened_at: string | null; subscriber: { email: string } | null }

function DeliveriesContent() {
  const params = useSearchParams()
  const [subject, setSubject] = useState('Newsletter')
  const [rows, setRows] = useState<Delivery[]>([])
  useEffect(() => {
    const id = params.get('id')
    if (!id) return
    Promise.all([supabase?.from('newsletters').select('subject').eq('id', id).maybeSingle(), supabase?.from('newsletter_deliveries').select('id,status,delivered_at,opened_at,subscriber:subscribers(email)').eq('newsletter_id', id).order('created_at', { ascending: false })]).then(([newsletterResult, deliveriesResult]) => { setSubject(newsletterResult?.data?.subject ?? 'Newsletter'); setRows((deliveriesResult?.data ?? []) as unknown as Delivery[]) })
  }, [params])
  return <AdminShell><div className="mb-8"><Link href="/admin/newsletters" className="text-sm text-blue-600 hover:underline">← Back to newsletters</Link><p className="mt-6 text-sm uppercase tracking-[0.2em] text-blue-500">Delivery report</p><h1 className="mt-2 text-4xl font-light">{subject}</h1><p className="mt-2 text-purple-600">Recipients, delivery status, and recorded open events.</p></div><div className="overflow-x-auto rounded-2xl border border-pink-100 bg-white"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-pink-50 text-purple-700"><tr><th className="px-5 py-4">Recipient</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Delivered</th><th className="px-5 py-4">Opened</th></tr></thead><tbody>{rows.map((row) => <tr key={row.id} className="border-t border-pink-50"><td className="px-5 py-4">{row.subscriber?.email ?? 'Unknown subscriber'}</td><td className="px-5 py-4 capitalize">{row.status}</td><td className="px-5 py-4 text-purple-500">{row.delivered_at ? new Date(row.delivered_at).toLocaleString() : '—'}</td><td className="px-5 py-4 text-purple-500">{row.opened_at ? new Date(row.opened_at).toLocaleString() : 'Not recorded'}</td></tr>)}</tbody></table>{!rows.length && <p className="p-8 text-purple-500">No delivery records yet.</p>}</div><p className="mt-4 text-xs text-purple-400">Open tracking depends on Resend webhooks and email-client privacy settings. An open event does not prove that a person read the entire newsletter.</p></AdminShell>
}

export default function DeliveriesPage() { return <Suspense fallback={<AdminShell><div className="p-8 text-purple-600">Loading deliveries...</div></AdminShell>}><DeliveriesContent /></Suspense> }
