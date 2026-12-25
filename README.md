# Qadam — React Preview (Vercel Ready)

This Vite + React project wraps the latest approved preview from `../UI-UX/TheAppPreview.html` so you can deploy and test on Vercel with zero friction.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this repo (or just this `react/` folder) to GitHub.
2. In Vercel, click **Add New → Project** and select the repo.
3. Set **Root Directory** to `05_app/react` (or `react` if `05_app` is the repo root).
4. Vercel auto-detects **Vite** using `vercel.json` — click **Deploy**.

### Syncing Future Changes
Whenever `../UI-UX/TheAppPreview.html` is updated, re-run the extractor or ask to sync `src/qadam.css` and `src/qadamEngine.js`.
