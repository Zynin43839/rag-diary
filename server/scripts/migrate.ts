/**
 * Apply the SQL files in server/migrations/ in order, recording what ran.
 *
 *   bun run migrate                     status: which files are applied, pending or changed
 *   bun run migrate --dry-run           the same, with the statement count per pending file
 *   bun run migrate --apply <file>      apply one file inside a transaction, then verify
 *   bun run migrate --apply-all --yes   apply every pending file in name order
 *   bun run migrate --baseline --yes    mark every current file as applied without running it
 *   bun run migrate --verify            exit 1 when a file is unapplied or its checksum moved
 *
 * Why one file at a time by default: this database was built by hand before the
 * folder existed, so a blind run would re-execute old migrations that are not all
 * idempotent. Baseline records that history once; every later change is applied by
 * name, and --verify turns a forgotten migration into a failed step instead of a
 * 500 on the first AI request.
 *
 * Needs SUPABASE_DB_URL in server/.env (or the environment). Without it the script
 * explains what is missing and exits 1.
 */
import dotenv from 'dotenv';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

import { splitStatements } from '../src/lib/sql-statements.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SERVER_DIR = join(__dirname, '..');
const MIGRATIONS_DIR = join(SERVER_DIR, 'migrations');

dotenv.config({ path: join(SERVER_DIR, '..', '.env') });
dotenv.config({ path: join(SERVER_DIR, '.env'), override: true });

type SqlClient = ReturnType<typeof postgres>;

const HELP = `Usage: bun run migrate [option]

  (no option)            show which files are applied, pending or changed
  --dry-run              the same, with a statement count for each pending file
  --apply <file>         apply one migration file, then run the schema probes
  --apply-all --yes      apply every pending file in name order
  --baseline --yes       record every current file as applied without running it
  --baseline --before <file> --yes
                         record only the files that sort before <file>
  --verify               exit 1 if a file is unapplied or its checksum changed

Environment: SUPABASE_DB_URL (server/.env or the shell).`;

function readMigrations() {
    return readdirSync(MIGRATIONS_DIR)
        .filter((name) => name.endsWith('.sql'))
        .sort()
        .map((name) => {
            const text = readFileSync(join(MIGRATIONS_DIR, name), 'utf8');
            return {
                name,
                text,
                checksum: createHash('sha256').update(text).digest('hex').slice(0, 16),
                statements: splitStatements(text).length,
            };
        });
}

type Migration = ReturnType<typeof readMigrations>[number];
type AppliedRow = { name: string; checksum: string; applied_at: string };

/** Objects the application calls. A migration that adds one should add a probe. */
const PROBES: Array<{ label: string; sql: string }> = [
    {
        label: 'table ai_consent_events',
        sql: `select to_regclass('public.ai_consent_events') is not null as ok`,
    },
    {
        label: 'column diary_entries.is_sample',
        sql: `select count(*) = 1 as ok from information_schema.columns
              where table_schema = 'public' and table_name = 'diary_entries'
                and column_name = 'is_sample'`,
    },
    {
        label: 'function match_diary_entries(..., match_sample_only)',
        sql: `select count(*) >= 1 as ok from pg_proc
              where pronamespace = 'public'::regnamespace and proname = 'match_diary_entries'
                and pg_get_function_arguments(oid) like '%match_sample_only%'`,
    },
    {
        label: 'function search_diary_entries(..., match_sample_only)',
        sql: `select count(*) >= 1 as ok from pg_proc
              where pronamespace = 'public'::regnamespace and proname = 'search_diary_entries'
                and pg_get_function_arguments(oid) like '%match_sample_only%'`,
    },
];

async function tableExists(sql: SqlClient): Promise<boolean> {
    const [{ present }] = await sql`
        select to_regclass('public.schema_migrations') is not null as present`;
    return Boolean(present);
}

async function ensureTable(sql: SqlClient) {
    await sql`create table if not exists public.schema_migrations (
        name text primary key,
        checksum text not null,
        applied_at timestamptz not null default now())`;
    // Private by default: the API has no reason to read it, and RLS keeps it out
    // of reach even if a policy elsewhere is too broad.
    await sql`alter table public.schema_migrations enable row level security`;
}

async function appliedRows(sql: SqlClient): Promise<AppliedRow[]> {
    if (!(await tableExists(sql))) return [];
    const rows = await sql`
        select name, checksum, applied_at::text from public.schema_migrations order by name`;
    return rows as unknown as AppliedRow[];
}

async function applyFile(sql: SqlClient, file: Migration) {
    console.log(`Applying ${file.name} (${file.statements} statements)`);
    await sql.begin(async (tx) => {
        const statements = splitStatements(file.text);
        for (let i = 0; i < statements.length; i++) {
            const preview = statements[i].replace(/\s+/g, ' ').slice(0, 64);
            await tx.unsafe(statements[i]);
            console.log(`  [${i + 1}/${statements.length}] ${preview}`);
        }
        await tx`insert into public.schema_migrations (name, checksum)
                 values (${file.name}, ${file.checksum})`;
    });
    console.log(`Applied ${file.name}`);
}

