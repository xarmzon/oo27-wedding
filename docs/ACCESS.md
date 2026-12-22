# Admin sign-in

Two locks protect the admin:

1. **Cloudflare Access** shows a login page in front of `/admin`, and emails a one-time code.
2. **`requireAdmin`** checks that sign-in again inside every admin server function. Those requests don't go to `/admin`,
   so the login page alone would leave them open.

If a setting below is missing, `requireAdmin` refuses everyone.

## What is set up on Cloudflare

- **Zero Trust → Access → Applications → O & O wedding admin** covers `/admin` on the domain, the
  `workers.dev` address and every preview.
  Its policy lists the admins' email addresses. A sign-in lasts seven days.
- The Worker has these values:

| Name | Where it is set | Value |
|---|---|---|
| `ACCESS_TEAM_DOMAIN` | `cloudflare.config.ts` | `https://<team>.cloudflareaccess.com`, with no slash at the end |
| `ACCESS_AUD` | `cloudflare.config.ts` | The application's AUD tag |
| `ADMIN_EMAILS` | Secret, for production and for the Previews Base | The same email addresses, separated by commas |

Deploys keep the secret. A preview copies it when it is first created, so a change reaches new previews only.

## Add or remove an admin

1. Edit the policy on the Access application.
2. Change `ADMIN_EMAILS` under **Workers → oo27-wedding → Settings**, for both **Production** and **Previews Base**.

Never put the addresses in this repository: it is public.

## Move to another domain

Add `<domain>/admin` to the Access application **before** the domain goes live. If the team name changes, update
`ACCESS_TEAM_DOMAIN` too.

## On your own machine

Copy `apps/web/.dev.vars.example` to `apps/web/.dev.vars` and put your email in it. This only works in a development
build.

## Adding an admin server function

Put it in `apps/web/src/server/admin/` and start it with `createServerFn().middleware([requireAdmin])`. A test fails if
one is missing.
