# Certificate Agent — Project Plan

**Selected problem statement:** PS-01 — The Certificate Agent: Animated Achievement & Verification System  
**Team:** Ctrl+Alt+Succeed  
**Status:** Version 1 ready; Render demo deployment prepared, awaiting cost approval and deploy setup.
**Last updated:** 2026-12-05

## 1. Product direction

Build a small, polished system that helps an organization issue achievement certificates and lets recipients or third parties verify that a certificate is authentic. Make the achievement feel celebratory through animation while keeping the certificate details and verification result clear and trustworthy.

### Problem to solve

Certificates are often static files that are easy to lose, difficult to verify, and visually disconnected from the achievement. Issuers need a straightforward way to create and share them; recipients and viewers need a fast way to check whether one is genuine.

### Intended users

- **Issuer/admin:** creates and issues an achievement certificate.
- **Recipient:** views and shares their certificate.
- **Verifier:** opens a public link or scans a QR code to check authenticity.

## 2. Hackathon MVP

Deliver one end-to-end demonstration:

1. An issuer enters recipient name, achievement, issuer, and issue date.
2. The system creates a unique certificate ID and a public verification URL.
3. The recipient sees an animated certificate reveal and can copy/share its link.
4. A verifier opens the URL (or enters the certificate ID) and sees a clear valid/invalid result plus the certificate's key details.
5. The demo includes an invalid or revoked example so the verification flow is meaningful.

### Out of scope for the first demo

- Blockchain or public-ledger anchoring.
- Complex organization onboarding, billing, or role management.
- Bulk imports, integrations with learning platforms, and multi-language support.
- Treating animation or a decorative QR code as proof of authenticity.

## 3. Main user journeys

### Issue and celebrate

Issuer completes a short form → reviews certificate details → issues certificate → recipient-facing page presents a brief, accessible reveal animation → recipient copies the share link or downloads/prints a certificate if time permits.

### Verify

Verifier scans the QR code or opens the share URL → application looks up the certificate record → displays **Verified**, **Revoked**, or **Not found** → shows matching public details (recipient, achievement, issuer, issue date, and ID) so the viewer can compare them with the presented certificate.

## 4. Proposed experience and interface

### Experience direction: a celebration atelier

Make the product feel like a playful, polished **achievement studio**: part creative workshop, part premium keepsake reveal. The experience should feel delightful to make and share, while the certificate and verification results remain credible and easy to read. Aim for a distinctive identity rather than a generic admin dashboard.

- **Visual character:** warm, bright, and confident; soft paper-like surfaces, carefully used color, small celebratory motifs, and a precise layout grid. Cute accents should add personality without making the certificate look childish or the verification page look less trustworthy.
- **Typography:** pair a friendly rounded display face for headings with a highly readable sans-serif for forms and details; use a more ceremonial face for the recipient's name on the certificate if the pairing remains legible. Confirm font licensing and loading performance during implementation.
- **Signature visual:** develop a small “spark/seal” motif that can act as the brand mark and a friendly guide through the creation flow. Keep it illustrative and lightweight; avoid a large dashboard mascot or decorative clutter.
- **Motion language:** give each interaction a reason to move. Use a tactile stamp/ink moment when a draft is issued, a brief bespoke certificate reveal with a soft light sweep and celebratory spark, and crisp feedback for copied links, completed steps, and verification status. Keep motion short, intentional, and skippable; no endless bounce or animation blocking content.
- **Personalization:** let the AI suggest certificate copy and a bounded visual mood (from a small designed palette, such as radiant, calm, or bold). The interface maps the selected mood to prebuilt visual treatments; the model never generates executable graphics or styles.

### Core screens and interactions

