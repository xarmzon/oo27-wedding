# O & O wedding site — rules for Claude Code

Save-the-date, love-story and guest site for **Oluwasayofunmi (Sayo) & Oluwakayode (Kayode)**,
Saturday 26 June 2027, Akure, Ondo State. Hashtag `#OOBecomingAdelolas27`.
One deployable app: the public site, the admin at `/admin`, and the API all run on one Cloudflare Worker.

Read before any work:

1. `docs/PLAN.md`: the phases. Work **one phase at a time**, in order.
2. `docs/ADMIN.md`: Phase 1 spec. The admin is built **first**.
3. `docs/DATA.md`: D1 schema, server functions, public API contracts, content snapshot.
4. `docs/DESIGN.md`: tokens, type, motion, section inventory, photo list.
5. `docs/STORAGE.md`: the 10 GB storage limit, and how every upload and image must respect it.
6. `docs/seed/seed.json`: all content and sample data from the approved design.
7. `design/screens/*.jpg` (what it looks like) and `design/reference/*.dc.html` (markup, copy and behaviour reference).

## Stack (fixed: don't swap anything out)

| Concern          | Choice                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework        | TanStack Start (React), file-based routes, server functions, static prerendering for public routes                                                          |
| Data fetching    | TanStack Query (with the Start/Router SSR integration)                                                                                                      |
| Forms / tables   | TanStack Form + zod, TanStack Table                                                                                                                         |
| UI               | shadcn/ui on Tailwind CSS v4. Use its primitives (Sidebar, Sheet, Dialog, Drawer, Table, Tabs, Field, Chart, Sonner…) directly; don't hand-roll equivalents |
| Runtime / deploy | Cloudflare Workers via the Cloudflare Vite plugin; Workers Static Assets; Workers Builds (Git) for CI deploys                                               |
| Data             | D1 (SQLite) through Drizzle ORM + drizzle-kit migrations                                                                                                    |
| Files            | R2 (photos), served through the Worker; Cloudflare Images transformations for resizing                                                                      |
| Admin auth       | Cloudflare Access (Zero Trust) in front of `/admin*`, **plus** JWT verification in every admin server function                                              |
| Abuse protection | Turnstile on public forms; Workers Rate Limiting binding on public write endpoints                                                                          |
| Tooling          | pnpm workspaces, TypeScript strict, Biome (lint+format), Vitest, Playwright, Lighthouse CI                                                                  |

**Versions:** don't rely on memory for setup details. Before scaffolding, read the current docs:

- Cloudflare's TanStack Start Workers guide (`developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/`). If Cloudflare's `cf` CLI 1.0 is installed, prefer it (`cf init` detects TanStack Start). Otherwise use C3 + Wrangler as the guide says.
- TanStack Start docs on prerendering and selective SSR. Use TanStack Intent to load installed package skills if available.
- shadcn's TanStack Start installation and monorepo docs.

If a Cloudflare or TanStack skill/plugin is installed in this environment, load it before touching that area.

## Workspace layout

```
apps/web/            TanStack Start app: public site, /admin, /api. Deploys as one Worker
  src/routes/        _public/* (prerendered), admin/* (client-rendered, Access-protected), api/*
  src/server/        server functions, middleware (requireAdmin), services
  src/features/      feature folders (signups, aso-ebi, wishes, games, content…), each: api.ts, queries.ts, components/
  src/content/       snapshot.json (generated, gitignored) + fallback.json (from seed)
packages/ui/         shadcn components + Tailwind tokens + fonts (shadcn monorepo mode; if Start isn't supported there, keep ui in apps/web and drop this package)
packages/db/         Drizzle schema, migrations, seed script (reads docs/seed/seed.json)
packages/core/       pure domain logic + zod schemas shared by client & server (money, phone, unlocks, quiz pick, csv)
tooling/             shared tsconfig, biome.json
docs/  design/       specs and design reference (read-only)
```

## Conventions

- **Validation:** every server function validates input with a zod schema from `packages/core`. Never trust the client.
- **Money:** integers in **kobo**. Format with `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`.
- **Time:** store UTC ISO strings. Display and compute unlocks in `Africa/Lagos`.
- **Phones:** normalise to E.164 (`+234…`) with `libphonenumber-js/min`. Show local format. WhatsApp links are `https://wa.me/<digits>`.
- **Query:** use a key factory per feature (`signupKeys.list(filters)`), `queryOptions()` helpers shared by loaders and components, and optimistic updates for status toggles.
- **Bindings:** access them with `import { env } from 'cloudflare:workers'` in server code only. Generate types with `wrangler types` (or the `cf` equivalent). Secrets never reach the client bundle.
- **Accessibility:** WCAG 2.2 AA. Real `<button>`/`<a>`, labels on every input, visible focus, `prefers-reduced-motion` respected everywhere, no colour-only meaning.
- **Copy:** British spelling, sentence case, typographic apostrophes (’). Keep the couple’s voice from `seed.json`.
- **Components:** small, colocated with their feature. No `any`. No default exports except route files.
- **Tests:** Vitest for `packages/core` and server services (use Miniflare/`@cloudflare/vitest-pool-workers` for D1). Playwright for admin flows and public forms.

## Quality gates (must pass before a phase is "done")

- `pnpm typecheck && pnpm lint && pnpm test` are green. Playwright passes for the phase's flows.
- Public routes: Lighthouse **100** in Performance, Accessibility, Best Practices and SEO on the **mobile** preset (Lighthouse CI assertions, run on the built output).
- Public JS budget: ≤ 150 KB gzip on first load for `/`. CLS 0, LCP < 1.8 s on simulated mobile, no layout shift from fonts or images.
- Works at 320 px width up to 1920 px. No horizontal scroll. Touch targets ≥ 44 px.
- Admin: fully usable on a phone (tables become cards under `md`; sidebar becomes a Sheet).

## Git

- Conventional commits (`feat(admin): …`), small and focused, one per logical change.
- **Never add a `Co-Authored-By: Claude …` trailer or any Claude/Anthropic attribution to commits or PRs.**
- Document every new or changed Cloudflare value, secret or widget in `docs/CLOUDFLARE.md`, in the same PR: how to set it, and a dated line. Names only, never values.
- Don't commit secrets, `.dev.vars`, `.env*` or `src/content/snapshot.json`.

## Working style

- Stop at the end of each phase. Post a short summary (what shipped, how to run it, gaps, decisions you made) and wait for review.
- If a doc is ambiguous, pick the simplest option that keeps the quality gates and write the decision into `docs/DECISIONS.md`.
- Values in `[brackets]` in seed/content are placeholders: keep them visible in the UI until the couple replaces them through the admin.
