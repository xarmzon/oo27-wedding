# Values and secrets on Cloudflare

Every setting the site reads from Cloudflare: where it lives, how to change it, and what was changed when. Update this
file in the same pull request as any new or changed value.

**This repository is public.** Write down the names of secrets here, never their values, and never an email address.

## Where a value can live

| Place | For | Takes effect |
|---|---|---|
| `apps/web/cloudflare.config.ts` | Values anyone may see | When the pull request is merged |
| Worker secret | Private values the live site reads | Straight away |
| Build variable | Values only the build reads | On the next build |
| `apps/web/.dev.vars` | Your own machine. Git ignores it | When the dev server restarts |

Never give a value in `cloudflare.config.ts` the same name as a production secret. Deploying it **deletes the secret**.

## Every value

| Name | Where | What it does | If it is missing |
|---|---|---|---|
| `ACCESS_TEAM_DOMAIN` | `cloudflare.config.ts` | The address of the admin sign-in | Nobody can use the admin |
| `ACCESS_AUD` | `cloudflare.config.ts` | Which Access application guards the admin | Nobody can use the admin |
| `ADMIN_EMAILS` | Secret, for production and for the Previews Base | Who may use the admin | Nobody can use the admin |
| `TURNSTILE_SITE_KEY` | `cloudflare.config.ts` | The public half of the spam check | Guests can’t send forms |
| `TURNSTILE_SECRET` | Production secret | The private half of the spam check | Guests can’t send forms |
| `HASH_SALT` | Production secret | Scrambles guests’ internet addresses before they are stored | Guests can’t send forms |
| `BUILD_TOKEN` | Production secret **and** build variable, the same value | Lets the build read your saved content | The build uses the sample content, or stops if the two differ |
| `DEPLOY_HOOK_URL` | Production secret | Starts a build when you press Publish | Publish doesn’t work |
| `SITE_URL` | Build variable | Where the build reads the content | It uses the live site, which is right |
| `RL_PUBLIC` | `cloudflare.config.ts` | How many forms one internet connection may send: 10 a minute | Guests can’t send forms |
| `RL_VOTES` | `cloudflare.config.ts` | How many votes one internet connection may send: 60 a minute | Guests can’t vote |
| `STORAGE_PLAN` | `cloudflare.config.ts` | How much photo storage may be used. See [STORAGE.md](STORAGE.md) | – |
| `DEV_ADMIN_EMAIL` | `.dev.vars` | Signs you in to the admin on your own machine | The local admin refuses you |

Previews and your own machine use Cloudflare’s public test keys for the spam check, which let everyone through. They
are in `cloudflare.config.ts` and need no setting up.

## Set or change a secret

### In the dashboard

1. Open **Workers & Pages → oo27-wedding → Settings**.
2. Under **Variables and Secrets**, choose **Add**, or edit the one that is there.
3. Choose the type **Secret**, then enter the name exactly as above and its value.
4. Choose **Deploy**. The live site uses it straight away.

Cloudflare never shows a secret again after you save it. Keep a copy in a password manager.

### In the terminal

Run these in `apps/web`. The first line waits for you to paste the value and press Enter. Nothing shows, and the value
stays out of your terminal’s history.

```sh
read -rs VALUE
pnpm exec cf workers secrets update THE_NAME --worker oo27-wedding --type secret_text --text "$VALUE"
unset VALUE
```

To see which secrets exist, by name only:

```sh
pnpm exec cf workers secrets list --worker oo27-wedding
```

To make a long random value and copy it on a Mac:

```sh
openssl rand -hex 32 | pbcopy
```

## Set or change a build variable

1. Open **Workers & Pages → oo27-wedding → Settings → Builds**.
2. Add or edit it under the build variables.
3. Publish from the admin, or retry the last build, to use it.

## Change a value in `cloudflare.config.ts`

Edit the file on a branch, open a pull request and merge it. A value changed only in the dashboard is lost on the next
deploy.

## Recipes

### Turnstile, the spam check

The widget is called `oo27-wedding`, under **Turnstile** in the dashboard. It works on `oobecomingadelolas.com.ng` only,
so forms don’t work on the live site’s `workers.dev` address.

**Set it up again from nothing:**

1. **Turnstile → Add widget**. Name it `oo27-wedding`, add the site’s domain and choose **Managed**.
2. Put the site key in `cloudflare.config.ts`, as `turnstileSiteKey.production`.
3. Save the secret key as the Worker secret `TURNSTILE_SECRET`.

**Replace the secret key**, for example if it leaked:

1. Open the widget, then **Settings → Rotate Secret Key**.
2. Save the new key as `TURNSTILE_SECRET`. The old one works for two more hours, so guests notice nothing.

**Move to another domain:** add the new domain to the widget before the site moves.

### Limits: `RL_PUBLIC` and `RL_VOTES`

Change `limit` in `cloudflare.config.ts`. `period` can only be 10 or 60 seconds. Each limit needs a `namespace` number of
its own in this Cloudflare account, and there is nothing to create in the dashboard.

### `HASH_SALT`

Any long random value. Set it once and leave it. After a change, stored hashes no longer match new ones, so people could
vote a second time.

### Publish: `BUILD_TOKEN` and `DEPLOY_HOOK_URL`

See [Turning on Publish](DATA.md#turning-on-publish). To replace the token, change the secret and the build variable
together. A build between the two stops, and the site stays as it was.

### Admins: `ADMIN_EMAILS`

See [Add or remove an admin](ACCESS.md#add-or-remove-an-admin).

## Check that it worked

- **Any form:** send one on the live site.
- **If guests see “That didn’t work”:** open **Workers & Pages → oo27-wedding → Observability**. A missing or wrong key is
  named there: “TURNSTILE_SECRET and HASH_SALT must be set” or “Turnstile refused TURNSTILE_SECRET”.
- **Publish:** press it. The Publish page says when the site is live.

## What was changed

Newest first. Names only, never values.

| Date | Change |
|---|---|
| 26 Dec 2026 | Added the limit `RL_VOTES` to `cloudflare.config.ts`, for the votes. It starts with the deploy |
| 24 Dec 2026 | Created the Turnstile widget `oo27-wedding` for `oobecomingadelolas.com.ng` |
| 24 Dec 2026 | Added the production secrets `TURNSTILE_SECRET` and `HASH_SALT` |
| 24 Dec 2026 | Added `TURNSTILE_SITE_KEY` to `cloudflare.config.ts` |
| Before | `ADMIN_EMAILS`, `BUILD_TOKEN` and `DEPLOY_HOOK_URL` were already set |
