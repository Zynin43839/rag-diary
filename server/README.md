# Elysia backend

Runs on Bun in development and on the **Node runtime** on Vercel (see
`.qa/DEPLOYMENT.md` D9). Because it is an ES module, relative imports end in `.js`, and
anything Bun-only needs a portable fallback.

## Getting Started
To get started with this template, simply paste this command into your terminal:
```bash
bun create elysia ./elysia-example
```

## Development
To start the development server run:
```bash
bun run dev
```

Open http://localhost:3000/ with your browser to see the result.