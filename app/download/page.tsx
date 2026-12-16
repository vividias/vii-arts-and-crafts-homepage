'use client'

import { Suspense, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { functionsUrl } from '@/lib/supabase/client'

function DownloadContent() {
  const params = useSearchParams()

  useEffect(() => {
    const bucket = params.get('bucket')
    const path = params.get('path')
    if (!bucket || !path) return

    const query = new URLSearchParams({ bucket, path })
    window.location.replace(`${functionsUrl('download')}?${query}`)
  }, [params])

  return <main className="flex min-h-screen items-center justify-center p-8 text-purple-800">Preparing your download...</main>
}

export default function DownloadPage() {
  return <Suspense fallback={<main className="flex min-h-screen items-center justify-center p-8 text-purple-800">Preparing your download...</main>}><DownloadContent /></Suspense>
}
