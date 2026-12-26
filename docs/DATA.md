# Data, API and content pipeline

## Cloudflare resources

| Binding | Type | Notes |
|---|---|---|
| `DB` | D1 | `oo27-prod`, plus `oo27-preview` for the preview environment and local dev |
| `MEDIA` | R2 | `oo27-media`, plus `oo27-media-preview`. Private bucket, served only through the Worker |
| `RL_PUBLIC` | Rate Limiting | 10 writes / 60 s per key on public endpoints |
| `RL_VOTES` | Rate Limiting | 60 votes / 60 s per key, because a guest answers every question in one go |
| `ASSETS` | Static Assets | prerendered pages and the client build |

The other values and secrets are in [CLOUDFLARE.md](CLOUDFLARE.md): what each one does, and how to set it.

## Schema (Drizzle → D1)

Every table has `id` (text, ULID), `createdAt`, `updatedAt`. Soft-delete via `deletedAt` where user data is involved.
Write it in `packages/db/src/schema/*.ts`. Indexes are noted per table.

**Settings and content (admin-authored, published via snapshot)**

| Table | Columns |
|---|---|
| `settings` | `key` (pk), `value` (json), `updatedBy`. Keys follow `seed.settings` (weddingDateTime, venue, venueVisible, invitationReleased, liveStreamUrl, liveStreamOpensAt, guestUploadsOpenAt, asoEbiDeadline, goingCountOffset, bank{…,visible}, shareText, secretMessage, seo{title,description,ogImageKey,ogImageAlt}, asoEbiMessage, heroPhoto{key,alt}, moderation{wishes:'pre'\|'post', songs:'pre'\|'post'}, `<section>Visible` for each content section (missing means shown), shown when missing) |
| `story_milestones` | eyebrow, title, text, imageKey, imageAlt, sort, visible |
| `memories` | n (1–6, unique), title, text, imageKey, imageAlt, unlockAt, visible |
| `moments` | caption, imageKey, imageAlt, sort, visible |
| `squad_members` | role, name, line, imageKey, imageAlt, sort, visible |
| `faqs` | question, answer (plain text + links), sort, visible |
| `travel_tabs` | key (`road`\|`air`\|`stay`\|`around`), label, tip, sort |
| `travel_items` | tabKey, cityKey (matches a sign-up "coming from" option, nullable), icon, title, meta, text, sort, visible |
| `colours` | role, name, hexes (json array), sort, visible |
| `love_notes` | text, sort, visible |
| `quiz_questions` | question, options (json, 2–4), correctIndex, feedback, active (`visible` in code), sort |
| `likely_questions` | question, active (`visible` in code), sort |
| `predictions` | question, options (json), answerIndex (nullable), revealed (bool), sort |
| `aso_packages` | name, description, priceKobo, swatches (json), yardsPerUnit (nullable), stockLimit (nullable), active, sort |
| `puzzle_images` | slot (1–3), imageKey, imageAlt |

**Guest submissions (live, never in the snapshot)**

| Table | Columns | Index |
|---|---|---|
| `signups` | name, phoneE164 (nullable), partySize (1–6), fromCity, whatsappOptIn, status (`interested`\|`invited`\|`confirmed`\|`declined`), adminNote, ipHash, deletedAt | phoneE164, createdAt, fromCity |
| `aso_orders` | signupId (nullable), name, phoneE164, packageId, qty, unitPriceKobo (copied at order time), totalKobo, status (`reserved`\|`paid`\|`ready`\|`collected`\|`cancelled`), amountPaidKobo, paymentRef, paidAt, adminNote, deletedAt | status, packageId |
| `wishes` | name, message (≤ 280), status (`pending`\|`approved`\|`hidden`), flagged (bool), ipHash | status, createdAt |
| `songs` | title, artist, suggestedBy, status, votes (denormalised count) | status, votes |
| `song_votes` | songId, voterHash (unique pair) | |
| `likely_votes` | questionId, choice (0 = Sayo, 1 = Kayode), voterHash (unique pair) | |
| `prediction_votes` | predictionId, optionIndex, voterHash (unique pair) | |
| `scores` | game (`quiz`\|`puzzle`\|`memory`), nickname, value (int), better (`high`\|`low`), voterHash, hidden | game + value |
| `guest_uploads` | imageKey, uploaderName, status (`pending`\|`approved`\|`hidden`), sizeBytes, contentType | status |

**Money (admin only, never in the snapshot or the public API)**

