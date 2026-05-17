# ZoomInfo Prospecting Tool

Guided, semi-automated outreach. Search a company → pull finance decision-makers
from ZoomInfo → draft a personalized email or LinkedIn message with Claude →
send via Outlook (or copy/paste into LinkedIn).

## Stack

- **Next.js 15** (App Router) + **TypeScript** + React 19
- **ZoomInfo Enterprise API** (PKI-authenticated, server-side)
- **Anthropic Claude** for personalized drafting (`@anthropic-ai/sdk`)
- **Microsoft Graph** for sending email from the user's real Outlook mailbox
- **iron-session** for encrypted OAuth-token cookies

## Quick start — dry run (no credentials needed)

Try the full UI flow with mocked ZoomInfo data and mocked email sending:

```bash
npm install
npm run dev:dry
```

Then open <http://localhost:3000>. You'll see a yellow "Dry-run mode" banner.
Search for any company name (e.g. "north", "helix", "lumen") and click through
the wizard. Pretend-sent emails are printed to the dev-server console.

If you also set `ANTHROPIC_API_KEY` in your shell, drafts will use the real
Claude model; otherwise you'll get a templated mock draft.

## Setup — real credentials

```bash
npm install
cp .env.example .env.local
# fill in the env vars (see below)
npm run dev
```

Then open <http://localhost:3000>.

### Required credentials

| Service     | What you need                                          | Where                                                          |
| ----------- | ------------------------------------------------------ | -------------------------------------------------------------- |
| ZoomInfo    | Username, Client ID, RSA private key (PKI)             | <https://api-docs.zoominfo.com/#authentication>                |
| Anthropic   | API key                                                | <https://console.anthropic.com/>                               |
| Microsoft   | App registration with `Mail.Send` + `offline_access`   | <https://entra.microsoft.com> → App registrations               |
| Session     | 32+ char random string (`openssl rand -base64 32`)     | local                                                          |

For the Microsoft app registration:

- Redirect URI (Web): `http://localhost:3000/api/auth/microsoft/callback`
- API permissions (delegated): `Mail.Send`, `User.Read`, `offline_access`
- Create a client secret and copy it into `MS_CLIENT_SECRET`

## How it works

1. `app/page.tsx` is a single-page wizard with three steps.
2. **Company search** calls `/api/companies/search` → `lib/zoominfo.ts#searchCompanies`.
3. **Contact lookup** calls `/api/contacts` with a `companyId` and an optional
   list of titles. Defaults target CFO / Controller / VP Finance / Director of Finance.
4. **Draft** calls `/api/generate`, which (a) enriches the company with description,
   recent news, and sales scoops, then (b) asks Claude to produce a draft as JSON.
5. **Send**:
   - For email — uses the OAuth token saved on the session to POST
     `/me/sendMail` against Microsoft Graph.
   - For LinkedIn — copies the message to the clipboard and opens the contact's
     LinkedIn profile in a new tab. (LinkedIn's API doesn't permit third-party
     apps to send messages or connection requests; manual paste is the
     ToS-compliant path.)

## Compliance notes

This tool is designed for **individual, researched outreach** — not bulk
extraction. Per ZoomInfo's terms, contact data must not be used for spam or
unsolicited bulk outreach, and you need a lawful basis (GDPR / CCPA /
CAN-SPAM) before contacting anyone. The UI is intentionally one-contact-at-
a-time and requires the user to confirm every send.

## Layout

```
app/
  page.tsx                       # main wizard UI
  layout.tsx, globals.css
  api/
    companies/search/route.ts    # ZoomInfo company search
    contacts/route.ts            # ZoomInfo contact search (filtered by title)
    generate/route.ts            # enrich + Claude draft
    send-email/route.ts          # Microsoft Graph sendMail
    auth/microsoft/{route,callback,status}/route.ts
lib/
  zoominfo.ts                    # PKI auth + REST wrappers
  claude.ts                      # outreach prompt + Anthropic call
  graph.ts                       # MS OAuth + sendMail
  session.ts                     # iron-session config
```

## Scripts

- `npm run dev` — local dev server
- `npm run build` / `npm start` — production
- `npm run typecheck` — `tsc --noEmit`
