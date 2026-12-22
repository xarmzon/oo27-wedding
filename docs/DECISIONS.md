# Decisions

Choices made while building, newest phase last. Specs live in the other files in this folder.

## Phase 0: workspace and pipeline

| Decision | Why |
|---|---|
| Cloudflare's `cf` CLI 1.x with `cloudflare.config.ts`, and no Wrangler file | CLAUDE.md prefers `cf` when it is available, and it supports TanStack Start through the Vite plugin. |
| One Worker, `oo27-wedding`. Production uses `oo27-prod` and `oo27-media`; Worker Previews use `oo27-preview` and `oo27-media-preview` | Previews replace a second "preview environment" Worker. The switch is `isPreview` in `cloudflare.config.ts`. |
| Local D1 uses a made-up ID | `cf d1 migrations` finds databases by ID only. The ID exists on no Cloudflare account. |
| shadcn in monorepo mode, in `packages/ui`, Radix base, Nova style | shadcn supports TanStack Start monorepos, so the package stays. |
| No Turborepo | pnpm's own workspace commands are enough for four packages. |
| TypeScript 6 | It is the version shadcn's current Start template uses. |
| Prerendered pages allow their inline scripts by hash; Worker responses use a nonce | Static files never run the Worker, so they can't have a fresh nonce. `vite/static-headers.ts` writes the hashes at build time. |
| `style-src` allows `'unsafe-inline'` | React and the shadcn components set inline style attributes. Scripts never get it. |
| No CSP on the dev server | Vite injects inline scripts of its own. Every other security header is on. |
| `content:pull` and `db:seed:*` wait for Phase 1 | They need the content schema and the snapshot endpoint, which Phase 1 builds. |
| The pre-push hook runs `pnpm check`, and CI adds browser tests and Lighthouse | The hook stays near 15 seconds, so nobody is tempted to skip it. |
| Each feature gets its own branch and pull request | Matches the portfolio repo. `main` needs a pull request and signed commits. |

### Watch: the JavaScript budget is nearly used up

`/` loads 119.6 KB of gzipped JavaScript against the 120 KB budget, and the page does almost nothing yet. All of it is
React, TanStack Router, Start and Query. An end-to-end test enforces the budget, so Phase 2 has to either load less
up front or change the number.

## Open questions for the couple

None answered yet. The list is at the end of [PLAN.md](PLAN.md).