| Table | Columns | Index |
|---|---|---|
| `expenses` | name, side (`groom`\|`bride`\|`wedding`), category (`none` unless the side is `wedding`), vendor, phoneE164, qty, unitPriceKobo, dueOn (`2027-03-31`), bought, note, estimateKobo, calculationId, calculationLineId, taskId (its card, set to null if the card is purged), deletedAt | |
| `calculations` | name, side, category, guests (null follows the sign-ups), lines (JSON: id, name, qty, perGuest, unitPriceKobo), adjustBps (hundredths of a percent; a discount is negative), note, taskId, deletedAt | |
| `expense_payments` | expenseId, amountKobo, paidOn, paidBy (`groom`\|`bride`\|`both`\|`groom_family`\|`bride_family`\|`someone_else`), reference, deletedAt | expenseId |
| `budgets` | scope (unique: `total`, `side_groom`, `category_food`…), amountKobo | |

Totals, balances and statuses are worked out in `packages/core/src/expenses.ts` and `calculations.ts`, and never stored.

**Board (admin only, never in the snapshot or the public API)**

| Table | Columns |
|---|---|
| `tasks` | title, details, side (`groom`\|`bride`\|`wedding`), doer (`groom`\|`bride`\|`both`\|`someone_else`, nullable), doerName, dueOn (`2027-03-31`), priority (`low`\|`normal`\|`high`), status (`todo`\|`in_progress`\|`blocked`\|`in_review`\|`done`), waitingFor (only while blocked), checklist (JSON: id, text, done), doneAt, deletedAt |
| `notes` | text (the first line is its heading), pinned, deletedAt |

**System**

| Table | Columns |
|---|---|
| `audit_log` | actorEmail, action, entity, entityId, before (json), after (json). Every admin write appends one row |
| `publish_log` | actorEmail, triggeredAt, buildId (nullable), status, note |
| `banned_terms` | term. Auto-flags wishes, songs and nicknames |

`voterHash = HMAC_SHA256(HASH_SALT, device)`, used to de-duplicate votes. Store no raw IPs.

## Server functions (admin)

All admin functions go through `requireAdmin` middleware. It reads the Access JWT from the `Cf-Access-Jwt-Assertion` header or the `CF_Authorization` cookie, verifies it with `jose` against `${ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`, checks `aud === ACCESS_AUD` and that the email is in `ADMIN_EMAILS`, and puts `adminEmail` on the context. This matters because server-function requests don't go to `/admin/*` paths, so Access alone doesn't cover them.

Naming: `admin.<feature>.<verb>`. One file per feature in `apps/web/src/server/admin/`.

- `dashboard.get` → KPIs, time series, breakdowns (one aggregated query set)
- `signups.list({ q, city, optIn, status, cursor, limit })`, `signups.update`, `signups.remove`, `signups.export` (CSV), `signups.whatsappNumbers`
- `asoOrders.list/update/recordPayment/remove/export`, `asoPackages.list/create/update/reorder/remove`, `aso.summary`
- `moderation.list({ kind: 'wishes'|'songs'|'scores'|'uploads', status })`, `moderation.setStatus({ kind, ids, status })`, `moderation.bulk`
- `content.<entity>.list/create/update/reorder/remove` for milestones, memories, moments, squad, faqs, travel tabs and items, colours, love notes, puzzle images
- `games.quiz.*`, `games.likely.*` (+ `resetVotes`), `games.predictions.*` (+ `setAnswer`, `reveal`)
- `settings.get/update` (zod schema per key)
- `media.upload({ file, purpose })`: images only (jpeg, png, webp, avif), max 10 MB, stored at `content/<purpose>/<ulid>.<ext>`, returns `{ key, width, height }`. `media.remove`
- `publish.status`, `publish.trigger` (POST `DEPLOY_HOOK_URL`, insert into `publish_log`), `publish.changesSince` (audit rows since the last publish)
- `activity.listActivity({ area, actor, page })`: 50 at a time, with the before and after already in the words of the forms
- `data.exportAll` (JSON of every table), `data.purgeSamples` (removes rows seeded as samples), `data.anonymiseGuests` (after the wedding only). All three are guarded by typed confirmation

## Public API

The contracts are in `packages/core/src/public-api.ts`: the address, input and output of every call, the reasons for a refusal and the words guests see. The endpoints ship with their pages, in the phase shown. Server and page both take their types from `publicApi`, so they can't drift apart.

Every write: zod → Turnstile → rate limit (`RL_PUBLIC`, or `RL_VOTES` for votes, keyed by ipHash) → banned-terms flag → insert.

