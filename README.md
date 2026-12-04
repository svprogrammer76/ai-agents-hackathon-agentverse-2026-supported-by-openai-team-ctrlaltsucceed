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

Local development uses JSON files. Hosted deployments use Supabase Postgres for accounts, sessions, and certificates; the hosted server fails to start if the required Supabase settings are missing, preventing accidental writes to Render's temporary filesystem. This remains a hackathon prototype: password/session handling is app-managed rather than Supabase Auth, and production use would need security review, rate limits, monitoring, and proper asset storage.

## Deploy a free demo on Render + Supabase

The repository includes a free Render Blueprint and a Supabase schema. Render hosts the Node server; Supabase holds accounts, sessions, and certificate records so they survive Render's sleep/redeploy cycle. In Supabase Free, projects can pause after a week of inactivity; resume the project from its dashboard if that happens. Render's free web service spins down after 15 minutes without inbound traffic and can take about a minute to wake.

1. Create a Supabase project on the free plan. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql) once.
2. In Supabase **Project Settings → API**, copy the project URL and the `service_role` key. Treat the service role key as a server secret; never put it in frontend code, Git, or a public issue.
3. Push the repository, including `render.yaml`, to GitHub. In Render choose **New → Blueprint**, connect the repository, and review the service.
4. When Render requests the Blueprint's secret values, set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `OPENAI_API_KEY` directly in Render. Do not add them to `render.yaml` or commit `.env.local`.
5. Deploy and open the generated `onrender.com` URL. Check issuer signup/login, issue/revoke, public certificate/verification links, and persistence after a restart.

The free tiers have capacity and availability limits. Render sleeps after inactivity, while Supabase Free may pause an inactive project; neither is intended for a production certificate service. Check current [Render free service limits](https://render.com/docs/free), [Supabase pricing and quotas](https://supabase.com/pricing), and [Supabase pause behavior](https://supabase.com/docs/guides/platform/free-project-pausing).

## Connect the OpenAI API

Copy `.env.example` to `.env.local`, then add your own project key and choose models enabled for that project. For local work, Supabase is optional and the app uses JSON files unless both Supabase variables are present. Production requires both values:

```env
OPENAI_API_KEY=your-key-here
OPENAI_MODEL=gpt-6.2-sol
OPENAI_IMAGE_MODEL=gpt-image-2
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
```

Restart the server after changing environment variables. Keep both API keys server-side; the browser never receives them. Without an OpenAI key, AI drafting uses a clearly labeled local demo fallback; generated artwork, translation, and photo reading require live API access.

## Prototype features

- Guided certificate creation with live preview and eight presets that change composition, background, framing, motifs, and typography—not just color.
- An issuer-facing AI theme designer: describe a brand or visual direction, review the proposed full theme, apply it to the live preview, and save it to the issuer's custom theme shelf. Generated theme structure is constrained to app-owned design options.
- Company logo and signature on certificates; certificate ID and issue date are printed in the certificate layout.
- Shareable certificate pages and direct public verification pages with Verified, Revoked, and Not found outcomes.
- Issuer sign-up/login, profile menu, company settings, private local data, and revoke controls for certificates the issuer owns.
- Optional AI-generated badge artwork is a separate action on an issued certificate; it is not bundled with AI theme design or wording generation. Translation and photo field extraction are also separate AI actions, with deterministic record matching.

See [plan.md](plan.md) for the full product roadmap and implementation progress.
