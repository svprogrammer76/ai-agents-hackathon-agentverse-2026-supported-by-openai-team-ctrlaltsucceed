# Brightside — Certificate Studio prototype

A playful certificate creation and verification prototype for PS-01. Issuers create and manage awards in an account-based studio; recipients and verifiers use public certificate and verification links without signing up.

## Run locally

Requires Node.js 20 or newer. No package install is needed.

```powershell
node server.mjs
```

Open [http://localhost:3000](http://localhost:3000). The server binds to `127.0.0.1` for local use. If the port is busy, stop the other local server with `Ctrl+C` or set a different PowerShell port before starting.

## Accounts and local data

- Create an **Issuer** account from the sign-up page. Role is fixed to Issuer in this prototype.
- Passwords are salted and hashed; local users and sessions live in ignored files under `data/`.
- Certificates are stored in `data/certificates.json`. New certificates are tied to the signed-in issuer; issuers can only manage/revoke their own.
- Recipients open `/?certificate=CERTIFICATE_ID`; verifiers can open `/?verify=CERTIFICATE_ID`. Neither needs an account.
- Company logo, signature image/name, and issuer style guide are saved in the issuer profile and snapshotted onto certificates.

This local JSON store is prototype persistence, not a production identity/database system. Do not expose this server publicly. Production needs a managed database, real authentication/authorization, rate limits, secure deployment settings, and a proper QR encoder.

## Connect the OpenAI API

Copy `.env.example` to `.env.local`, then add your own project key and choose models enabled for that project:

```env
OPENAI_API_KEY=your-key-here
OPENAI_MODEL=gpt-6.2-sol
OPENAI_IMAGE_MODEL=gpt-image-2
```

Restart the server after changing environment variables. The browser never receives the key. Without a key, AI drafting uses a clearly labeled local demo fallback; generated artwork, translation, and photo reading require live API access.

## Prototype features

- Guided certificate creation with live preview and eight presets that change composition, background, framing, motifs, and typography—not just color.
- An issuer-facing AI theme designer: describe a brand or visual direction, review the proposed full theme, apply it to the live preview, and save it to the issuer's custom theme shelf. Generated theme structure is constrained to app-owned design options.
- Company logo and signature on certificates; certificate ID and issue date are printed in the certificate layout.
- Shareable certificate pages and direct public verification pages with Verified, Revoked, and Not found outcomes.
- Issuer sign-up/login, profile menu, company settings, private local data, and revoke controls for certificates the issuer owns.
- Optional AI-generated badge artwork is a separate action on an issued certificate; it is not bundled with AI theme design or wording generation. Translation and photo field extraction are also separate AI actions, with deterministic record matching.

See [plan.md](plan.md) for the full product roadmap and implementation progress.
