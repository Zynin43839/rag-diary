# Vercel readiness checklist

Built on 26 Nov 2026 from the platform documentation and one published practice
collection, then measured against this repository. Every row says how it was checked, so
the next person can re-run the check rather than trust this file.

**Sources read for this list**

| Source | What it governs here |
| --- | --- |
| [Vercel: Functions limits](https://vercel.com/docs/functions/limitations) | bundle 250 MB, body and response 4.5 MB, 1,024 file descriptors, 300 s default duration, default region, dynamic-import tracing caveat |
| [Vercel: Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js) | `api/` entry, `type: module` for ESM, package-manager precedence, TypeScript in functions |
| [Vercel: supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) | 26.x default and LTS; `engines.node` overrides project settings |
| [Vercel: Bun runtime](https://vercel.com/docs/functions/runtimes/bun) | the preset bundles the server and ships no `node_modules` (D9) |
| [nodebestpractices](https://github.com/goldbergyoni/nodebestpractices) | 1.1 components, 1.2 layers, 1.4 config, 2.4 central errors, 2.7 logger, 2.13 stream errors, 3.13 effects outside functions, 4.4 one Node version, 5.4 lock dependencies, 5.12 stateless, 6.10 validate input, 6.14 payload limit, 6.17 no module loading from a variable |

## Platform limits

| ID | Rule | How it is checked here | Result |
| --- | --- | --- | --- |
| V1 | Function bundle stays under 250 MB uncompressed | `server/node_modules` measured at **80.7 MB** on Windows; the Linux trace adds `@skia-canvas/linux-x64-glibc` instead of the Windows binary | Pass, with room |
| V2 | Request bodies stay under 4.5 MB | note text is capped at 20,000 characters in `note.ts`; the image route takes `{ reroll }` | Pass |
| V3 | Responses stay under 4.5 MB (streamed responses excepted) | illustration measured 70-95 KB; chat streams | Pass |
| V4 | Related routes share one function | one Elysia app exported from `src/index.ts`; there is no `api/` directory | Pass |
| V5 | A native package must be shipped, not assumed | `skia-canvas` is lazily imported and the API runs on the Node runtime (D9). The Bun preset cannot ship it | Pass, documented |
| V6 | No dynamic import with a computed path | both `import()` calls are the literal `"skia-canvas"` | Pass |
| V7 | The build installs what was tested | see V7a/V7b below | **Fixed 26 Nov** |
| V8 | One Node version everywhere | see V8a | **Fixed 26 Nov** |
| V9 | Functions are stateless: no filesystem writes | no write calls in `server/src`; the renderer only reads `paper.jpg` | Pass |
| V10 | No mutable state shared between requests | see V10a | **Fixed 26 Nov** |
| V11 | Functions run near the database | functions were `iad1` (US East), database `eu-central-1`. Moved the API to `fra1`. Medians from this machine, before → after: `/health` 574 → 489 ms, `/health?deep=1` 626 → 396 ms (83 ms warm), authenticated `GET /notes` **1,113 → 420 ms** | **Fixed 26 Nov** |
| V12 | Configuration fails fast | `reportEnv()` at boot, `/health` lists missing names, `/health?deep=1` checks the database | Pass |
| V13 | Secrets live in the environment and are never logged | four variables in project settings; `reportError` writes a JSON line without values | Pass |
| V14 | Durations are known | default 300 s; worst measured: chat 20-70 s, illustration 2.4-2.9 s | Pass |
| V15 | A failure is never a success with an empty body | see V15a | **Open (D10)** |
| V16 | No unused dependency ships | see V16a | **Fixed 26 Nov** |
| V17 | An asset the code reads is actually bundled | the function log said `[image] paper texture missing, painting on a flat sheet`; the texture is now a generated module, and no warning appears in the production log after the fix | **Fixed 26 Nov** |

### The rows that were not true

**V7a - two lockfiles, and the one that won was incomplete.** `server/` held both
`bun.lock` and `package-lock.json`. Vercel's documented order picks `package-lock.json`
before `bun.lock`, so builds ran `npm install`, and that lock had **37 entries and no
`skia-canvas`** - a direct dependency. The build worked only because `npm install`
resolves missing entries from the registry, which means the deployed tree could drift
from the tested one on any release. Both `package-lock.json` files are deleted, so
`bun.lock` is the only source and the host installs what the repository pins. Verified
in the next preview build log: `bun install v1.3.14`, the same version as this machine,
finishing in 12 s.

**V8a - three Node versions in one project.** CI ran Node 22, Vercel ran 26.x, and
neither `package.json` declared anything. Both packages now carry
`"engines": { "node": "26.x" }` and the CI job was moved to 26, which is what Vercel
lists as the current default LTS.

**V10a - one generator for every request.** `withSeed` swapped a module-level RNG, so
two renders in one instance interleaved. Measured before the fix: two parallel seeded
sequences differed from their sequential results; after moving the generator into an
`AsyncLocalStorage` context the same probe passes. `server/tests/image-rng.test.ts`
keeps it that way. (The byte-level determinism question is separate: on Bun two
same-seed renders differ by 2.79% of pixels at most 9/255, while production on Node
returned identical bytes twice. The tests therefore assert sequence isolation, not
pixel equality.)

**V15a - the streaming error path.** `/chat` commits `200` before the first token, so a
provider failure reaches the browser as an empty body. Recorded as D10 with the log line
that proves it (`RetryError ... 429 RESOURCE_EXHAUSTED`).

**V16a - four dependencies nobody imports.** `cors`, `file-type` and `zod` had no import
in `src`, `scripts` or `tests`; `postgres` is used only by `scripts/apply-schema.ts` and
therefore belongs in `devDependencies`. Removing them from the function's dependency
list drops four packages from the bundle and from the install.

**V11a - the functions were on the wrong continent.** `serverlessFunctionRegion` was
`iad1`; the Supabase project is `eu-central-1`. Baseline medians measured from this
machine: `/health` 574 ms, `/health?deep=1` 626 ms, authenticated `GET /notes`
1,113 ms. The API now runs in `fra1`: the same medians are 489 ms, 396 ms (83 ms on a
warm instance) and **420 ms**. The authenticated read, which pays two database round
trips, improved by 62%.

**V17a - the texture was never in the bundle.** The renderer built the texture path at
run time, so no tracer could see it. A one-time warning was added, deployed, and it
fired on the first render: `[image] paper texture missing, painting on a flat sheet:
/var/task/server/src/lib/image/paper.jpg`. The texture is now generated into
`paper.data.ts` by `design-notes/emit_paper.py` (338,137 bytes in, round-trip sha256
`5695d4e02d0e1cdf`) and decoded once per instance. After the fix the production log has
no warning, and the illustration payload moved from ~70 KB to ~96 KB because the grain
is really there. This also removed the last filesystem read and the `import.meta.dir`
branch from the server.

## Structure (the "spaghetti" question)

Rules from nodebestpractices 1.1 and 1.2. Measured, not judged:

| ID | Observation | Measurement | Severity |
| --- | --- | --- | --- |
| S1 | **Closed 27 Nov.** `design-notes/moods.json` generates the server's validation and the frontend's labels; adding a ninth mood is one edit, and the gate fails if either module drifts | same set today, verified programmatically | Closed |
| S2 | Route modules mix validation, database access and error shaping | `modules/user/auth.ts` 272 lines, `modules/ai/ai.ts` 221, `modules/notes/note.ts` 220; the largest handler is ~40 lines | Minor |
| S3 | The renderer mixes composition, compositing and statistics | `render.ts` 643 lines, `shapes.ts` 1,151 (generated data), `palette.ts` 462 (generated data) | Minor |
| S4 | `any` is used where skia's types are inconvenient | 9 occurrences, 5 in `render.ts` | Minor |
| S5 | **Closed 27 Nov.** Every error body carries a code (`unauthorized`, `not_found`, `rate_limited`, `invalid_value`, `ai_unavailable`, …) beside the prose; the client maps the code first and falls back to text only when a code is absent | verified on production: 401 `unauthorized`, 404 `not_found`, 400 `invalid_value` | Closed |
| S6 | Logging is `console.*` plus one JSON-line reporter | 14 calls in 27 files; Vercel collects stdout, so this is acceptable, but there is no level field | Minor |

None of S1-S6 blocks a deploy. S1 and S5 are the two that cost real time later, and
both are cheap to fix deliberately rather than under pressure.

## How to re-run

- `python design-notes/vercel_scan.py` prints the measurements in this file (module
  sizes, module-level effects, `any` count, dynamic imports, dependency imports).
- `bun test` in `server/` runs the RNG isolation test.
- `bun run check:health` and the latency probe in `.qa/TESTING.md` cover V11 and V12.
- The platform numbers (V1-V3) come from the routes themselves; the tables above record
  the last measured values with dates.