- **Welcome / demo:** set the tone with an animated hero certificate, a sample verification, and clear “Create an achievement” and “Verify a certificate” actions.
- **Creation studio:** use a guided, low-friction sequence rather than a long form. Show progress, preserve entered data, and provide a live certificate preview. Offer the AI writing assist only as an explicit action; make editing and accepting suggestions obvious.
- **Issuance moment:** review the final certificate, confirm issuance, then play a short reveal. Give the user immediate copy/share and QR actions, with a printable/download option as a stretch goal.
- **Recipient certificate:** make the achievement feel personal and shareable. Keep recipient, achievement, issuer, date, ID, and verification action prominent beneath the visual treatment.
- **Verification:** prioritize trust and comprehension. Show a clear text label for Verified, Revoked, or Not found, then the authoritative details and a next step. Keep this page calm and direct even when the rest of the product is playful.

### Current interaction standards

- Design mobile-first and responsive; make primary actions comfortable for touch and keep the complete flow usable with a keyboard.
- Use semantic structure, persistent visible focus, clear labels and validation, and text labels/icons in addition to color for status.
- Target WCAG 2.2 AA as the accessibility baseline. Honor `prefers-reduced-motion`, provide a calmer alternative to decorative motion, and never hide essential content behind an animation. WCAG 2.2 is the current W3C recommendation; MDN documents how reduced-motion preferences should shape animation behavior.
- Make loading, success, empty, unavailable, and error states feel designed rather than browser-default. Keep transitions quick and avoid delaying actions for decorative effects.
- Protect readability and performance: load only the fonts and visual assets the experience needs, and keep animation effects lightweight on mobile devices.

## 5. Data and verification model

Suggested certificate fields:

| Field | Purpose |
|---|---|
| `id` | Unpredictable public certificate identifier |
| `recipientName` | Publicly displayed recipient |
| `achievement` | Award or accomplishment |
| `issuerName` | Organization or person issuing it |
| `issuedAt` | Issue timestamp/date |
| `status` | `valid` or `revoked` |
| `createdAt` | Internal record timestamp |

For the hackathon demo, persist records using the simplest reliable store already supported by the chosen stack. If there is no established stack, start with a small backend and database rather than relying on client-editable certificate data. The QR code should encode the verification URL, which resolves against the stored record. Never put secrets or private data in the QR code.

## 6. Proposed technology choices (to confirm)

The repository began without application code or framework configuration. The first prototype uses a dependency-free Node.js server, browser ES modules, and a local JSON store so the team can run and iterate immediately. The production proposal remains a single deployable web app with managed persistence; confirm the final framework and database before production hardening.

| Layer | Proposal | Why it fits |
|---|---|---|
| Web app and API | Next.js with TypeScript | One codebase for the issue flow, certificate pages, verification route, and server-side endpoints. |
| Styling and interaction | Tailwind CSS plus CSS/Web Animations API | Quick visual iteration and lightweight, controllable reveal effects. Add a motion library only if the reveal needs it. |
| Persistence | Supabase Postgres | Durable certificate records and a path to issuer authentication without operating a database server. Keep service credentials server-side. |
| Agent capability | OpenAI Responses API, orchestrated with the OpenAI Agents SDK for TypeScript if the multi-step flow is retained | A guided copilot can clarify a brief, prepare a certificate package, and call narrowly scoped app tools. The issuer reviews and approves before issue. |
| QR and sharing | QR code containing the public verification URL; browser clipboard/share APIs | QR is a convenient pointer to the verifier, not a proof or a source of truth. |
| Deployment | Vercel or the team’s available hackathon host | Fits a small Next.js app; decide based on existing accounts and judging/demo constraints. |

**Prototype implementation:** Node.js built-in HTTP/fetch APIs, plain HTML/CSS/JavaScript modules, and a local JSON certificate store. No package installation is required. This is intentionally a demo architecture, not the planned production data/auth architecture.

**Recommended AI product:** a friendly **Certificate Experience Agent** that turns rough recognition notes into a complete, issuer-reviewed certificate experience. It asks only useful follow-up questions, writes a fact-grounded citation, proposes a recipient-facing note, and selects a visual direction from the product's curated themes and motion presets. It should feel like a creative partner in the studio, not an unbounded chatbot.

