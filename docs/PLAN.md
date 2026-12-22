# Build plan

Work the phases in order. Each phase ends with: quality gates green (CLAUDE.md), a deploy to the **preview** environment, a short written summary, and a pause for review.

## Phase 0: Workspace and pipeline

Goal: an empty but production-shaped project that builds, prerenders, deploys and is measured.

- pnpm workspace per CLAUDE.md layout. Shared tsconfig (strict, `noUncheckedIndexedAccess`) and Biome config. Root scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `format`, `test`, `test:e2e`, `lhci`, `db:generate`, `db:migrate:local|preview|prod`, `db:seed:local|preview`, `content:pull`, `cf-typegen`.
- `apps/web`: TanStack Start on Workers with the Cloudflare Vite plugin, following the current Cloudflare guide (prefer the `cf` CLI 1.0 if available). Add TanStack Query with the Start/Router SSR integration and a Query devtools in dev only.
- Prerender config: the public route tree is prerendered, and `/admin/**` and `/api/**` are excluded. Prove it with a "hello" public route plus an admin stub that renders client-side only.
- Tailwind v4 + shadcn initialised (monorepo mode if supported, else in `apps/web`). Tokens from DESIGN.md wired into the shadcn CSS variables. Self-hosted Inter Variable.
- Wrangler/`cf` config with the `DB`, `MEDIA`, `RL_PUBLIC` bindings and `preview` / `production` environments. Create the D1 databases and R2 buckets. Generate binding types.
- `packages/db` with Drizzle + D1 driver, an empty first migration, and the migration scripts wired.
- `packages/core` with zod and a first util plus tests (money formatting).
- Workers Builds connected to the Git repo: `main` deploys production, other branches deploy previews. Build command from DATA.md.
- GitHub Actions (or Workers Builds checks): typecheck, lint, unit tests, build, Lighthouse CI on `/` against the built preview, with assertions of `categories:*` = 1 (mobile).
- Security headers on every response: CSP (nonce or hashes, no `unsafe-inline` scripts), HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera allowed only for self, used by the photo booth).
- `docs/DECISIONS.md` started.

Done when: `pnpm dev` runs locally with D1/R2, `/` is served from prerendered HTML in the preview deploy, `/admin` is client-rendered, and Lighthouse CI reports 100/100/100/100 for the hello page.

## Phase 1: Data layer and admin (build first)

Spec: `docs/ADMIN.md` and `docs/DATA.md`.

- The full Drizzle schema (content **and** submission tables, so later phases only add endpoints) with migrations.
- Seed script from `docs/seed/seed.json` plus sample submissions flagged `isSample`.
- `requireAdmin` middleware, Access setup notes in `docs/DECISIONS.md` (which application path, which policy), and the dev bypass.
- R2 media upload, `/media/*` serving, and Cloudflare Images-backed `<Img>`.
- Every admin section, the audit log, the snapshot endpoint, `content:pull`, and Publish via the deploy hook.
- Public API **contracts** (zod schemas and types in `packages/core`) for everything in DATA.md, even though the endpoints ship in later phases.

Done when: every acceptance item in ADMIN.md is ticked on the preview deployment.

## Phase 2: Design system and public shell

- Layout, paper background, typography, buttons and chips (shadcn variants), section and eyebrow/H2 primitives, motion utility classes, the `<Img>` and `<Picture>` components, and a heart-burst component.
- SEO foundation: per-route `head()` (title, description, canonical, OG/Twitter, theme-color), JSON-LD `Event` (name, startDate with +01:00, location Akure, Ondo State, organizer the couple, image, eventStatus) and `WebSite`; `sitemap.xml` and `robots.txt` (disallow `/admin`, `/api`); OG image 1200×630 (static from the admin upload, or generated at build); favicon set + `manifest.webmanifest` (plum theme, OO27 icon, maskable).
- Splash, hero, marquee, rub tiles, Save-the-date + calendar + .ics, countdown + progress, footer + secret, and the `/invite` envelope.
- Live data hook: `public.live()` via Query (staleTime 60 s), hydrating the countdown, going count and unlock states.

Done when: the top of the page matches the screens at 375 px and 1440 px and the Lighthouse gates hold.

## Phase 3: Story

- Memory vault (locked tiles leak no image URL; images come from `/media` after unlock), love story (timeline mobile, bento desktop, quote card), and the moments carousel (CSS scroll-snap, no carousel library).

## Phase 4: Be there

- Sign-up, the travel guide (city highlight), aso-ebi ordering (deadline and stock aware), squad, on-the-day cards (live stream, guest photos, add to home screen with `beforeinstallprompt` + iOS instructions), and FAQ with `FAQPage` JSON-LD.
- Public endpoints with Turnstile + rate limiting. Load the Turnstile script lazily on first form focus, so it doesn't hurt Lighthouse.
- Service worker (minimal: precache the shell and offline fallback, network-first for `/api`). Check it doesn't regress Lighthouse.

## Phase 5: Games and votes

- Quiz, photo puzzle (3 rotating images), memory match, nickname dialog, leaderboard tabs, Who's more likely, predictions (reveal-aware).
- Code-split the whole games block (`React.lazy`, rendered when near the viewport) with a fixed-height skeleton, so it costs nothing in the initial JS budget.

## Phase 6: Notes and extras

- Love-note jar, colours of the day, song requests + votes, photo booth (canvas compose, Web Share with files, download fallback; camera via `<input type="file" accept="image/*" capture="user">`), gifts (visibility setting), wishes, WhatsApp share and copy link.

## Phase 7: Hardening and launch

- Lighthouse 100 ×4 on `/` and `/invite` (mobile and desktop presets). axe-core in Playwright on every section. Keyboard-only pass. VoiceOver/TalkBack spot check.
- Real-device checks: iPhone Safari, Android Chrome, low-end Android with throttling. WhatsApp link preview check.
- Custom domain + Access application on the production hostname. Rotate secrets. Purge sample data. Final content pass with the couple (all `[brackets]` gone).
- Analytics: Cloudflare Web Analytics (verify it keeps Lighthouse at 100), or Workers Analytics Engine server-side counts.
- Launch checklist in `docs/LAUNCH.md`.

## Phase 8: Wedding day and after

- Live-stream reveal, guest photo uploads (direct to R2 through the Worker, type and size checks, moderation), a QR code page/printable for the venue, and the post-wedding mode (thank-you banner, predictions revealed, approved guest gallery).
- Data retention: export, then anonymise phones and IP hashes a few months after.

## Open questions for the couple (track answers in DECISIONS.md)

1. Domain name?
2. Admin emails for Cloudflare Access?
3. Bank details visible to everyone, or only after sign-up?
4. Ceremony start time (countdown assumes 10:00)? When does the formal invitation go out?
5. Wishes and songs: approve before they show, or show and remove later?
6. WhatsApp updates: manual broadcast from exported numbers (default), or WhatsApp Cloud API later?
7. Live-stream platform (YouTube Live assumed; embed only after a tap)?
8. Splash and invite: envelope or photo invite for the WhatsApp entry?
