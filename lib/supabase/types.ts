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
  image_urls: string[]
  status: NewsletterStatus
  scheduled_for: string | null
  sent_at: string | null
  created_at: string
}
