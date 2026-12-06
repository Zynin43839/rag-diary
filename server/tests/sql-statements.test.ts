import { describe, expect, test } from 'bun:test';
import { splitStatements } from '../src/lib/sql-statements';

describe('splitStatements', () => {
    test('splits plain statements', () => {
        const out = splitStatements('select 1;\nselect 2;');
        expect(out).toEqual(['select 1', 'select 2']);
    });

    test('keeps a dollar-quoted function body whole', () => {
        const sql = `create or replace function f() returns void
language plpgsql
as $$
begin
  perform 1;
  perform 2;
end;
$$;`;
        const out = splitStatements(sql);
        expect(out).toHaveLength(1);
        expect(out[0]).toContain('perform 2;');
    });

    test('does not split on a semicolon inside a string', () => {
        const out = splitStatements("insert into t values ('a;b');");
        expect(out).toEqual(["insert into t values ('a;b')"]);
    });

    test('does not split on a semicolon inside a line comment', () => {
        const out = splitStatements('-- one; two\nselect 1;');
        expect(out).toHaveLength(1);
        expect(out[0]).toContain('select 1');
    });

    test('drops top-level transaction control', () => {
        const out = splitStatements('begin;\nselect 1;\ncommit;');
        expect(out).toEqual(['select 1']);
    });

    test('drops transaction control in mixed case and with whitespace', () => {
        const out = splitStatements('  BEGIN ;\nselect 1;\n  Commit ;');
        expect(out).toEqual(['select 1']);
    });

    test('keeps a begin that belongs to a function body', () => {
        const out = splitStatements(`create function g() returns int as $$
begin
  return 1;
end;
$$ language plpgsql;`);
        expect(out).toHaveLength(1);
        expect(out[0]).toContain('return 1');
    });

    test('runs against the real palette migration without emitting BEGIN', () => {
        const text = require('node:fs').readFileSync(
            require('node:path').join(import.meta.dir, '..', 'migrations', '2026-11-27_palette_v5_contrast.sql'),
            'utf8'
        ) as string;
        const out = splitStatements(text);
        expect(out.some((statement) => /^begin$/i.test(statement.trim()))).toBe(false);
        expect(out.some((statement) => /^commit$/i.test(statement.trim()))).toBe(false);
    });
});
