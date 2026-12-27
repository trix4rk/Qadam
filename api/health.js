// Vercel Serverless Function: /api/health
// Point UptimeRobot / BetterStack at https://YOUR_DOMAIN/api/health
export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    app: "Qadam",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
}
