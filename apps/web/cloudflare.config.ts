import { bindings, defineConfig } from 'cf/config';

/** `cf d1 migrations` finds a database by ID, so local development needs one. It exists nowhere else. */
const localDatabaseId = '00000000-0000-4000-8000-000000000027';

/**
 * One Worker serves the site, the admin and the API. `main` deploys production; every other
 * branch deploys a Worker Preview, which uses the preview database and bucket. Local
 * development uses the preview names too, simulated on this machine.
 */
export default defineConfig(({ isPreview, mode }) => {
  const isProduction = mode === 'production' && !isPreview;

  return {
    worker: {
      name: 'oo27-wedding',
      entrypoint: '@tanstack/react-start/server-entry',
      compatibilityDate: '2026-12-22',
      compatibilityFlags: ['nodejs_compat'],
      observability: { enabled: true },
      env: {
        DB: bindings.d1({
          name: isProduction ? 'oo27-prod' : 'oo27-preview',
          ...(mode === 'development' && { id: localDatabaseId }),
        }),
        MEDIA: bindings.r2({ name: isProduction ? 'oo27-media' : 'oo27-media-preview' }),
        RL_PUBLIC: bindings.rateLimit({
          namespace: isProduction ? '2701' : '2702',
          simple: { limit: 10, period: 60 },
        }),
        ASSETS: bindings.assets(),
      },
    },
  };
});
