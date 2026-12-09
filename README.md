[![GitHub license](https://img.shields.io/github/license/spontoreau/mediateur)](LICENSE)
[![Continuous Integration](https://github.com/spontoreau/mediateur/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/spontoreau/mediateur/actions/workflows/ci.yml)
[![Gitmoji](https://img.shields.io/badge/gitmoji-%20😜%20😍-FFDD67.svg)](https://gitmoji.dev)

# mediateur

Easy-to-use library for implementing the mediator pattern

## Getting started
Start by installing the **mediateur** library in your project with the following NPM command:
```bash
npm i mediateur
```

Register an async handler, then send a message to get a typed result.

```typescript
import { mediator, type Message, type MessageHandler } from 'mediateur';

type Greet = Message<'GREET', { name: string }, string>;

const greet: MessageHandler<Greet> = async ({ name }) => `Hello, ${name}!`;

mediator.register('GREET', greet);

const main = async () => {
  const greeting: string = await mediator.send<Greet>({
    type: 'GREET',
    data: { name: 'Ada' },
  });
  console.log(greeting);
};

void main();
```

See the [documentation](DOCUMENTATION.md) for dispatch, middleware, metadata,
and the full API.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup, checks, and TypeScript conventions.

## Code of Conduct

This project has adopted the [code of conduct](CODE_OF_CONDUCT.md) defined by
the Contributor Covenant.
