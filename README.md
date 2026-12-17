# Receipt Verifier (GitHub Pages Ready)

Clean, static-ready Receipt Verifier web app for Ethiopian payment providers (Telebirr, CBE, Awash Bank, BOA, M-Pesa, Ebirr).

## Features
- Works immediately on **GitHub Pages** with no server required.
- Extracts reference codes, official receipt URLs, and amounts from pasted SMS text or links.
- Validates reference format and compares detected amount against expected ETB amount.
- Opens official receipt links directly (with an optional auto-open toggle).
- Saves recent checks in `localStorage`.
- Optional **Settings** menu (`☰`) to connect a Cloudflare Worker / backend proxy URL (`worker.js` included) if you want server-side fetching.

## Deploy to GitHub Pages
1. Upload all files from this folder to the root of your GitHub repository (replacing duplicate files like `index (4).html`, `config (2).js`, `worker (2).js`).
2. In GitHub: **Settings → Pages → Branch: `main` / `/ (root)` → Save**.
