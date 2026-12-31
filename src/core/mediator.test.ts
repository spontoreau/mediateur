import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Message } from './message.js';
import type { MessageHandler } from './messageHandler.js';
import { clear, mediator } from './mediator.js';
import { UnknownMessageError } from './errors/unknownMessage.error.js';
import { MultipleHandlersError } from './errors/multipleHandlers.error.js';
import type { Middleware } from './middlewares.js';

describe('mediator.send', () => {
  afterEach(() => clear());

  it('should handle the message when sending it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler = vi.fn<MessageHandler>(async () => {});
    mediator.register(type, handler);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.send<CreatePersonMessage>(message);

    const expected = {
      ...message.data,
    };

    // Assert
    expect(handler).toHaveBeenCalledExactlyOnceWith(expected);
  });

  it('should return registered message types when getting message types from mediator', async () => {
    // Arrange
    const type1 = 'TYPE_1';
    const type2 = 'TYPE_2';
    const type3 = 'TYPE_3';
    mediator.register(type3, async () => {});
    mediator.register(type2, async () => {});
    mediator.register(type1, async () => {});

    // Act
    const actual = mediator.getMessageTypes();

    const expected = [type1, type2, type3];

    // Assert
    expect(actual).toEqual(expected);
  });

  it('should return registered metadata when getting metadata from mediator', async () => {
    // Arrange
    const type1 = 'TYPE_1';
    const type2 = 'TYPE_2';
    mediator.register(type2, async () => {}, { meta1Prop: 'meta1value' });
    mediator.register(type2, async () => {}, { meta2Prop: 'meta2value' });
    mediator.register(type1, async () => {}, { meta3Prop: 'meta3value' });

    // Act
    const actualMessageMetadata = mediator.getMetadata(type2);

    const expectedMessageMetadata = {
      meta1Prop: 'meta1value',
      meta2Prop: 'meta2value',
    };

    // Assert
    expect(actualMessageMetadata).toEqual(expectedMessageMetadata);

    const actualAllMetadata = mediator.getAllMetadata();

    const expectedAllMetadata = [
      {
        type: type2,
        metadata: {
          meta1Prop: 'meta1value',
          meta2Prop: 'meta2value',
        },
      },
      {
        type: type1,
        metadata: {
          meta3Prop: 'meta3value',
        },
      },
    ];

    expect(actualAllMetadata).toEqual(expectedAllMetadata);
  });

  it('should throw error when sending an unknown message through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    // Act
    const result = mediator.send<CreatePersonMessage>(message);

    // Assert
    await expect(result).rejects.toBeInstanceOf(UnknownMessageError);
    await expect(result).rejects.toMatchObject({
      message: `The message doesn't have any corresponding handler (MESSAGE_TYPE: CREATE_PERSON)`,
    });
  });

  it('should throw error when sending a message through the mediator that can be handled with multiple handlers', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    mediator.register(type, () => Promise.resolve());
    mediator.register(type, () => Promise.resolve());

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    // Act
    const result = mediator.send<CreatePersonMessage>(message);

    // Assert
    await expect(result).rejects.toBeInstanceOf(MultipleHandlersError);
    await expect(result).rejects.toMatchObject({
      message:
        'Multiple handlers are registred, use publish function instead (MESSAGE_TYPE: CREATE_PERSON)',
    });
  });
});

describe('mediator.publish', () => {
  afterEach(() => clear());

  it('should handle the message with each handlers when publishing it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler1 = vi.fn<MessageHandler>(async () => {});
    mediator.register(type, handler1);

    const handler2 = vi.fn<MessageHandler>(async () => {});
    mediator.register(type, handler2);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.publish<CreatePersonMessage>(message);

    const expected = {
      ...message.data,
    };

    // Assert
    expect(handler1).toHaveBeenCalledExactlyOnceWith(expected);

    expect(handler2).toHaveBeenCalledExactlyOnceWith(expected);
  });

  it('should throw error when publishing an unknown message through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    // Act
    const result = mediator.publish<CreatePersonMessage>(message);

    // Assert
    await expect(result).rejects.toBeInstanceOf(UnknownMessageError);
    await expect(result).rejects.toMatchObject({
      message: `The message doesn't have any corresponding handler (MESSAGE_TYPE: CREATE_PERSON)`,
    });
  });
});