async function runProbes(sql: SqlClient): Promise<number> {
    let failed = 0;
    for (const probe of PROBES) {
        const rows = await sql.unsafe(probe.sql);
        const ok = Boolean((rows[0] as { ok?: boolean } | undefined)?.ok);
        console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${probe.label}`);
        if (!ok) failed++;
    }
    return failed;
}

const args = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const valueOf = (flag: string) => {
    const index = args.indexOf(flag);
    return index >= 0 ? args[index + 1] : undefined;
};

if (has('--help') || has('-h')) {
    console.log(HELP);
    process.exit(0);
}

const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) {
    console.error('Missing SUPABASE_DB_URL.');
    console.error('Add the connection string from Supabase -> Project Settings -> Database to server/.env:');
    console.error('  SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres');
    process.exit(1);
}

let dbHost = '(unparsed)';
try {
    dbHost = new URL(dbUrl).host;
} catch {
    // Keep the label; the connection error below will say what is wrong.
}

const migrations = readMigrations();
const sql = postgres(dbUrl, { prepare: false, max: 1, ssl: 'require' });

try {
    if (!(await tableExists(sql)) && (has('--apply') || has('--apply-all') || has('--baseline'))) {
        await ensureTable(sql);
    }

    let rows = await appliedRows(sql);
    const recorded = new Map(rows.map((row) => [row.name, row]));

    if (has('--baseline')) {
        if (!has('--yes')) {
            console.error(`Refusing to baseline ${migrations.length} files without --yes.`);
            console.error('Use it once, after confirming these objects already exist in the database.');
            process.exit(1);
        }
        // The two files that still need to run must stay out of the baseline, or
        // --apply would see them as recorded and skip the very work being done.
        const before = valueOf('--before');
        let range = migrations;
        if (before) {
            const cutoff = migrations.findIndex(
                (item) => item.name === before || item.name === `${before.replace(/\.sql$/, '')}.sql`
            );
            if (cutoff < 0) {
                console.error(`--before ${before} does not name a migration file.`);
                process.exit(1);
            }
            range = migrations.slice(0, cutoff);
        }
        let added = 0;
        for (const file of range) {
            if (recorded.has(file.name)) continue;
            await sql`insert into public.schema_migrations (name, checksum)
                      values (${file.name}, ${file.checksum})
                      on conflict (name) do nothing`;
            added++;
        }
        const label = before ? `${added} of ${range.length} file(s) before ${before}` : `${added} file(s)`;
        console.log(`Baseline recorded ${label} on ${dbHost}. Nothing was executed.`);
        rows = await appliedRows(sql);
        recorded.clear();
        for (const row of rows) recorded.set(row.name, row);
    }

    if (has('--apply')) {
        const target = valueOf('--apply');
        if (!target) {
            console.error('--apply needs a file name, for example --apply 2026-12-03_ai_consent.sql');
            process.exit(1);
        }
        const file = migrations.find(
            (item) => item.name === target || item.name === `${target.replace(/\.sql$/, '')}.sql`
        );
        if (!file) {
            console.error(`No migration named ${target}. Files: ${migrations.map((m) => m.name).join(', ')}`);
            process.exit(1);
        }
        if (recorded.has(file.name)) {
            console.log(`${file.name} is already recorded as applied. Nothing to do.`);
        } else {
            await applyFile(sql, file);
            recorded.set(file.name, { name: file.name, checksum: file.checksum, applied_at: '' });
        }
    }

    if (has('--apply-all')) {
        if (!has('--yes')) {
            console.error('Refusing to apply every pending file without --yes.');
            console.error('For a production database that was built by hand, use --baseline once, then --apply <file>.');
            process.exit(1);
        }
        const queue = migrations.filter((file) => !recorded.has(file.name));
        console.log(`Applying ${queue.length} pending file(s) on ${dbHost}`);
        for (const file of queue) {
            await applyFile(sql, file);
            recorded.set(file.name, { name: file.name, checksum: file.checksum, applied_at: '' });
        }
    }

    rows = await appliedRows(sql);
    const nowRecorded = new Map(rows.map((row) => [row.name, row]));
    const pending = migrations.filter((file) => !nowRecorded.has(file.name));
    const changed = migrations.filter(
        (file) => nowRecorded.has(file.name) && nowRecorded.get(file.name)!.checksum !== file.checksum
    );

    console.log(`\nMigration status on ${dbHost}`);
    for (const file of migrations) {
        const row = nowRecorded.get(file.name);
        const mark = !row ? 'PENDING' : row.checksum !== file.checksum ? 'CHANGED' : 'applied';
        const extra = has('--dry-run') && !row ? `  ${file.statements} statements` : '';
        console.log(`  ${mark.padEnd(8)} ${file.name}${extra}`);
    }

    if (has('--apply') || has('--apply-all') || has('--verify') || has('--baseline')) {
        console.log('\nSchema probes');
        const failed = await runProbes(sql);
        if (failed > 0) {
            console.error(`\n${failed} probe(s) failed: the database is missing objects the code calls.`);
            process.exitCode = 1;
        }
    }

    if (has('--verify') && (pending.length > 0 || changed.length > 0)) {
        console.error(`\n${pending.length} pending, ${changed.length} changed. Apply before deploying.`);
        process.exitCode = 1;
    }
} catch (error) {
    console.error('\nFailed:', (error as Error).message);
    process.exitCode = 1;
} finally {
    await sql.end();
}
