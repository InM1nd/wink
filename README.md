# Wink — games for two (MVP)

Mobile web games for couples: one person creates a room and shows a QR code, the other scans it, and you play on two phones. There's also a single-phone mode.

Games: 🕵️ Spy at the Table · ⚡ Sync · 🎲 Bet on You · 🔥 Blind Wishes (18+) · 💰 Wish Auction (18+).

Hosting: **Vercel** (static site) + **Supabase Realtime** (connecting the two phones). There's no backend of its own: the phone that created the room acts as the host.

## Local development
```bash
npm install
cp .env.example .env   # add the Supabase URL and anon key (without them only single-phone mode works)
npm run dev            # http://localhost:5173, and http://<computer-IP>:5173 from a phone on the same Wi‑Fi
npm run check          # typecheck + build + offline test with two clients
```

## Deployment
### 1. Supabase (realtime connection)
1. Go to https://supabase.com → Sign in with GitHub → **New project** (free plan, any nearby region such as Frankfurt; you can generate the database password — it isn't needed).
2. Once the project is ready: **Project Settings → API** (or the **Connect** button) → copy the **Project URL** and the **anon public** key (newer projects may call it the **publishable key**, `sb_publishable_…` — that works too).
3. Realtime is on by default and no tables are needed. Just check that **Realtime → Settings** does not have "Allow only private channels" turned on (it's off by default).

### 2. Vercel (site)
1. Push the repository to GitHub.
2. https://vercel.com → **Add New… → Project** → import the repository. The framework is detected as Vite (`vercel.json` is already set up, so `/r/CODE` works).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon / publishable key
4. **Deploy**. If you added the variables after the first deploy, run **Redeploy**: Vite bakes them in at build time.

Free Supabase limits: the project is paused after ~7 days of inactivity (unpause it with a button in the dashboard), and there are limits on concurrent connections and messages per month — plenty for testing.

Spec: [design/SPEC.md](design/SPEC.md). Rules for AI agents: [AGENTS.md](AGENTS.md).