Use the Responses API for model requests. The prototype calls it directly for a focused draft/translation/extraction action. Adopt the OpenAI Agents SDK for TypeScript if the next iteration adds a persistent, multi-turn conversational tool loop; its runtime supports tool orchestration, guardrails, approval points, and traces. Start with one coordinator and only add focused specialists if they make the workflow clearer. Keep the model name configurable based on the team's actual API access, latency, and cost.

Request structured outputs for certificate copy, language, and approved theme/motion IDs. Validate all model output on the server. The issuer's approved content is what gets saved. Verification remains deterministic: the server looks up the saved record and reports its stored status. Never ask a model to decide whether an achievement was deserved, authenticate a certificate, invent achievement facts, or change certificate records.

**API key and cost handling:** the key is API access, not a special model or unlimited budget; use only capabilities enabled for the account and watch usage. Store the key only as a server-side environment variable such as `OPENAI_API_KEY`; never put it in browser code, a `NEXT_PUBLIC_` variable, source control, prompts, or logs. Add a placeholder to `.env.example`, keep the real local env file ignored by Git, and configure the secret in the deployment host's server environment. Set project spending/usage limits where available, limit input and output length, call the model only when the user requests help, set a sensible timeout and output-token cap, and show a useful fallback if the API is unavailable. Do not send unrelated personal information or raw evidence documents by default; only send the minimum fields needed for a task. The key is available to the team, but must not be copied into this plan or committed to the repository.

If the team needs a faster zero-setup demo, a local JSON store can be used temporarily, but the plan should retain a clear migration to a database before sharing a public deployment. Avoid introducing blockchain or a separate microservice unless a judging requirement specifically calls for it. Keep agent orchestration within the app server unless implementation constraints show a separate service is needed.

## 7. AI product strategy

### Prototype implementation status

- **Implemented:** issuer signup/login with fixed Issuer role, per-user local JSON accounts/sessions, profile menu, company profile, logo/signature uploads, certificate creation with live preview, eight compositionally distinct themes, AI-designed issuer-specific custom themes (apply/save), certificate ID/date on the artwork, share links, gallery, issuer-only revoke, and verification by ID.
- **OpenAI-ready (requires a server-side key and enabled models):** Responses API draft generation, text-free badge image generation, certificate-copy translation, and photo field extraction followed by deterministic record matching.
- **Demo fallback:** without an API key, draft generation returns a clearly labeled local preview so the main issue/share/verify journey remains demonstrable. The other AI-only actions explain that live configuration is required.
- **Prototype limits:** JSON-file persistence and prototype-grade local authentication; recipient/verifier are public guests; no managed database, production identity hardening, tenant deployment controls, QR encoder, or production rate limiting/monitoring. The local server binds to `127.0.0.1`; do not deploy this prototype as a public issuing service.

### Roles and access model

- **Issuer:** signs up for the fixed Issuer role; can create certificates, edit their issuer profile, view their own awards, and revoke only certificates they issued.
- **Recipient:** opens a shareable certificate page directly in a browser. No app account or signup is needed.
- **Verifier:** opens a direct verification URL or enters a certificate ID on the public verifier. No app account is needed.
- These are different experiences in one product: a protected issuer workspace and public certificate/verification pages. Recipient and verifier are visitor journeys, not account roles. The user role is set server-side at registration and is not editable in this prototype.

### High-value AI capabilities

