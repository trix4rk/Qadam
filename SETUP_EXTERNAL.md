# Qadam — External Services Setup (Web Push & Google Calendar OAuth)

> **Security note:** Never commit private keys or OAuth client secrets to Git. Only public keys (`VITE_*`) go in Vercel **Config**.

---

## 1. Background Web Push (When App Is Closed)

1. **In Vercel → Settings → Environment Variables (`Config`):**
   - `VITE_PUBLIC_VAPID_KEY` = *(your generated VAPID Public Key)*
2. **In Terminal (Supabase CLI — one-time):**
   ```bash
   npx supabase login
   npx supabase link --project-ref lycogznraizzjyhiyxsl
   npx supabase secrets set VAPID_PUBLIC_KEY="YOUR_PUBLIC_KEY" VAPID_PRIVATE_KEY="YOUR_PRIVATE_KEY" VAPID_SUBJECT="mailto:support@yourdomain.com"
   npx supabase functions deploy send-push
   npx supabase functions deploy delete-account
   ```
3. **Redeploy Vercel** so `VITE_PUBLIC_VAPID_KEY` is baked into the frontend bundle.
4. **On iPhone:** Open Qadam from your **Home Screen PWA**, go to **Settings → Notifications → Enable push alerts**.

---

## 2. Live Two-Way Google Calendar OAuth

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create project **`Qadam`**.
2. Go to **APIs & Services → Library** → enable **Google Calendar API**.
3. Go to **OAuth consent screen**:
   - User type: **External**
   - App name: `Qadam`
   - Privacy Policy URL: `https://YOUR_DOMAIN/privacy`
   - Terms URL: `https://YOUR_DOMAIN/terms`
   - Scope: `https://www.googleapis.com/auth/calendar.events`
4. Go to **Credentials → Create Credentials → OAuth client ID → Web application**:
   - Add Authorized redirect URI: `https://YOUR_DOMAIN/gcal-callback`
   - Copy **Client ID** and **Client Secret**.
5. **Save secrets in Supabase:**
   ```bash
   npx supabase secrets set GOOGLE_CLIENT_ID="YOUR_CLIENT_ID" GOOGLE_CLIENT_SECRET="YOUR_CLIENT_SECRET"
   npx supabase functions deploy gcal-sync
   ```
6. **Before opening past 100 users:** Submit the OAuth Consent Screen for **Google Verification** (allow **4–6 weeks**; record an unlisted YouTube demo video clearly showing the browser URL bar + consent screen + Calendar event creation).
