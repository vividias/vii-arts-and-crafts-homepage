export type SubscriberStatus = 'pending' | 'active' | 'unsubscribed'
export type NewsletterStatus = 'draft' | 'sending' | 'sent'

export type Subscriber = {
  id: string
  email: string
  status: SubscriberStatus
  confirmed_at: string | null
  created_at: string
  unsubscribed_at: string | null
}

export type Newsletter = {
  id: string
  subject: string
  preview_text: string | null
  body_markdown: string
  body_html: string | null
  body_html_source: string | null
  image_replacements: Record<string, { path: string; bucket: 'images' | 'downloads' }>
  image_urls: string[]
  status: NewsletterStatus
  scheduled_for: string | null
  sent_at: string | null
  created_at: string
}