| Call | Address | Does | Phase |
|---|---|---|---|
| `live` | `GET /api/live` | the range the going count is in (Σ partySize of active sign-ups + offset), never the number, the open memories, live stream, uploads, invitation, sold-out aso-ebi, server time | 2 |
| `join` | `POST /api/signups` | adds a sign-up, or changes the one whose `id` is sent. The server also checks the couple's own limit on people | 4 |
| `order` | `POST /api/aso-orders` | reserves aso-ebi. with an earlier `id`, changes that order. `closed` after the deadline, `soldOut` without enough stock, `started` once we took a payment or moved it on | 4 |
| `wishes`, `sendWish` | `/api/wishes` | approved wishes, 20 at a time; a new one waits or shows at once, per the moderation setting | 6 |
| `songs`, `suggestSong`, `voteSong` | `/api/songs`, `/api/songs/votes` | the top 50; a suggestion also counts as a vote | 6 |
| `likely`, `voteLikely` | `/api/likely`, `/api/likely/votes` | votes for Sayo and Kayode on each question. A second vote changes nothing, and answers with the first one | 5 |
| `predictions`, `votePrediction` | `/api/predictions`, `/api/predictions/votes` | votes and answers of revealed predictions only. A vote answers with only its own choice, so the count stays secret. `closed` after the reveal | 5 |
| `scores`, `sendScore` | `/api/scores` | the top 10 of a game, with each nickname on a phone once, at its best. A banned nickname is saved but hidden, and the answer doesn't say so. Impossible scores are refused (quiz above the number of questions, puzzle under 8 moves, memory under 10 s). One a minute per game, for each nickname on a device | 5 |
| `sendPhoto` | `POST /api/photos` | from the wedding day, a photo already shrunk to at most 1.5 MB, 30 per device, waiting for approval | 8 |
| | `GET /media/<key>` | streams from R2 with `Cache-Control: public, max-age=31536000, immutable`. A memory's photo is 404 before its `unlockAt` | 1 |

- A refusal is `{ error, fields? }` with the status from `refusals`. `fields` has a message for each wrong field.
- `device` is a random ID the browser keeps. Each person who votes on a shared phone gets one of their own. The server stores only an HMAC of it, made with `HASH_SALT`.
- The file loads zod and the phone rules. A page may import its **types** freely, but must load its schemas together with the form, to stay inside the JS budget.

## Content snapshot (how prerendering gets admin content)

Public pages are prerendered at build time, so admin-authored content reaches them through a **snapshot**:

1. `GET /api/content/snapshot` (header `x-build-token: BUILD_TOKEN`) returns all published content tables and the public settings as one JSON document. Bank details are included only when `bank.visible` is true.
2. The Vite build itself reads it (`vite/site-content.ts`) and puts it in the server bundle as `virtual:site-content`. Without `BUILD_TOKEN` (CI, previews, a laptop) it uses the approved design's content from `docs/seed/seed.json`. With a token, a failed read stops the build, so the live site keeps its content.
3. Route loaders send each page only what it shows, through a server function. The full snapshot holds locked memories, so it never reaches the browser. The prerendered HTML holds all visible text (good for SEO).
4. Live, per-visitor data (`public.live`, leaderboards, wishes, songs, votes) is fetched on the client with TanStack Query after hydration. Placeholders reserve their height (no CLS).
5. Admin **Publish** → deploy hook → Workers Builds deploys `main`. Typical turnaround: a couple of minutes. The snapshot's `takenAt` is part of the build, so the admin knows when it is live and which changes are still waiting. Every deploy of `main` publishes too.

### Turning on Publish

1. Make one long random value. Save it as the Worker secret `BUILD_TOKEN`, and as a build variable of the same name in Worker → Settings → Builds.
2. Create a deploy hook for `main` in Worker → Settings → Builds → Deploy Hooks. Save its address as the Worker secret `DEPLOY_HOOK_URL`. Anyone with the address can start a build, so keep it private.

The snapshot endpoint must be live before `BUILD_TOKEN` becomes a build variable, or the next build fails.

## Backups and privacy

- D1 Time Travel gives point-in-time restore (check the current retention window in the docs). Admin `data.exportAll` lets the couple keep their own copy.
- Phone numbers and order details are visible only in the admin. Public lists show names and messages only.
- After the wedding, "Anonymise guests" in Settings → Danger zone clears phones, IP hashes, payment references and notes, and the copies of them in `audit_log`. A Time Travel restore can still bring them back until its window ends.
