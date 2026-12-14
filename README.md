# Ethiopian Receipt & Bank Verification API Portal

## Run Locally
1. Install dependencies: `npm install`
2. Create a `.env` file (optional):
   - `PORT=3000`
   - `BIRRVERIFY_API_KEY=your_key` or `VERIFY_ET_API_KEY=your_key`
3. Start the server: `npm start`
4. Open `http://localhost:3000`, register, verify your account, generate a `fyd_live_...` API key, and call `POST /api/v1/verify`.

## Hosting Note
- Static HTML/CSS/JS alone on GitHub Pages cannot run `server.js` or store secret upstream keys. Host `server.js` on a Node/container host (such as Render, Koyeb, Railway, or a VPS) and connect `supabase_schema.sql` to Supabase Postgres for persistent storage.
