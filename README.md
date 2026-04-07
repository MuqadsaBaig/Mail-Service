# Mail Service

This is a small, standalone NestJS mail backend used by the main API to send emails via nodemailer.

## Run

1. Copy `.env.example` to `.env` and fill in values.
2. Install dependencies in this folder.
3. Build and start the service:

```bash
npm install
npm run build
npm start
```

For local development with TypeScript:

```bash
npm run dev
```

## Endpoint

- `POST /send`
- `POST /send-screening` (legacy: `/mail-backend/send-screening-mail`)
- `POST /send-expert-email` (legacy: `/mail/send-expert-email`)

Headers:

- `Authorization: Bearer <MAIL_BACKEND_TOKEN>` (if configured)
- `Content-Type: application/json`

Body:

```json
{
  "toEmail": "expert@example.com",
  "fromEmail": "owner@example.com",
  "fromName": "Owner Name",
  "subject": "Subject",
  "text": "Plain text body",
  "html": "<p>HTML body</p>",
  "replyTo": "Owner Name <owner@example.com>"
}
```
