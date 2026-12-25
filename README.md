<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="design/assets/oo27-gold.png">
  <img src="design/assets/oo27-plum.png" alt="The OO27 logo: two rings made of our names, around a 2 and a 7" width="260">
</picture>

# Sayo & Kayode

**Saturday, 26 June 2027 · Akure, Ondo State**

The save-the-date, love story and guest site for our wedding.<br>
`#OOBecomingAdelolas27`

</div>

---

Guests can count themselves in, plan the trip to Akure, reserve aso-ebi, play games about us and leave a wish. We run
all of it from a private admin made for phones.

It is one app on one Cloudflare Worker: the public site is prerendered to static HTML, the admin renders in the
browser, and the API runs live.

## Status

**Phase 5 of 8: planning tools, then games and votes.** The admin and the public site are live, from the hero down to the
questions. Next come tools for the couple to plan and pay for the wedding.

| Phase | What it adds                                           |
| ----- | ------------------------------------------------------ |
| 0     | Workspace, build, tests and security headers           |
| 1     | Database and admin                                     |
| 2     | Design system, hero, countdown and the invite envelope |
| 3     | Memory vault, love story and moments                   |
| 4     | Sign-up, travel guide, aso-ebi and FAQ                 |
| 5     | Money, planning board, then games and votes            |
| 6     | Love notes, songs, photo booth, gifts and wishes       |
| 7     | Hardening and launch                                   |
| 8     | The wedding day, and after                             |

The full plan is in [docs/PLAN.md](docs/PLAN.md).

## Tech stack

| Part       | What we use                                                                                                                                                                                              |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App        | [TanStack Start](https://tanstack.com/start) with TanStack Router, Query, Form and Table, on [React 19](https://react.dev)                                                                               |
| Interface  | [Tailwind CSS 4](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) on Base UI, Lucide icons, self-hosted Inter                                                                                |
| Language   | [TypeScript 6](https://www.typescriptlang.org) in strict mode, with [Zod 4](https://zod.dev) to check input                                                                                              |
| Hosting    | One [Cloudflare Worker](https://developers.cloudflare.com/workers/) with static assets                                                                                                                   |
| Database   | [Cloudflare D1](https://developers.cloudflare.com/d1/) (SQLite) through [Drizzle ORM](https://orm.drizzle.team)                                                                                          |
| Photos     | [Cloudflare R2](https://developers.cloudflare.com/r2/), held inside the free 10 GB by a [storage budget](docs/STORAGE.md), and resized by [Cloudflare Images](https://developers.cloudflare.com/images/) |
| Admin lock | [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/), checked again on the server with [jose](https://github.com/panva/jose)                                           |
| Security   | A strict content security policy, and Turnstile and Cloudflare rate limits for public forms                                                                                                              |
| Build      | [Vite 8](https://vite.dev), Cloudflare’s `cf` CLI and [pnpm](https://pnpm.io) workspaces                                                                                                                 |
| Tests      | [Vitest](https://vitest.dev), [Playwright](https://playwright.dev) and [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)                                                                    |
| Quality    | [Biome](https://biomejs.dev) for formatting and linting, [Husky](https://typicode.github.io/husky/) for git hooks, GitHub Actions for CI                                                                 |
| Deploys    | [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), with a preview for every branch                                                                                               |

## Get started

You need Node 24 and Google Chrome (for the browser tests). No Cloudflare account is needed: the database and photo
storage are simulated on your machine.

```sh
corepack enable          # once, to get pnpm
pnpm install
pnpm db:migrate:local
pnpm db:seed:local       # content and made-up guests
pnpm dev                 # http://localhost:3000
```

The admin is at `/admin`. To check that the database and photo storage respond, open `/api/health`.

## Commands

| Command                                            | What it does                                                               |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| `pnpm dev`                                         | Runs the site locally in the Workers runtime                               |
| `pnpm build`                                       | Builds for production and prerenders the public pages                      |
| `pnpm preview`                                     | Serves the last build at http://localhost:4173                             |
| `pnpm typecheck` · `pnpm lint` · `pnpm test`       | Types, Biome and unit tests                                                |
| `pnpm check`                                       | Types, lint, unit tests and the build, as the pre-push hook runs them      |
| `pnpm format`                                      | Fixes formatting and simple lint problems                                  |
| `pnpm test:e2e`                                    | Browser tests on desktop and phone. Build and seed first                   |
| `pnpm lhci`                                        | Lighthouse on the mobile preset. Build first                               |
| `pnpm db:generate`                                 | Creates a migration from the Drizzle schema                                |
| `pnpm db:migrate:local`                            | Applies migrations to the local databases of `pnpm dev` and `pnpm preview` |
| `pnpm db:seed:local`                               | Fills the local database. Add `--reset` to start again                     |
| `pnpm db:migrate:preview` · `pnpm db:migrate:prod` | Applies migrations on Cloudflare. Needs `cf auth login`                    |
| `pnpm cf-typegen`                                  | Regenerates types after a change to `cloudflare.config.ts`                 |

## Deploys

The site is at **https://oobecomingadelolas.com.ng**. The `www` address redirects there, and
https://oo27-wedding.xarmzon.workers.dev still works.

- **Merging to `main`** deploys the live site through Cloudflare Workers Builds.
- **Pushing any other branch** deploys a preview at its own address, with the preview database and photo storage. All
  previews share that data.

**Publish** in the admin deploys `main` again with the newest content from the database. Setting it up is in
[docs/DATA.md](docs/DATA.md#turning-on-publish). Without a `BUILD_TOKEN`, a build uses the approved design’s content.

Database migrations don't run on deploy. Before merging a change that adds a column or a table, run `pnpm db:migrate:prod`,
because the new code needs it from its first minute. For a preview, run `pnpm db:migrate:preview`.

## Find your way around

| Path                             | What lives there                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| [`apps/web`](apps/web)           | The app: public site, `/admin` and `/api`                                                                           |
| [`packages/ui`](packages/ui)     | shadcn/ui components, colours and fonts                                                                             |
| [`packages/db`](packages/db)     | Drizzle schema and D1 migrations                                                                                    |
| [`packages/core`](packages/core) | Rules shared by browser and server, such as money formatting                                                        |
| [`tooling`](tooling)             | Shared TypeScript and Biome settings                                                                                |
| [`docs`](docs)                   | Specs, seed content, [Cloudflare values and secrets](docs/CLOUDFLARE.md) and the [decisions log](docs/DECISIONS.md) |
| [`design`](design)               | The approved design, for reference only                                                                             |

## The bar we hold

CI checks every pull request for:

- Lighthouse 100 for performance, accessibility, best practices and SEO, on mobile
- no layout shift, and the largest element painted within 1.8 s
- at most 150 KB of gzipped JavaScript on the home page
- no inline script without a hash or nonce

## Contribute a change

`pnpm install` sets up two git hooks with Husky:

- **Before a commit,** Biome formats and lints the staged files.
- **Before a push,** `pnpm check` runs, in about 15 seconds. Browser tests and Lighthouse are left to CI.

1. Branch from `main`, one branch per feature: `feat/…`, `fix/…`, `docs/…` or `chore/…`.
2. Sign your commits and use [conventional commit](https://www.conventionalcommits.org) messages.
3. Open a pull request. `main` takes no direct pushes.

[CLAUDE.md](CLAUDE.md) has the full conventions.

---

<div align="center">Designed and built by the groom.</div>
