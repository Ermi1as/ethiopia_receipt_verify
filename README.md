# Receipt Verifier

Checks Ethiopian bank and wallet payment receipts against the bank's own record.

## Run
    npm install
    cp .env.example .env     # set SESSION_SECRET
    npm start                # http://localhost:3000
    npm test

## Deploy
- You need a Node host. GitHub Pages and other static hosting will NOT work.
- `DATA_DIR` must be on a persistent disk, or accounts and history are lost on restart.
- Use HTTPS. Run one instance (the database is a JSON file).
- For Telebirr and M-Pesa, host inside Ethiopia. For M-Pesa also run your own copy of
  the verification service (github.com/1RB/cheki) there and set `CHEKI_URL`.

## Verification service
Bank lookups use cheki (https://cheki.et), a free third-party open-source project.
It can change or go down. For real business use, self-host it.

## API
`POST /api/v1/verify` with header `x-api-key`:

    {"bank":"cbe","reference":"<link or number>","expectedAmount":500}

Extra fields: `accountNumber` (BOA, old CBE, Zemen) and `phoneNumber` (CBE Birr payer).
Release goods only when `verified` is `true`.
Statuses: verified, already_used, wrong_receiver, wrong_amount, not_found,
manual_check, unavailable, invalid_input. Always read `warnings` too.

## Approve a paid plan
    curl -X POST https://your-domain/api/admin/approve -H "x-admin-token: $ADMIN_TOKEN" \
      -H "Content-Type: application/json" -d '{"phone":"0911234567"}'

## Telegram bot (optional)
Set `BOT_TOKEN` and `WEBHOOK_SECRET`, then call Telegram's `setWebhook` with
`url=https://your-domain/telegram/webhook` and `secret_token=<WEBHOOK_SECRET>`.
Messages contain the API key, so use it only in private chats.

## Android
    npx cap add android
    APP_URL=https://your-domain npm run cap:sync
    npm run cap:open:android

## Not included
SMS phone verification, online payment for plans, PIN reset, screenshot/QR scanning.
The Amharic text should be checked by a native speaker.
