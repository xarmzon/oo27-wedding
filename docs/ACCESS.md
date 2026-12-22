# Admin sign-in

Two locks protect the admin:

1. **Cloudflare Access** shows a login page in front of `/admin`, and emails a one-time code.
2. **`requireAdmin`** checks that sign-in again inside every admin server function. Those requests don't go to `/admin`,
   so the login page alone would leave them open.

Until the settings below exist, `requireAdmin` refuses everyone.

## Set it up on Cloudflare

1. In **Zero Trust → Access → Applications**, add a self-hosted application for `/admin*` on the site's hostname.
2. Add a policy that allows the admins' email addresses, with **One-time PIN** as the login method.
3. Give the Worker these values:

| Name | Value |
|---|---|
| `ACCESS_TEAM_DOMAIN` | `https://<team>.cloudflareaccess.com`, with no slash at the end |
| `ACCESS_AUD` | The application's AUD tag |
| `ADMIN_EMAILS` | The same email addresses, separated by commas |

To add or remove an admin, change both the Access policy and `ADMIN_EMAILS`. Never put the addresses in this repository:
it is public.

## On your own machine

Copy `apps/web/.dev.vars.example` to `apps/web/.dev.vars` and put your email in it. This only works in a development
build.

## Adding an admin server function

Put it in `apps/web/src/server/admin/` and start it with `createServerFn().middleware([requireAdmin])`. A test fails if
one is missing.
