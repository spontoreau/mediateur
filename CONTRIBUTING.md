# Contributing to mediateur

Use the Node version from `.nvmrc` and the pnpm version pinned in `package.json`.
From the repository root, run the following commands.

```sh
nvm use
corepack enable
pnpm install --frozen-lockfile
```

If the Node version is missing, run `nvm install` first.

- Run `pnpm test` for the test suite or `pnpm exec vitest --dir src` for watch mode.
- Run `pnpm build` to compile the library and generate declarations in `dist`.
- Run `pnpm format` and `pnpm lint` to apply Biome fixes. Both commands can modify files.
- Run `pnpm test:coverage` for a coverage report.

The mediator registry and middleware are shared. Call `clear()` in
`afterEach` when adding tests that register handlers or middleware.
