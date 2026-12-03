// Hootdini AI proxy for Vercel.
// The game (index.html) POSTs { prompt, tier } here; this function calls the
// Claude API with YOUR key, which stays on the server (never sent to players).

const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5"; // cheapest, fast
const MAX_TOKENS = 400;          // Hoot's replies are short JSON; caps cost per call
const MAX_PROMPT_CHARS = 16000;  // game prompts are well under this
const PER_MIN = Number(process.env.RATE_PER_MIN || 40);   // per player IP, per minute
const PER_DAY = Number(process.env.DAILY_CAP || 3000);    // whole site, per server instance

// Only the game's own three prompts are allowed through, so the endpoint
// can't be used as a free general-purpose Claude proxy.
const ALLOWED = [/^You are HOOT\b/, /^You turn a player's yes\/no question into a short clue/];

const hits = new Map();
let day = "", dayCount = 0;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const key = process.env.ANTHROPIC_API_KEY;

  if (req.method === "GET") return res.status(key ? 200 : 503).json({ ok: !!key });
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!key) return res.status(503).json({ error: "ANTHROPIC_API_KEY is not set" });

  // Same-site only
  const origin = req.headers.origin;
  if (origin) { try { if (new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "forbidden" }); } catch { return res.status(403).json({ error: "forbidden" }); } }

  // Rate limits (best effort: counters live per server instance)
  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "?";
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= PER_MIN) return res.status(429).json({ error: "slow down" });
  recent.push(now); hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; dayCount = 0; }
  if (++dayCount > PER_DAY) return res.status(429).json({ error: "daily limit reached" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const prompt = body && typeof body.prompt === "string" ? body.prompt : "";
  if (!prompt || prompt.length > MAX_PROMPT_CHARS || !ALLOWED.some(r => r.test(prompt)))
    return res.status(400).json({ error: "bad prompt" });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, messages: [{ role: "user", content: prompt }] }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Claude API error", r.status, data && data.error);
      return res.status(502).json({ error: "upstream " + r.status });
    }
    const text = (data.content || []).filter(c => c.type === "text").map(c => c.text).join("");
    return res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "upstream failed" });
  }
}
