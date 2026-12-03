# Hootdini on Vercel

```
hootdini-vercel/
├── index.html        ← put the game here (see step 1)
├── api/sample.js     ← server function: calls Claude with your API key
├── package.json
├── .env.example      ← names of the settings (no real key in here)
└── .gitignore        ← keeps .env files out of git
```

## 1. Add the game
In Claude, open the Hootdini artifact → arrow next to **Copy** → **Download as HTML**.
Rename the file to `index.html` and replace the placeholder `index.html` in this folder.
(The game already knows to use `/api/sample` when it isn't running inside Claude.)

## 2. Deploy
**Option A – GitHub:** push this folder to a GitHub repo → vercel.com → Add New → Project → import the repo → Deploy (no build settings needed).
**Option B – CLI:** in this folder run `npx vercel` and follow the prompts, then `npx vercel --prod`.

## 3. Add your API key
Vercel → your project → **Settings → Environment Variables**
- `ANTHROPIC_API_KEY` = your key from console.anthropic.com (Production + Preview)

Then **Deployments → ⋯ → Redeploy** so the key is picked up.
Check it: open `https://YOUR-SITE.vercel.app/api/sample` → should show `{"ok":true}`.

Optional settings: `ANTHROPIC_MODEL` (default `claude-haiku-5-5`), `RATE_PER_MIN` (default 40 per player), `DAILY_CAP` (default 3000 calls/day per server instance).

## Keeping the $5 safe
- The key only lives in Vercel's settings — players never see it. Never put it in `index.html` or commit it.
- The function only accepts Hootdini's own prompts, from your own site, with short replies (400 tokens max) and per-player rate limits.
- In the Anthropic Console, keep **auto-reload off**, so the most you can ever spend is the credit you loaded. You can watch usage there too.
- If the credit runs out, the game shows its normal "Hoot is offline" message instead of breaking.
