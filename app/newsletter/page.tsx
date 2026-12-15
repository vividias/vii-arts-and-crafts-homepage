'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Heart, Mail, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { functionsUrl, supabasePublishableKey } from '@/lib/supabase/client'

export default function NewsletterPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('')
    try {
      const result = await fetch(functionsUrl('subscribe'), { method: 'POST', headers: { apikey: supabasePublishableKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
      const data = await result.json()
      setMessage(result.ok ? 'A confirmation email should arrive in the next few minutes. Please check your inbox and spam folder.' : (data.error ?? 'Unable to subscribe right now.'))
      if (result.ok) setEmail('')
    } catch { setMessage('The mailroom is taking a tiny nap. Please try again.') } finally { setBusy(false) }
  }
  return <main className="relative isolate min-h-screen overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 text-purple-900">
     <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true"><img src="/decor/yourlittlebuddy_cloudy_normal.png" alt="" className="absolute left-[3%] top-32 hidden w-28 -rotate-12 md:block" /><img src="/decor/yourlittlebuddy_moochy_normal.png" alt="" className="absolute right-[4%] top-[20rem] hidden w-28 rotate-12 md:block" /><img src="/decor/yourlittlebuddy_bouncy_normal.png" alt="" className="absolute left-[7%] top-[32rem] hidden w-28 rotate-6 md:block" /><img src="/decor/yourlittlebuddy_tuloo_normal.png" alt="" className="absolute right-[8%] top-[44rem] hidden w-28 -rotate-6 md:block" /><img src="/decor/yourlittlebuddy_peepy_normal.png" alt="" className="absolute left-[4%] top-[56rem] hidden w-28 rotate-12 md:block" /><img src="/decor/yourlittlebuddy_whisky_normal.png" alt="" className="absolute right-[5%] top-[68rem] hidden w-28 -rotate-12 md:block" /></div>
     <nav className="relative z-10 h-24 bg-[#ffd0e3]"><div className="container mx-auto flex h-full items-center justify-between px-6 md:px-8"><Link href="/" className="flex items-center space-x-3"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-300 to-purple-300"><Heart className="h-6 w-6 text-white" /></span><span className="hidden text-left md:block"><h1 className="text-xl font-bold text-purple-900">vii arts</h1><p className="text-sm text-blue-700">&amp; crafts</p></span></Link><Link href="/" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-purple-900 transition-colors hover:text-blue-600"><ArrowLeft size={16} /> Back</Link></div></nav>
    <div className="relative z-10 mx-auto max-w-6xl px-6 pb-20">
      <section className="mx-auto max-w-4xl pb-16 pt-10 text-center md:pt-16"><div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-300 to-purple-300 shadow-lg shadow-purple-200"><Mail className="text-white" size={26} /></div><p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-600">Vii&apos;s Art Mail</p><h1 className="text-4xl font-light leading-tight text-purple-900 md:text-6xl">A monthly dose of<br /><span className="text-blue-400">creative happy mail.</span></h1></section>

      <section className="mx-auto max-w-3xl text-center"><div className="mb-5 flex items-center justify-center gap-3"><span className="h-px w-12 bg-purple-200" /><h2 className="text-3xl font-light text-purple-900">What&apos;s inside</h2><span className="h-px w-12 bg-purple-200" /></div><ul className="mx-auto max-w-2xl space-y-3 text-left text-lg leading-8 text-purple-700"><li className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-blue-400" />A closer look at my favourite creation of the month, including the idea behind it and how it came to life.</li><li className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-pink-400" />Work-in-progress peeks and notes on the materials, tools, apps, or techniques I&apos;m trying.</li><li className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-purple-400" />An exclusive illustration for you to download and enjoy.</li><li className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-blue-400" />Shop drops, market updates, and occasional special discounts.</li><li className="flex gap-3"><span className="mt-3 h-2 w-2 shrink-0 rounded-full bg-pink-400" />An art challenge each month for you and me to try.</li></ul></section>

      <section className="mx-auto mt-20 max-w-4xl rounded-3xl bg-white/65 p-7 text-center shadow-xl shadow-purple-100/70 md:p-12"><Sparkles className="mx-auto mb-4 text-blue-400" /><h2 className="text-3xl font-light text-purple-900 md:text-4xl">Want it in your mailbox?</h2><p className="mx-auto mt-3 max-w-xl text-purple-700">Join the list and I&apos;ll send a confirmation link your way. It&apos;s free, cute, and you can leave whenever you like.</p><form onSubmit={submit} className="mx-auto mt-8 flex max-w-xl flex-col gap-3 rounded-2xl bg-gradient-to-r from-blue-100 to-pink-100 p-3 sm:flex-row"><label className="sr-only" htmlFor="newsletter-email">Email address</label><div className="flex flex-1 items-center gap-3 rounded-xl bg-white px-4"><Mail size={18} className="text-blue-400" /><input id="newsletter-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className="w-full bg-transparent py-2 text-purple-900 outline-none placeholder:text-purple-300" /></div><Button disabled={busy} className="rounded-xl bg-purple-500 px-7 py-6 hover:bg-purple-600">{busy ? 'Sending...' : 'Join the mail'}</Button></form><p className="mt-5 min-h-6 text-sm text-purple-700" aria-live="polite">{message}</p></section>
    </div>
  </main>
}