| Capability | User value | AI responsibility | Trust boundary |
|---|---|---|---|
| Conversational achievement intake | Issuer can describe an accomplishment naturally instead of translating it into rigid form fields. | Extract a draft brief and ask focused questions about missing facts (who, what, why, date, issuer, evidence/outcome). | Never fill gaps with guesses. The issuer supplies or confirms every fact. |
| Achievement story studio | Makes certificates specific and emotionally resonant. | Draft a concise citation in a few selectable tones and a short personal note using only issuer-provided facts. | Show which supplied facts support the draft; issuer edits and approves before saving. |
| Custom certificate theme designer | Lets the issuer shape the certificate's entire visual direction to match their brand, event, or audience. | Convert a natural-language design brief into a structured theme: composition/layout, background, frame, motif, typography character, and palette. The issuer can preview, apply, and save it. | Only accept allowlisted design choices and validated hex palette values. Never run model-generated HTML/CSS/scripts. Clearly mark a no-key result as a demo concept. |
| Personalized badge artwork (wow/stretch) | Gives each achievement an optional decorative visual keepsake. | Separately generate text-free badge artwork from the chosen theme and a minimal achievement summary, only when the issuer explicitly requests it. | Keep names, certificate text, IDs, logos, signatures, and verification marks out of generated images. Issuer previews the artwork; cache it and enforce size/usage limits. This action is independent from theme design and certificate wording. |
| Verification by photo (stretch) | Lets someone check a printed or legacy certificate without manually typing every field. | Use vision to extract printed fields and return uncertain fields for user correction. | The backend matches extracted fields and ID to the authoritative record. Only the backend returns Verified/Revoked/Not found; an AI visual impression is never proof. |
| Certificate translation (stretch) | Helps recipients share the achievement in their preferred language. | Translate approved copy while preserving names, dates, IDs, and issuer terminology. | Keep the original as canonical, label translated text, and make status come from the same original record. |
| Issuer style guide (future) | Keeps awards consistent across a real organization's programs. | Use issuer-approved examples, templates, and terminology to guide new drafts. | Retrieve only that issuer's authorized material; never make public/private material visible across organizations. |

### Agent tools and permissions

- Read-only: load the current issuer's authorized style profile and list available design themes.
- Draft-only: save an AI-prepared certificate draft after server-side schema and content validation.
- Verification support: call a deterministic record lookup and field comparison; the agent may explain the returned result but cannot change its status.
- Explicit human action required: issue, revoke, publish, or change issuer settings. The agent can prepare or explain these actions but cannot execute them without a separate authenticated confirmation path.
- Every tool enforces authorization and input validation on the server. Never expose database credentials or a general-purpose database tool to the model.

### Industry-quality AI operations

- Version prompts, model configuration, output schemas, and design allowlists so changes can be reviewed and rolled back.
- Keep a small evaluation set of realistic issuer briefs and certificate images. Check factual grounding, structured-output validity, correct uncertainty handling, no unauthorized tool use, and correct deterministic verification status after prompt/model changes.
- Use trace IDs and operational metrics for latency, failures, token usage, and user acceptance/edit rates. Minimize or redact recipient details and achievement evidence from traces; review trace retention and privacy settings before enabling production tracing.
- Add retry limits, request timeouts, rate limits, graceful fallbacks, and duplicate-submit protection. Do not make the AI call a dependency for certificate lookup or status display.
- Give issuers a clear AI-assistance indicator, make generated copy editable, and keep a route to complete the task manually.

### Approved AI feature roadmap

All capabilities below are part of the intended product roadmap. Build order reflects dependencies and hackathon time; a later phase is deferred work, not a removed feature.

1. **Core experience:** conversational/guided intake, focused follow-up questions, fact-grounded citation and recipient note, curated visual/motion suggestions, issuer approval, and deterministic issue/verify flow.
2. **Personalized keepsake:** optional text-free badge artwork generated from the approved theme and minimal achievement summary. If image generation is unavailable or over budget, retain the curated design treatment and retry/generate only on explicit user action.
3. **Photo verification helper:** accept a photo of a printed certificate, extract candidate fields with vision, let the verifier correct uncertain fields, then compare against the database using deterministic matching.
4. **Accessible multilingual sharing:** translate approved certificate copy while preserving names, IDs, dates, and issuer terminology; original language and record remain canonical.
5. **Organization consistency:** issuer-specific style guides and approved examples to keep tone and designs consistent across programs, with strict tenant-level access controls.