describe('mediator.use', () => {
  afterEach(() => clear());

  it('should match a regular expression in message registration order', async () => {
    const calls: string[] = [];
    const record =
      (name: string): Middleware =>
      async (_message, next) => {
        calls.push(name);
        return next();
      };
    const handler: MessageHandler = async () => {
      calls.push('handler');
    };
    mediator.register('USER_CREATED', handler);
    mediator.register('USER_UPDATED', handler);
    mediator.register('OTHER', handler);
    mediator.use({
      scope: 'message',
      messageType: /^USER_/i,
      middlewares: [record('prefix')],
    });
    mediator.use({
      scope: 'message',
      messageType: ['USER_CREATED', 'USER_UPDATED'],
      middlewares: [record('exact')],
    });
    mediator.use({
      scope: 'message',
      messageType: /_CREATED$/,
      middlewares: [record('suffix')],
    });

    await mediator.send({ type: 'USER_CREATED', data: {} });
    expect(calls).toEqual(['prefix', 'exact', 'suffix', 'handler']);
    calls.length = 0;
    await mediator.send({ type: 'USER_UPDATED', data: {} });
    expect(calls).toEqual(['prefix', 'exact', 'handler']);
    calls.length = 0;
    await mediator.send({ type: 'OTHER', data: {} });
    expect(calls).toEqual(['handler']);
  });

  it('should apply a regular expression added after the first send', async () => {
    const handler: MessageHandler = async () => {};
    const middleware = vi.fn<Middleware>(async (_, next) => next());
    mediator.register('USER', handler);
    mediator.use({
      scope: 'message',
      messageType: 'OTHER',
      middlewares: [middleware],
    });

    await mediator.send({ type: 'USER', data: {} });
    mediator.use({
      scope: 'message',
      messageType: /USER/,
      middlewares: [middleware],
    });
    await mediator.send({ type: 'USER', data: {} });
    expect(middleware).toHaveBeenCalledTimes(1);
  });

  it.each([/^USER/g, /USER/y])(
    'should isolate regular expression state for %s',
    async (pattern) => {
      pattern.lastIndex = 2;
      const middleware = vi.fn<Middleware>(async (_, next) => next());
      const handler: MessageHandler = async () => {};
      mediator.use({
        scope: 'message',
        messageType: pattern,
        middlewares: [middleware],
      });
      mediator.register('USER', handler);
      mediator.register('USER', handler);

      await mediator.publish({ type: 'USER', data: {} });
      await mediator.publish({ type: 'USER', data: {} });
      expect(middleware).toHaveBeenCalledTimes(4);
      expect(pattern.lastIndex).toBe(2);

      clear();
      mediator.register('USER', handler);
      await mediator.send({ type: 'USER', data: {} });
      expect(middleware).toHaveBeenCalledTimes(4);
    },
  );

  it('should execute global middlewares when sending it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };
    const middleware = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'global',
      middlewares: [middleware],
    });

    mediator.register(type, handler);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.send<CreatePersonMessage>(message);

    // Assert
    expect(middleware).toHaveBeenCalledTimes(1);
    expect(middleware.mock.calls[0][0]).toEqual(message);
  });

  it('should execute middlewares dedicated to a message type when sending it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };
    const middleware1 = vi.fn(middlewareImplementation);
    const middleware2 = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'message',
      messageType: 'CREATE_PERSON',
      middlewares: [middleware1],
    });
    mediator.use({
      scope: 'message',
      messageType: 'AN_OTHER_MESSAGE_TYPE',
      middlewares: [middleware2],
    });

    mediator.register(type, handler);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.send<CreatePersonMessage>(message);

    // Assert
    expect(middleware1).toHaveBeenCalledTimes(1);
    expect(middleware1.mock.calls[0][0]).toEqual(message);

    expect(middleware2).not.toHaveBeenCalled();
  });

  it('should execute a middleware dedicated to some message types when sending it through the mediator', async () => {
    // Arrange
    const createPersonMessageType = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof createPersonMessageType;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const anotherMessageType = 'ANOTHER_MESSAGE_TYPE';
    type AnotherMessageType = typeof anotherMessageType;
    type AnotherMessage = Message<AnotherMessageType, Record<string, unknown>>;

    const createPersonMessageHandler = vi.fn<MessageHandler>(async () => {});
    const anotherMessageHandler = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };
    const middleware = vi.fn<Middleware<CreatePersonMessage | AnotherMessage>>(
      middlewareImplementation,
    );

    mediator.use({
      scope: 'message',
      messageType: ['CREATE_PERSON', 'ANOTHER_MESSAGE_TYPE'],
      middlewares: [middleware],
    });

    mediator.register(createPersonMessageType, createPersonMessageHandler);
    mediator.register(anotherMessageType, anotherMessageHandler);

    // Act
    const message1: CreatePersonMessage = {
      type: createPersonMessageType,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.send<CreatePersonMessage>(message1);

    const message2 = {
      type: anotherMessageType,
      data: {},
    };

    await mediator.send(message2);

    // Assert
    expect(middleware).toHaveBeenCalledTimes(2);
    expect(middleware.mock.calls[0][0]).toEqual(message1);
    expect(middleware.mock.calls[1][0]).toEqual(message2);
  });

  it('should execute middlewares dedicated to a message handler when sending it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };

    const middleware = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'handler',
      middlewares: [middleware],
      handler,
    });

    mediator.register(type, handler);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.send<CreatePersonMessage>(message);

    // Assert
    expect(middleware).toHaveBeenCalledTimes(1);
    expect(middleware.mock.calls[0][0]).toEqual(message);
  });

  it('should execute global middlewares when publishing it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler1 = vi.fn<MessageHandler>(async () => {});
    const handler2 = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };
    const middleware = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'global',
      middlewares: [middleware],
    });

    mediator.register(type, handler1);
    mediator.register(type, handler2);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.publish<CreatePersonMessage>(message);

    // Assert
    expect(middleware).toHaveBeenCalledTimes(2);
    expect(middleware.mock.calls[0][0]).toEqual(message);
    expect(middleware.mock.calls[1][0]).toEqual(message);
  });

  it('should execute middlewares dedicated to a message type when publishing it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler1 = vi.fn<MessageHandler>(async () => {});
    const handler2 = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };

    const middleware1 = vi.fn(middlewareImplementation);
    const middleware2 = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'message',
      messageType: 'CREATE_PERSON',
      middlewares: [middleware1],
    });
    mediator.use({
      scope: 'message',
      messageType: 'AN_OTHER_MESSAGE_TYPE',
      middlewares: [middleware2],
    });

    mediator.register(type, handler1);
    mediator.register(type, handler2);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.publish<CreatePersonMessage>(message);

    // Assert
    expect(middleware1).toHaveBeenCalledTimes(2);
    expect(middleware1.mock.calls[0][0]).toEqual(message);
    expect(middleware1.mock.calls[1][0]).toEqual(message);

    expect(middleware2).not.toHaveBeenCalled();
  });

  it('should execute middlewares dedicated to a message handler when publishing it through the mediator', async () => {
    // Arrange
    const type = 'CREATE_PERSON';
    type CreatePersonMessageType = typeof type;
    type CreatePersonMessage = Message<
      CreatePersonMessageType,
      {
        firstName: string;
        lastName: string;
        email: string;
        age: number;
      }
    >;

    const handler1 = vi.fn<MessageHandler>(async () => {});
    const handler2 = vi.fn<MessageHandler>(async () => {});

    const middlewareImplementation: Middleware = async (_message, next) => {
      await next();
    };

    const middleware = vi.fn(middlewareImplementation);

    mediator.use({
      scope: 'handler',
      middlewares: [middleware],
      handler: handler1,
    });

    mediator.register(type, handler1);
    mediator.register(type, handler2);

    // Act
    const message: CreatePersonMessage = {
      type,
      data: {
        firstName: 'Anthony',
        lastName: 'Houston',
        email: 'anthony.houston@some-email.com',
        age: 30,
      },
    };

    await mediator.publish<CreatePersonMessage>(message);

    // Assert
    expect(middleware).toHaveBeenCalledTimes(1);
    expect(middleware.mock.calls[0][0]).toEqual(message);
  });
});
