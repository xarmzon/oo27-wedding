# Prompt to paste into Claude Code

Run Claude Code from the repo root (this folder). Paste:

---

Read `CLAUDE.md`, then `docs/PLAN.md`, `docs/ADMIN.md`, `docs/DATA.md` and `docs/DESIGN.md`. Look at `design/screens/` and skim `design/reference/` and `docs/seed/seed.json`.

Then do **Phase 0** of `docs/PLAN.md`:

1. Before installing anything, check the current docs for TanStack Start on Cloudflare Workers (Cloudflare framework guide, prerendering, selective SSR), shadcn's TanStack Start and monorepo installation, and Drizzle + D1. Load any installed TanStack or Cloudflare skills.
2. Propose the exact scaffold commands and the workspace tree in one short message, then go ahead unless something in the docs conflicts with the plan.
3. Create the Cloudflare resources (D1 preview + prod, R2 preview + prod) with the CLI. Ask me before anything that needs my Cloudflare login or dashboard access (Workers Builds Git connection, Access application, deploy hook, secrets).
4. Finish with the Phase 0 "Done when" checks and a summary.

After I review, continue with **Phase 1 (the admin)**. Don't start Phase 2 until I say so.

---

## Things you'll need to do by hand in the Cloudflare dashboard

- Connect the Git repo to Workers Builds (production branch `main`) and set the build variables `SITE_URL` and `BUILD_TOKEN`.
- Create a Deploy Hook (Worker → Settings → Builds → Deploy Hooks) and save its URL as the `DEPLOY_HOOK_URL` secret.
- Zero Trust → Access → Applications → Self-hosted: path `/admin*` on the site hostname. Policy: your emails, login with a one-time PIN. Copy the **AUD** tag into the `ACCESS_AUD` secret and the team domain into `ACCESS_TEAM_DOMAIN`.
- Turnstile: create a widget for the domain. Site key → `VITE_TURNSTILE_SITE_KEY`, secret → `TURNSTILE_SECRET`.
- Enable Image Transformations on the zone (for resized R2 photos).