For the hackathon demo, deliver the core end-to-end path first and include at least one memorable AI visual moment if account access, latency, and budget allow. Keep the other approved capabilities explicitly represented in the architecture and roadmap.

## 8. End-to-end product workflow

1. **Issuer starts in the studio:** describe who they want to recognize and what the person accomplished in their own words.
2. **Agent clarifies:** identify missing information and ask only targeted follow-ups. Keep original notes and evidence visible to the issuer.
3. **Agent prepares a certificate experience:** draft a concise citation, a recipient note, and a theme/reveal suggestion from curated options. The app shows the factual basis, lets the issuer edit/reject each suggestion, and validates the response schema.
4. **Issuer reviews and issues:** the issuer confirms final details. The server validates authorization, persists the approved record, and creates an unpredictable public ID. Issuance is an explicit human action.
5. **Recipient views the achievement:** open the certificate page, see its reveal animation (respecting reduced-motion preferences), and copy/share the public link or scan its QR code.
6. **Verifier checks it:** the public route fetches the record by ID and renders Verified, Revoked, or Not found along with authoritative public details. The photo helper can extract fields first, but the same deterministic lookup decides the result.
7. **Issuer can revoke (demo stretch):** an authorized issuer changes the stored status; subsequent verification must show Revoked. Include seeded valid and revoked cases if an issuer dashboard is beyond scope.

### System workflow and trust boundaries

```text
Issuer's natural-language brief → agent follow-up and draft package → issuer approval → server validation
                                                        ↓
                                             certificate record store
                                                        ↓
Recipient certificate page ← public verification URL / QR → verifier lookup
```

Only the server creates IDs and writes issuance/status changes. AI suggestions are untrusted drafts until approved. The verifier reads stored data and never trusts certificate details supplied by the browser, QR payload, extracted image fields, or model response.

## 9. Trust, privacy, and accessibility

- Show only the information necessary to verify the achievement; get issuer/recipient agreement on public visibility for a real deployment.
- Make invalid, revoked, and unavailable states distinct. Do not claim legal or cryptographic guarantees the implementation does not provide.
- Do not expose internal database identifiers, secrets, or unnecessary personal information.
- Ensure the verification status is communicated in text, not color alone.
- Make the reveal animation optional/respect reduced-motion preferences and ensure it does not block access to certificate details.

## 10. Delivery phases

1. **Planning and decisions:** completed initial product/AI scope and visual direction; production stack and deployment decisions remain open.
2. **Prototype skeleton:** completed with native Node.js server, routes, styling, and seeded certificate records.
3. **Core issue and verify flow:** implemented locally with JSON persistence, public certificate links, and valid/revoked/not-found states.
4. **Issuer accounts:** local signup/login, hashed passwords, session cookies, fixed issuer role, protected profile/issue/gallery APIs, and per-issuer record ownership are implemented for this prototype.
5. **Agent workflow:** basic server-side Responses API draft action is wired with a no-key demo fallback; multi-turn agent orchestration and production identity hardening remain future work.
6. **Personalization:** eight structurally distinct preset designs, issuer-directed AI theme generation with bounded layout/background/frame/motif/typography/palette options, issuer logo/signature snapshots, printed certificate ID/date, and a separate optional badge-art action are wired. Add caching, budget controls, and production asset storage before public deployment.
7. **Certificate management:** issuer gallery exposes revoke controls; server limits revocation to the issuing account. Public verification reflects the changed status.
8. **Verification intelligence:** vision field-extraction endpoint is wired; the server matches the extracted ID and checks details against local records. The public verification URL now opens certificate details directly.
9. **Localization and organization profiles:** translation endpoint and issuer style-guide preference are wired; tenant-isolated organization settings remain future work.
10. **Polish and AI quality:** responsive layout, reveal motion, and reduced-motion behavior are implemented. QR encoding, formal evaluation cases, production rate limits/monitoring, and trace privacy review remain open.
11. **Demo readiness:** Render Free + Supabase Free are the selected hackathon demo path. Run the Supabase schema, set server-side secrets, deploy the Blueprint, and perform a manual end-to-end persistence check.

