'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { LogOut, Mail, Users, FileText, Download } from 'lucide-react'
import { supabase } from '@/lib/supabase/client'

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  useEffect(() => { supabase?.auth.getUser().then(({ data }) => setAllowed(data.user?.app_metadata?.role === 'admin')) }, [])
  if (allowed === null) return <div className="p-10 text-purple-800">Checking the studio door...</div>
  if (!allowed) return <div className="p-10 text-purple-800">You need to sign in as the site owner first.</div>
  return <div className="min-h-screen bg-[#fff9fc] text-purple-950"><aside className="border-b border-pink-100 bg-white px-5 py-4 md:fixed md:inset-y-0 md:w-64 md:border-b-0 md:border-r"><Link href="/admin" className="flex items-center gap-3 text-lg font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-300 to-purple-300"><Mail size={17} className="text-white" /></span>Art Mail studio</Link><nav className="mt-7 flex gap-2 overflow-auto text-sm md:block md:space-y-2">{[[Users, 'Subscribers', '/admin/subscribers'], [FileText, 'Newsletters', '/admin/newsletters'], [Download, 'Downloads', '/admin/downloads']].map(([Icon, label, href]) => <Link key={href as string} href={href as string} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-purple-700 hover:bg-pink-50"><Icon size={16} />{label as string}</Link>)}</nav><button onClick={() => supabase?.auth.signOut().then(() => location.href = '/admin')} className="mt-6 flex items-center gap-2 text-sm text-purple-500 hover:text-purple-800"><LogOut size={15} /> Sign out</button></aside><main className="p-5 md:ml-64 md:p-10">{children}</main></div>
}
