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

**Phase 0 of 8: workspace and pipeline.** The site is a single placeholder page for now. The admin comes next, and the
public design follows it.

| Phase | What it adds                                           |
| ----- | ------------------------------------------------------ |
| 0     | Workspace, build, tests and security headers           |
| 1     | Database and admin                                     |
| 2     | Design system, hero, countdown and the invite envelope |
| 3     | Memory vault, love story and moments                   |
| 4     | Sign-up, travel guide, aso-ebi and FAQ                 |
| 5     | Quiz, puzzle, memory match, votes and predictions      |
| 6     | Love notes, songs, photo booth, gifts and wishes       |
| 7     | Hardening and launch                                   |
| 8     | The wedding day, and after                             |

The full plan is in [docs/PLAN.md](docs/PLAN.md).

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

| Command                                            | What it does                                                          |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `pnpm dev`                                         | Runs the site locally in the Workers runtime                          |
| `pnpm build`                                       | Builds for production and prerenders the public pages                 |
| `pnpm preview`                                     | Serves the last build at http://localhost:4173                        |
| `pnpm typecheck` · `pnpm lint` · `pnpm test`       | Types, Biome and unit tests                                           |
| `pnpm check`                                       | Types, lint, unit tests and the build, as the pre-push hook runs them |
| `pnpm format`                                      | Fixes formatting and simple lint problems                             |
| `pnpm test:e2e`                                    | Browser tests on desktop and phone. Build first                       |
| `pnpm lhci`                                        | Lighthouse on the mobile preset. Build first                          |
| `pnpm db:generate`                                 | Creates a migration from the Drizzle schema                           |
| `pnpm db:migrate:local`                            | Applies migrations to the local database                              |
| `pnpm db:seed:local`                               | Fills the local database. Add `--reset` to start again                |
| `pnpm db:migrate:preview` · `pnpm db:migrate:prod` | Applies migrations on Cloudflare. Needs `cf auth login`               |
| `pnpm cf-typegen`                                  | Regenerates types after a change to `cloudflare.config.ts`            |

## Deploys

The site is at https://oo27-wedding.xarmzon.workers.dev until it has its own domain.

- **Merging to `main`** deploys the live site through Cloudflare Workers Builds.
- **Pushing any other branch** deploys a preview at its own address, with the preview database and photo storage. All
  previews share that data.

Database migrations don't run on deploy. After merging a change that adds one, run `pnpm db:migrate:prod`. For a preview,
run `pnpm db:migrate:preview`.

## Find your way around

| Path                             | What lives there                                               |
| -------------------------------- | -------------------------------------------------------------- |
| [`apps/web`](apps/web)           | The app: public site, `/admin` and `/api`                      |
| [`packages/ui`](packages/ui)     | shadcn/ui components, colours and fonts                        |
| [`packages/db`](packages/db)     | Drizzle schema and D1 migrations                               |
| [`packages/core`](packages/core) | Rules shared by browser and server, such as money formatting   |
| [`tooling`](tooling)             | Shared TypeScript and Biome settings                           |
| [`docs`](docs)                   | Specs, seed content and the [decisions log](docs/DECISIONS.md) |
| [`design`](design)               | The approved design, for reference only                        |

**Built with** TanStack Start, React, Tailwind CSS and shadcn/ui, on Cloudflare Workers, D1 and R2.

## The bar we hold

CI checks every pull request for:

- Lighthouse 100 for performance, accessibility, best practices and SEO, on mobile
- no layout shift, and the largest element painted within 1.8 s
- at most 120 KB of gzipped JavaScript on the home page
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
