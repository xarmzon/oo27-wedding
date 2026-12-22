import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { buildReset, buildSeed } from './build.ts';

/**
 * Fills a database with the starting content.
 *
 *   pnpm db:seed:local            content and sample guests, on this machine
 *   pnpm db:seed:preview          the same, on the preview database
 *   pnpm db:seed:prod             content only
 *
 * It refuses to touch a database that already has content. `--reset` empties a local or preview
 * database first. Production can't be reset.
 */
const databases = {
  local: '00000000-0000-4000-8000-000000000027',
  preview: 'db1ef724-c5eb-4022-9375-b93d5c459f29',
  prod: '1b52566b-c792-4a4f-b22f-3ecb32651ad0',
} as const;

const MAX_SQL_BYTES = 100_000;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { reset: { type: 'boolean', default: false } },
});
const target = positionals[0];
if (target !== 'local' && target !== 'preview' && target !== 'prod') {
  fail('Say which database to seed: local, preview or prod.');
}
if (target === 'prod' && values.reset) fail('Production holds real guests, so it can’t be reset.');

function query(sql: string): string {
  const args = ['exec', 'cf', 'd1', 'raw', databases[target as keyof typeof databases]];
  if (target === 'local') args.push('--local');
  // cf keeps local databases next to cloudflare.config.ts, so it runs from the app's folder.
  const { status, stdout, stderr } = spawnSync('pnpm', [...args, '--sql', sql], {
    cwd: new URL('../../../../apps/web', import.meta.url),
    encoding: 'utf8',
  });
  if (status !== 0) fail(`${stderr}\n${stdout}`.trim());
  return stdout;
}

const count = /"rows":\s*\[\s*\[\s*(\d+)/.exec(query('select count(*) from settings'))?.[1];
if (count === undefined) fail('Could not read the database. Have the migrations run?');
if (count !== '0' && !values.reset) {
  fail(
    target === 'prod'
      ? 'Production already has content. Edit it in the admin.'
      : `The ${target} database already has content. Add --reset to replace everything in it.`,
  );
}

const statements = [
  ...(values.reset ? buildReset() : []),
  ...buildSeed({ samples: target !== 'prod' }),
];
const sql = statements.join(';\n');
if (Buffer.byteLength(sql) > MAX_SQL_BYTES) {
  fail(`The seed is ${Buffer.byteLength(sql)} bytes, over the ${MAX_SQL_BYTES} byte limit.`);
}
// One call runs as one batch, so the seed either loads completely or not at all.
query(sql);
console.log(
  `Seeded ${target}: ${target === 'prod' ? 'content only' : 'content and sample guests'}.`,
);
