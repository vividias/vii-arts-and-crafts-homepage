'use client'
import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { functionsUrl, supabasePublishableKey } from '@/lib/supabase/client'

function ConfirmationContent() {
  const params = useSearchParams(); const [message, setMessage] = useState('Confirming your subscription...')
   useEffect(() => { const token = params.get('token'); const email = params.get('email'); if (!token || !email) { setMessage('This confirmation link is incomplete.'); return }; window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`); fetch(functionsUrl('confirm-subscription'), { method: 'POST', headers: { apikey: supabasePublishableKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ token, email }) }).then(async (r) => setMessage((await r.json()).message ?? 'This link could not be confirmed.')).catch(() => setMessage('This link could not be confirmed.')) }, [params])
  return <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 px-6 text-center text-purple-900"><div className="max-w-md rounded-3xl bg-white/75 p-10 shadow-xl"><CheckCircle2 className="mx-auto mb-5 text-blue-400" size={48} /><h1 className="text-3xl font-light">Vii&apos;s Art Mail</h1><p className="mt-5 text-purple-700">{message}</p><Link href="/" className="mt-8 inline-block text-sm font-medium text-blue-600 hover:underline">Return home</Link></div></main>
}

export default function ConfirmPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 text-purple-900">Confirming your subscription...</main>}><ConfirmationContent /></Suspense>
}
