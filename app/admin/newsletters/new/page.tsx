'use client'

import { FormEvent, useState, type Dispatch, type SetStateAction } from 'react'
import Link from 'next/link'
import { AdminShell } from '../../AdminShell'
import { supabase } from '@/lib/supabase/client'

function plainTextFromHtml(html: string) {
  return html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function imageSourcesFromHtml(html: string) {
  const sources = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1])
  return [...new Set(sources.filter((source) => /(?:canva-cdn\.email|gcs:\/\/(?:images|downloads)\/|\/images\/|\.(?:png|jpe?g|gif|webp)(?:[?#]|$))/i.test(source)))]
}

type StorageBucket = 'images' | 'downloads'
type ImageReplacement = { path: string; bucket: StorageBucket }
type ReplacementSetter = Dispatch<SetStateAction<Record<string, ImageReplacement>>>

function storageUrl(value: string, bucket: StorageBucket = 'images') {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `gcs://${bucket}/${trimmed.replace(/^\/+/, '')}`
}

function applyImageReplacements(html: string, replacements: Record<string, ImageReplacement>) {
  const replaced = Object.entries(replacements).reduce((result, [source, replacement]) => replacement.path ? result.split(source).join(storageUrl(replacement.path, replacement.bucket)) : result, html)
  return replaced.replace(/gcs:\/\/(images|downloads)\/([^\s"'<>]+)/gi, (_, bucket: StorageBucket, path: string) => storageUrl(path, bucket))
}

function imageUrlsFromHtml(html: string) {
  return imageSourcesFromHtml(html).map((source) => storageUrl(source)).filter((source) => /^https?:\/\//i.test(source))
}

function ImageReplacements({ sources, replacements, setReplacements }: { sources: string[]; replacements: Record<string, ImageReplacement>; setReplacements: ReplacementSetter }) {
  if (!sources.length) return null
  return <div className="rounded-2xl border border-pink-100 bg-white p-6"><h2 className="text-sm font-medium">Image replacements</h2><p className="mt-1 text-xs text-purple-500">Upload files to Google Storage first, then choose a bucket and enter the object path.</p><div className="mt-4 space-y-4">{sources.map((source) => { const replacement = replacements[source] ?? { path: '', bucket: 'images' as StorageBucket }; return <div key={source} className="rounded-xl border border-purple-100 p-3"><p className="truncate text-xs text-purple-500" title={source}>Source: {source}</p><div className="mt-2 flex gap-2"><select value={replacement.bucket} onChange={(event) => setReplacements((current) => ({ ...current, [source]: { ...replacement, bucket: event.target.value as StorageBucket } }))} className="rounded-xl border border-purple-100 bg-white px-3 py-3 text-sm"><option value="images">Newsletter image</option><option value="downloads">Exclusive download</option></select><input value={replacement.path} onChange={(event) => setReplacements((current) => ({ ...current, [source]: { ...replacement, path: event.target.value } }))} placeholder="folder/file.png" className="min-w-0 flex-1 rounded-xl border border-purple-100 px-3 py-3 text-sm outline-none" /></div></div> })}</div></div>
}

export default function NewNewsletterPage() {
  const [subject, setSubject] = useState('')
  const [preview, setPreview] = useState('')
  const [html, setHtml] = useState('')
  const [replacements, setReplacements] = useState<Record<string, ImageReplacement>>({})
  const [message, setMessage] = useState('')

  async function save(event: FormEvent) {
    event.preventDefault()
    setMessage('Saving...')
    const finalHtml = applyImageReplacements(html, replacements)
    const imageUrls = [...new Set(imageUrlsFromHtml(finalHtml))]
    const { error } = await supabase!.from('newsletters').insert({ title: subject.trim(), subject: subject.trim(), content_html: finalHtml, preview_text: preview.trim() || null, body_html: finalHtml, body_html_source: html, body_markdown: plainTextFromHtml(finalHtml), image_urls: imageUrls, image_replacements: replacements })
    setMessage(error?.message ?? 'Saved as a draft.')
    if (!error) { setSubject(''); setPreview(''); setHtml(''); setReplacements({}) }
  }

  const imageSources = imageSourcesFromHtml(html)
  const previewHtml = applyImageReplacements(html, replacements)
  return <AdminShell><div className="mb-8"><Link href="/admin/newsletters" className="text-sm text-blue-600 hover:underline">← Back to newsletters</Link><h1 className="mt-4 text-4xl font-light">Create an email letter</h1><p className="mt-2 max-w-2xl text-purple-600">Paste Canva HTML, then choose the bucket and object path for each image or download link.</p></div><form onSubmit={save} className="space-y-5"><div className="rounded-2xl border border-pink-100 bg-white p-6"><label className="block text-sm font-medium">Subject<input required value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-2 w-full rounded-xl border border-purple-100 px-4 py-3 outline-none focus:border-purple-400" /></label><label className="mt-5 block text-sm font-medium">Inbox preview text<input value={preview} onChange={(event) => setPreview(event.target.value)} placeholder="A short line shown beside the subject" className="mt-2 w-full rounded-xl border border-purple-100 px-4 py-3 outline-none focus:border-purple-400" /></label></div><div className="grid gap-6 xl:grid-cols-2"><label className="block rounded-2xl border border-pink-100 bg-white p-6 text-sm font-medium">Canva email HTML<textarea required rows={24} value={html} onChange={(event) => setHtml(event.target.value)} placeholder="Paste the complete HTML exported from Canva here..." className="mt-3 w-full rounded-xl border border-purple-100 px-4 py-3 font-mono text-xs leading-5 outline-none focus:border-purple-400" /><span className="mt-2 block text-xs font-normal text-purple-400">References in both src and href are detected.</span></label><div className="rounded-2xl border border-pink-100 bg-white p-6"><p className="text-sm font-medium">Live email preview</p><div className="mt-3 overflow-hidden rounded-xl border border-purple-100 bg-white"><iframe title="Live newsletter preview" srcDoc={previewHtml || '<p style="font-family:sans-serif;padding:24px;color:#6b5b95">Your pasted email will appear here.</p>'} sandbox="" className="h-[680px] w-full" /></div></div></div><ImageReplacements sources={imageSources} replacements={replacements} setReplacements={setReplacements} /><div className="flex items-center gap-4"><button type="submit" className="rounded-xl bg-purple-500 px-6 py-3 text-sm font-medium text-white hover:bg-purple-600">Save draft</button><p className="text-sm text-purple-600" aria-live="polite">{message}</p></div></form></AdminShell>
}
