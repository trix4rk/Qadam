# Qadam — Operations, Monitoring & Rollback Runbook (Activities 8–10)

## 1. Free Uptime Monitoring (2 minutes)
1. Sign up free at [uptimerobot.com](https://uptimerobot.com) or [betterstack.com](https://betterstack.com).
2. Add an **HTTP(s) Monitor** pointing to:
   ```
   https://YOUR_VERCEL_DOMAIN/api/health
   ```
3. Check interval: **5 minutes** · Alert channel: your email (or phone push).

## 2. Error Monitoring (Optional — Sentry Free Tier)
- Create a free project at [sentry.io](https://sentry.io) (Platform: **React**).
- Add `VITE_SENTRY_DSN` in Vercel when you want automatic phone crash reports.

## 3. Maintenance Mode (Kill-Switch Banner)
- If you ever need to pause edits/sync during a database migration:
  - Go to **Vercel → Settings → Environment Variables (`Config`)**
  - Add `VITE_MAINTENANCE_MSG` = `Planned maintenance — your saved data is safe.`
  - Redeploy. Remove the variable when done.

## 4. 1-Click Emergency Rollback (Vercel)
1. Open **Vercel → `qadam` → Deployments**.
2. Find the last known-good deployment.
3. Click **`...` → Instant Rollback**.

## 5. Backups & Test Restore
- **User backups:** `Settings → Backup → Download backup` (JSON).
- **Supabase Pro:** Enable **Daily Backups** (7-day retention) once you move off the Free plan.
- **Test restore (once):** Export a JSON backup from Production → import it into a test account and verify goals, streaks, and money entries match.

## 6. Ongoing Care Routine
- **Monthly (5 min):**
  - Check UptimeRobot status & `Settings → App care` recent errors.
  - Review Supabase free-tier activity (note: free projects pause after 7 days of zero traffic).
  - Run `npm --prefix react audit` for dependency security patches.
- **Seasonal / Annual (Qadam-specific):**
  - Before **1 January** (new plan year) and **Ramazan / Eid** (moon-sighting dates + international DST shifts), run a 10-minute verification pass.
- **Support Playbook:**
  - *Streak broke on travel/sick day:* Use **Tight day** or add a **Travel** special day (past streaks stay protected).
  - *Masjid prayer time differs:* Adjust minutes in `Settings → Step 6 (Match your local masjid)`.
  - *Forgot login email:* Search your inbox for `"Qadam"` or `"Supabase"`.