## 11. Acceptance criteria

- A user can issue a certificate and receive a stable, shareable verification URL.
- A verifier can confirm a valid certificate and see the authoritative record details.
- A revoked or unknown certificate is clearly not shown as valid.
- A recipient can view a shareable certificate without creating an account; direct verification links show the status and details.
- Issuers can upload a company logo and signature, see the certificate ID and issue date on the certificate, and revoke their own issued awards.
- The eight preset themes visibly change composition and background treatment as well as color; issuer-created AI themes can be previewed, applied, and saved.
- AI badge artwork remains a separate optional action and does not appear as a checkbox or hidden side effect of writing certificate copy or designing a theme.
- The issuer profile menu reflects the signed-in user's name, opens profile settings, and supports logout.
- Issuer records and profile settings are scoped to the signed-in local user.
- The certificate reveal is polished but does not obstruct the verification information.
- The app handles missing/invalid input and works on a narrow/mobile viewport.
- The team can run the project from documented setup instructions and present the full flow in a short demo.
- The agent can turn an informal achievement brief into an editable, fact-grounded certificate package with a bounded design suggestion.
- The AI feature requires issuer approval; verification remains grounded in persisted records.
- The API key stays server-side and out of source control; the core issue and verification flow remains usable if the model call fails.
- Agent tools are scoped, server-authorized, validated, and unable to issue, revoke, or mark a certificate verified by themselves.

## 12. Open decisions for the team

- Confirm Next.js + TypeScript, Supabase, and the available deployment target, or name constraints that favor another stack.
- Which model(s) are enabled for the API account, and what usage/spend limit should we set for hackathon traffic? Keep model choice configurable.
- Which approved AI capability should be prioritized immediately after the core flow if hackathon time allows?
- Should the MVP include certificate download/print, or focus only on a shareable web certificate?
- Which managed database and production authentication provider should replace the local JSON prototype if needed?
- Confirm whether the hackathon adds any judging criteria; none have been provided so far.
- What is the target visual identity: formal institutional certificate, modern achievement badge, or a blend?

## 13. Immediate next steps

1. Add the API key only to local `.env.local` and confirm the chosen text/image models are enabled in the API project.
2. Walk through the prototype and refine the visuals and AI result shape.
3. Decide which production needs (QR, issuer auth, managed database, deploy target) are necessary for the hackathon demo.
4. Update this plan as decisions are made and record meaningful scope or architecture changes below.

## 14. Planning and decision log

