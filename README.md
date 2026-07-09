# Souline by Ana

Recovered static source for the live Netlify site at <https://soulinebyana.com>.

## Recovery Notes

- The GitHub repository was empty when this recovery started.
- Netlify project `souline` is live and accessible in the connected account.
- The current production deploy is a drop/API deploy from June 1, 2026, not a Git-backed deploy.
- Netlify reports a protected source zip and 10 deployed functions, but the source zip requires authenticated Netlify API access that was not exposed to this workspace.
- `index.html` and the files in `assets/` were recovered from the public deployed website.
- Files in `netlify/functions/` are compatibility shims based on the public frontend contract. They are not the original production function source.

## What Is Included

- Single-page public website and dashboard UI in `index.html`
- Public image assets referenced by the website
- Netlify configuration for static hosting and functions
- Demo-safe function shims for:
  - consultation availability and booking
  - Brand Soul Kit account/database fallback behavior
  - local brand-purpose generation
  - welcome-email no-op

## Local Development

```bash
npm install
npx netlify dev
```

The dashboard can still work locally through the browser's local storage fallback. To restore production account storage, email, calendar, and AI behavior, replace the shim functions with the original Netlify source or wire them to Supabase, email, calendar, and OpenAI credentials.
