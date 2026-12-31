# mediateur documentation

`mediateur` routes typed messages to asynchronous handlers. Use `send` to
get a result from one handler and `publish` to notify every handler
registered for a message type.

Install with `npm install mediateur`.

## Module compatibility

Mediateur 1.0 and later use native ES modules. Import the public API from
`mediateur` in a `.mjs` file or in a `.js` file within a package that sets
`"type": "module"`. For TypeScript projects using Node's module resolution,
use `.mts` or `.ts` within an ESM package.

Version 0.3.0 is the last CommonJS release. Install it with
`npm install mediateur@0.3.0` if you need to keep using `require()`.

## Messages and handlers

A `Message<TType, TData, TResult>` has a string `type` and a `data` payload.
`TResult` declares the handler's result and defaults to `void`. A
`MessageHandler<TMessage>` receives the payload and returns a promise.
`MessageResult<TMessage>` extracts the declared result type.

The examples below share the same imports and build on one another.
Run the snippets inside an async function, with the imports at module scope.

```typescript
import { clear, mediator } from 'mediateur';
import type { Message, MessageHandler, Middleware } from 'mediateur';
```

## Register and send a message

`mediator.register(type, handler, metadata?)` appends a handler to the
registry for the given type. `mediator.send(message)` requires exactly one
registered handler and resolves to its result.

```typescript
type Greet = Message<'GREET', { name: string }, string>;

const greet: MessageHandler<Greet> = async ({ name }) => `Hello, ${name}!`;

mediator.register('GREET', greet, { category: 'examples' });

const greeting = await mediator.send<Greet>({
  type: 'GREET',
  data: { name: 'Ada' },
});
console.log(greeting); // Hello, Ada!
```

## Publish to multiple handlers

Register each subscriber under the same message type.
`mediator.publish(message)` runs the handlers concurrently, waits for them,
and resolves to `void`. Handler results are discarded.

```typescript
type UserCreated = Message<'USER_CREATED', { id: string }>;

const auditCreation: MessageHandler<UserCreated> = async ({ id }) => {
  console.log('Audit', id);
};

const notifyCreation: MessageHandler<UserCreated> = async ({ id }) => {
  console.log('Notify', id);
};

mediator.register('USER_CREATED', auditCreation);
mediator.register('USER_CREATED', notifyCreation);

await mediator.publish<UserCreated>({
  type: 'USER_CREATED',
  data: { id: '42' },
});
```

## Middleware

A `Middleware<TMessage>` receives the full message envelope and a `next`
callback. Call `next()` once to continue through the chain to the handler.
Middleware can perform work before or after `next()`, handle an error, or
return a compatible result early to skip the rest of the chain.

Register middleware with `mediator.use(options)`. Each invocation runs
global middleware first, then message middleware, then handler middleware.
Within each scope, middleware runs in registration order. During a publish,
each receiving handler gets its own chain, including global middleware.

```typescript
const logType: Middleware = async (message, next) => {
  console.log(message.type);
  return next();
};

const logPayload: Middleware<Greet | UserCreated> = async (message, next) => {
  console.log(message.data);
  return next();
};

const emphasize: Middleware<Greet> = async (_message, next) => {
  const result = await next();
  return result.toUpperCase();
};

mediator.use({ scope: 'global', middlewares: [logType] });

mediator.use<Greet | UserCreated>({
  scope: 'message',
  messageType: ['GREET', 'USER_CREATED'],
  middlewares: [logPayload],
});

mediator.use<Greet>({
  scope: 'handler',
  handler: greet,
  middlewares: [emphasize],
});

console.log(
  await mediator.send<Greet>({ type: 'GREET', data: { name: 'Ada' } }),
); // HELLO, ADA!
```

A message scope accepts a single type string, an array of type strings, or a
regular expression. For example, `messageType: /^USER_/` matches both
`USER_CREATED` and `USER_UPDATED`. Patterns are tested from the start of the
type string without changing the caller's `lastIndex`.
A handler scope matches the function reference passed to `register`.
Registering the same middleware function twice at global scope adds it
once. Registering it at different scopes can run it more than once for the
same invocation.

## Metadata and introspection

Pass metadata as the third argument to `register`. Metadata belongs to the
message type. Registrations for the same type shallow-merge their metadata,
with newer values replacing older values for matching keys.

| Method | Result |
| --- | --- |
| `mediator.getMessageTypes()` | Registered type strings in sorted order |
| `mediator.getMetadata(type)` | Metadata for the type, or `undefined` for an unregistered type |
| `mediator.getAllMetadata()` | An array of `{ type, metadata }` entries in registration order |

```typescript
console.log(mediator.getMessageTypes()); // ['GREET', 'USER_CREATED']
console.log(mediator.getMetadata('GREET')); // { category: 'examples' }
```

## Errors and cleanup

- Both dispatch methods reject when the message type has no registered handler.
- `send` also rejects when the type has multiple handlers.
- Handler and middleware failures reject the dispatch promise unless middleware
  handles the failure. During `publish`, a rejection does not cancel other
  handlers that have already started.

The exported `mediator` is shared by code using the same loaded module.
The separate `clear()` export removes all handlers, metadata, and middleware.
Call it between tests that change the registry.

```typescript
clear();
```
