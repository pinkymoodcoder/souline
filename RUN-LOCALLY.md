# Run Souline locally

The dashboard uses real-browser effects (glass blur, the SL pattern, shadows),
so open it through a small local web server rather than double-clicking the HTML.

## Easiest — use the launcher
- **macOS:** double-click `start-local.command`
  (first time: right-click → Open, to get past Gatekeeper).
- **Windows:** double-click `start-local.bat`.
- **Linux/macOS terminal:** `./start-local.sh`

Your browser opens at **http://localhost:8000** automatically. Leave the window
open while you browse; press Ctrl+C (or close it) to stop.

## Or run one command yourself
From this folder:

```bash
# Python 3 (already on most Macs/Linux)
python3 -m http.server 8000

# or Node
npx serve .
```

Then visit the address it prints (usually http://localhost:8000).

## Logging in
Account, save, and unlock work on-device automatically when the backend isn't
running, so you can click through the whole experience locally. Just sign up with
any email/password and you're in.

## Want the REAL backend (Supabase accounts + AI generation)?
Those live in Netlify Functions. To run them locally you need the Netlify CLI and
your environment variables set:

```bash
npm install -g netlify-cli
netlify dev
```

This serves the site AND the functions together (usually on http://localhost:8888).
Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and any payment keys in a `.env` file or
your Netlify site settings first.
