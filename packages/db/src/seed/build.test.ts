import { readdirSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildReset, buildSeed } from './build.ts';

const migrations = new URL('../../migrations/', import.meta.url);

let db: DatabaseSync;
const value = (sql: string) => Object.values(db.prepare(sql).get() ?? {})[0];
const run = (statements: string[]) => db.exec(statements.join(';\n'));

beforeEach(() => {
  db = new DatabaseSync(':memory:');
  db.exec('pragma foreign_keys = on');
  for (const file of readdirSync(migrations)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    db.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
});

describe('content', () => {
  beforeEach(() => run(buildSeed({ samples: false })));

  it.each([
    ['story_milestones', 6],
    ['memories', 6],
    ['moments', 6],
    ['squad_members', 8],
    ['faqs', 9],
    ['travel_tabs', 4],
    ['travel_items', 16],
    ['colours', 7],
    ['love_notes', 12],
    ['quiz_questions', 15],
    ['likely_questions', 8],
    ['predictions', 3],
    ['aso_packages', 3],
    ['puzzle_images', 3],
  ])('loads every row of %s', (table, rows) => {
    expect(value(`select count(*) from ${table}`)).toBe(rows);
  });

  it('has no made-up guests, so it is safe for production', () => {
    for (const table of [
      'signups',
      'aso_orders',
      'wishes',
      'songs',
      'scores',
      'likely_votes',
      'expenses',
      'budgets',
      'calculations',
      'tasks',
      'notes',
    ]) {
      expect(value(`select count(*) from ${table}`), table).toBe(0);
    }
  });

  it('points every quiz question at a real answer', () => {
    expect(value('select count(*) from quiz_questions where correct_index < 0')).toBe(0);
  });

  it('keeps accents, apostrophes and question marks intact', () => {
    expect(value("select count(*) from love_notes where text like 'Ẹ ó dàgbà%'")).toBe(1);
    expect(value("select count(*) from faqs where question = 'Is this the invitation?'")).toBe(1);
  });

  it('stores unlock times in UTC', () => {
    // Midnight in Lagos is 23:00 UTC the day before.
    expect(value('select unlock_at from memories where n = 2')).toBe('2027-01-25T23:00:00.000Z');
  });

  it('holds wishes and songs for approval', () => {
    expect(
      JSON.parse(String(value("select value from settings where key = 'moderation'"))),
    ).toEqual({ wishes: 'pre', songs: 'pre' });
  });
});

describe('samples', () => {
  beforeEach(() => run(buildSeed({ samples: true })));

  it('adds the guests ADMIN.md asks for', () => {
    expect(value('select count(*) from signups')).toBe(40);
    expect(value('select count(*) from aso_orders')).toBe(15);
    expect(value('select count(distinct status) from aso_orders')).toBe(5);
    expect(value('select count(*) from wishes')).toBe(10);
    expect(value('select count(*) from wishes where flagged')).toBe(2);
  });

  it('marks every guest row as a sample', () => {
    const tables = db
      .prepare(
        "select m.name from sqlite_master m join pragma_table_info(m.name) c where m.type = 'table' and c.name = 'is_sample'",
      )
      .all();
    expect(tables).toHaveLength(14);
    for (const { name } of tables) {
      expect(value(`select count(*) from ${name}`), String(name)).toBeGreaterThan(0);
      expect(value(`select count(*) from ${name} where not is_sample`), String(name)).toBe(0);
    }
  });

  it('only uses phone numbers reserved for fiction', () => {
    for (const table of ['signups', 'aso_orders']) {
      expect(value(`select count(*) from ${table} where phone_e164 not like '+447700900___'`)).toBe(
        0,
      );
    }
  });

  it('keeps totals consistent', () => {
    expect(value('select count(*) from aso_orders where total_kobo <> qty * unit_price_kobo')).toBe(
      0,
    );
    expect(
      value(
        'select count(*) from songs s where votes <> (select count(*) from song_votes v where v.song_id = s.id)',
      ),
    ).toBe(0);
  });

  it('can be reset and loaded again', () => {
    run([...buildReset(), ...buildSeed({ samples: true })]);
    expect(value('select count(*) from signups')).toBe(40);
  });
});
