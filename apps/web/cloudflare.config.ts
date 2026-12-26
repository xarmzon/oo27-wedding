import { bindings, defineConfig, triggers } from 'cf/config';

/** Database IDs are not secret. The migration scripts in package.json use the same ones. */
const databases = {
  production: { name: 'oo27-prod', id: '1b52566b-c792-4a4f-b22f-3ecb32651ad0' },
  preview: { name: 'oo27-preview', id: 'db1ef724-c5eb-4022-9375-b93d5c459f29' },
  // Simulated on this machine. The ID exists on no Cloudflare account.
  local: { name: 'oo27-preview', id: '00000000-0000-4000-8000-000000000027' },
};

/** Shown in the page, so not secret. */
const turnstileSiteKey = {
  production: '0x4AAAAAAHACepFOnTJRV6Tc',
  test: '1x00000000000000000000AA',
};

/**
 * One Worker serves the site, the admin and the API. `main` deploys production; every other
 * branch deploys a Worker Preview, which uses the preview database and bucket. Local
 * development uses the preview names too, simulated on this machine.
 */
export default defineConfig(({ isPreview, mode }) => {
  const isProduction = mode === 'production' && !isPreview;
  const database =
    mode === 'development'
      ? databases.local
      : isProduction
        ? databases.production
        : databases.preview;

  return {
    worker: {
      name: 'oo27-wedding',
      entrypoint: './src/server.ts',
      compatibilityDate: '2026-12-22',
      compatibilityFlags: ['nodejs_compat'],
      observability: { enabled: true },
      domains: ['oobecomingadelolas.com.ng'],
      // Naming a domain turns these off by default. Previews and the first address still need them.
      workersDev: true,
      previewUrls: true,
      // 03:00 in Lagos. See src/server/services/clean-storage.ts. Cloudflare refuses a preview that
      // has a schedule.
      triggers: isPreview ? [] : [triggers.scheduled({ schedule: '0 2 * * *' })],
      env: {
        DB: bindings.d1(database),
        MEDIA: bindings.r2({ name: isProduction ? 'oo27-media' : 'oo27-media-preview' }),
        IMAGES: bindings.images(),
        STORAGE_PLAN: bindings.text(isProduction ? 'production' : 'preview'),
        RL_PUBLIC: bindings.rateLimit({
          namespace: isProduction ? '2701' : '2702',
          simple: { limit: 10, period: 60 },
        }),
        // A guest votes on every question in one go, and a family shares one connection.
        RL_VOTES: bindings.rateLimit({
          namespace: isProduction ? '2703' : '2704',
          simple: { limit: 60, period: 60 },
        }),
        ASSETS: bindings.assets(),
        // Everywhere but production uses Cloudflare's public test keys, which let everyone through.
        // Production's TURNSTILE_SECRET and HASH_SALT are secrets, set on the Worker.
        TURNSTILE_SITE_KEY: bindings.text(turnstileSiteKey[isProduction ? 'production' : 'test']),
        TURNSTILE_SECRET: !isProduction && bindings.text('1x0000000000000000000000000000000AA'),
        HASH_SALT: !isProduction && bindings.text('not-a-secret'),
        // Neither value is secret: both show up in the login address. See docs/ACCESS.md.
        ACCESS_TEAM_DOMAIN: bindings.text('https://purple-smoke-da41.cloudflareaccess.com'),
        ACCESS_AUD: bindings.text(
          '3c7d4e8fb9e2cd7bc2edc37868c78dfc8e0c22a7064e8b6714788e2303b7bcae',
        ),
        // The local admin sign-in, from .dev.vars. Deployed Workers never have it.
        DEV_ADMIN_EMAIL: mode === 'development' && bindings.secret(),
      },
    },
  };
});
