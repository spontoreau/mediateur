# Contributing to mediateur

Thank you for helping improve **mediateur**.

## Local setup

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

## TypeScript

### Programming style

- Use classes only for errors.
- Prefer type inference where TypeScript can infer the type.
- Give types explicit names. Define types in `.ts` files and use `.d.ts` files for generated declarations.
- Avoid generators.
- Use `async` and `await` for asynchronous code and return values directly from async functions.
- Use named exports.
- End statements with semicolons and use trailing commas where allowed.

### Naming conventions

- Use PascalCase for type aliases and interfaces, such as `MessageHandler`. Omit the `Type` suffix on aliases and the `I` prefix on interfaces.
- Use camelCase for TypeScript filenames, variables, functions, and parameters, such as `messageHandler.ts` and `messageType`.
- Use UPPER_SNAKE_CASE for symbol constants, such as `SCENARIO_KEY`.
- Give generic parameters descriptive names starting with `T`, such as `TMessageHandler`.

### Code conventions

- Use arrow functions for function definitions and callbacks. Use an expression body for a single returned expression and let TypeScript infer callback parameter types.

  ```typescript
  const squares = [1, 2, 3, 4].map((number) => number * number);
  ```

- Use `const` by default and reserve `let` for bindings that need reassignment.
- Prefer `unknown` when a value's type is unknown. Use `any` sparingly.
- Use union types in place of enums.
- Use an explicit call signature in place of the `Function` type.
