# Vii's Art Mail setup

## Supabase

1. Link the project and apply the migrations in order, including `supabase/migrations/009_security_hardening.sql`. The later migrations add the columns, delivery table, token expiry, and subscription rate limiting required by the current application.
2. Create the owner account in Supabase Auth.
3. Set that user's `app_metadata` to `{ "role": "admin" }` using the Supabase dashboard or a trusted server-side script. Never put the service-role key in the Next.js app.
4. Deploy the functions under `supabase/functions` and set the secrets listed in `.env.example`. If Supabase supports a custom domain for the project, set `PUBLIC_FUNCTIONS_URL` to that domain so the RFC one-click unsubscribe header also uses your sending domain.
5. Add the Resend webhook URL as `https://YOUR_PROJECT.supabase.co/functions/v1/resend-webhook` for delivery events, and set its signing secret as `RESEND_WEBHOOK_SIGNING_SECRET`.
6. Create the newsletter you want to send after confirmation, copy its UUID from the admin URL/database, and set the Edge Function secret `WELCOME_NEWSLETTER_ID` to that UUID. Leave it unset to disable the automatic welcome email.

## Site

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the site hosting environment. The publishable key is safe to expose because RLS protects the tables. The `SUPABASE_SERVICE_ROLE_KEY`, Resend key, and Google service account must only exist as Edge Function secrets.

The admin Downloads page documents the Google Cloud Storage setup. Use one bucket for images embedded in newsletter posts and another bucket for exclusive illustrations. Newsletter drafts accept image URLs from the images bucket; the download function provides a path-validated redirect and only allows the `images` or `downloads` bucket type.

## Routes

- `/newsletter` is the public double-opt-in signup page.
- `/newsletter/confirm` consumes confirmation links.
- `/download` keeps download links on the website domain before redirecting to a signed storage URL.
- `/admin` is the owner sign-in page.
- `/admin/subscribers` and `/admin/newsletters` are protected by Supabase Auth and database RLS.

When a subscriber confirms, `confirm-subscription` marks them active and sends the configured welcome newsletter to that address only. The newsletter can use `{{unsubscribe}}` for its unsubscribe link; a link is also appended automatically. `{{view_in_browser}}` is removed unless a browser-view URL is implemented for that newsletter.