- **2026-11-21 — Initial repository review:** confirmed this is a greenfield repository with no app or framework configuration. Retained the existing end-to-end issue/celebrate/verify direction and proposed a single Next.js app with Supabase persistence and an issuer-reviewed AI wording assistant. These are proposals pending team confirmation.
- **2026-11-28 — API availability and hackathon scope:** team has an OpenAI API key; no further requirements or judging details have been provided. Initially planned a single Responses API call for wording and bounded reveal hints. The expanded AI vision below supersedes that initial one-call approach. Key stays server-side and AI output is reviewed, validated, and never used as verification authority. See the [OpenAI API quickstart](https://platform.openai.com/docs/quickstart) for the current Responses API entry point.
- **2026-11-28 — Experience direction:** user wants an interactive, fun, polished product with a cute-professional visual identity, distinctive animations, and friendly typography. Updated the product direction to “celebration atelier,” with a guided creation studio, live preview, signature reveal, a small coherent motion language, and a calm verification experience. Accessibility baseline is WCAG 2.2 AA with reduced-motion support. References: [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [MDN reduced-motion guidance](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility).
- **2026-11-28 — Expanded AI vision:** user wants an industry-level, genuinely AI-integrated experience using the team's OpenAI API access. Expanded the concept to an issuer-side Certificate Experience Agent for conversational intake, fact-grounded certificate copy, recipient note, and curated visual direction. Proposed optional text-free generated badge art, photo-based field extraction, translation, and issuer style guides. Tools remain scoped; humans issue/revoke; verification status remains deterministic. Evaluated the Agents SDK for TypeScript for the multi-step, tool-using flow and added eval, trace, privacy, cost, and fallback requirements. References: [Responses API overview and build paths](https://platform.openai.com/overview), [Agents SDK for TypeScript](https://openai.github.io/openai-agents-js/), [Agents SDK quickstart](https://developers.openai.com/api/docs/guides/agents/quickstart).
- **2026-11-29 — AI roadmap approved:** user asked to include all discussed AI capabilities. The product roadmap now includes conversational intake and drafting, personalized badge artwork, photo-based field extraction, translation, and issuer style guides. These are all retained in scope and sequenced by dependency/time; the verification result remains a deterministic database decision.
- **2026-11-29 — First interactive prototype:** implemented a local Node.js/HTML/CSS/JavaScript prototype with a creation studio, live certificate preview, certificate gallery/share links, local persistence, deterministic verification, demo AI drafting, and server-side OpenAI endpoints for draft, image, translation, and photo extraction. The production proposal (managed database, authentication, QR, monitoring, and multi-turn agent orchestration) remains future hardening work.
- **2026-11-30 — Prototype corrections:** fixed direct verification links so they open the public verification result, added issuer logo/signature and printed ID/date, expanded theme choices, added issuer-only revocation, and implemented fixed-role issuer signup/login with local hashed-password/session storage. Recipients and verifiers remain guest experiences without signup. Updated local persistence/security limits in the README.
- **2026-11-30 — Theme workflow correction:** user clarified that preset themes must change the overall certificate composition, background, frame, motifs, and typography—not only colors. The AI theme feature is an issuer design assistant that turns a brief into a bounded custom theme for preview, apply, and save. Optional text-free badge artwork stays as a separate certificate action and is not coupled to AI writing or theme generation.
- **2026-12-04 — Bold theme spacing correction:** replaced the bold certificate footer's shrinkable flex row with a constrained three-column grid so signature, issue date, and certificate ID remain separate at preview and display sizes. Visually confirmed the corrected footer in the running studio.
- **2026-12-05 — Free cloud deployment decision:** user chose free hosting and asked about Firebase/Supabase. Selected Supabase Postgres because the app's certificates, issuer accounts, and sessions are related records and its existing server can persist them without a framework rewrite. Added a server-only Supabase REST data layer with local JSON fallback, SQL schema with RLS enabled and client roles revoked, and a Render Free Blueprint with no local disk. Keep `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` only in Render's server environment. Free-tier caveats: Render sleeps after 15 minutes of inactivity; Supabase Free may pause after a week of inactivity. Firebase remains a viable document-database alternative, but was not selected for this schema. Deployment still needs the user to create the Supabase project, run the SQL, configure secrets, and deploy from their connected GitHub repository.
- **2026-12-05 — Render port binding:** after Render reported that it could only detect a localhost listener, made production binding prefer `0.0.0.0` whenever Render's `RENDER` environment marker is present. The currently deployed service must be redeployed with this code; its runtime `PORT` remains supplied by Render.
- **2026-12-05 — Supabase auth response handling:** signup created the account row but the UI showed `Unexpected end of JSON input` because successful Supabase writes can return an empty body. Updated the server REST helper to accept empty success responses so account/session writes can complete and set the login cookie.
- **2026-12-05 — Browser branding:** recreated the user's supplied Brightside favicon as a scalable SVG with the lavender rounded mark and white eight-ray sparkle, and linked it from the app document.
