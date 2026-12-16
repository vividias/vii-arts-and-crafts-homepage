'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { usePathname } from 'next/navigation'

export function Analytics() {
  const pathname = usePathname()
  if (pathname === '/newsletter/confirm' || pathname === '/newsletter/unsubscribe') return null
  return <GoogleAnalytics gaId="G-NDS84TB4TF" />
}
