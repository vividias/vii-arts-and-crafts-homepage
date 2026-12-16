'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { functionsUrl, supabasePublishableKey } from '@/lib/supabase/client'

function UnsubscribeContent() {
  const params = useSearchParams()
  const [message, setMessage] = useState('Processing your unsubscribe request...')

  useEffect(() => {
    const email = params.get('email')
    const token = params.get('token')
    if (!email || !token) {
      setMessage('This unsubscribe link is incomplete.')
      return
    }
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.hash}`)
    fetch(functionsUrl('unsubscribe'), { method: 'POST', headers: { apikey: supabasePublishableKey(), 'Content-Type': 'application/json' }, body: JSON.stringify({ email, token }) }).then(async (result) => {
      const body = await result.json().catch(() => ({}))
      setMessage(body.message ?? body.error ?? 'Unable to process this request.')
    }).catch(() => setMessage('Unable to process this request.'))
  }, [params])

  return <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 px-5"><section className="w-full max-w-lg rounded-3xl bg-white/85 p-10 text-center shadow-xl"><p className="text-sm uppercase tracking-[0.2em] text-blue-500">Vii&apos;s Art Mail</p><h1 className="mt-4 text-3xl font-light text-purple-950">Unsubscribe</h1><p className="mt-4 text-purple-700" aria-live="polite">{message}</p></section></main>
}

export default function UnsubscribePage() { return <Suspense fallback={<main className="p-10 text-purple-800">Processing...</main>}><UnsubscribeContent /></Suspense> }
