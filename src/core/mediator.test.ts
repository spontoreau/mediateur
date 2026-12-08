import { afterEach, before, describe, it } from 'node:test';
import { type SinonSpy, fake } from 'sinon';
import type { Message } from './message';
import type { MessageHandler } from './messageHandler';
import { clear, mediator } from './mediator';
import { UnknownMessageError } from './errors/unknownMessage.error';
import { MultipleHandlersError } from './errors/multipleHandlers.error';
import type { Middleware } from './middlewares';

let expect: typeof import('chai').expect;

const loadChai = async () => {
  ({ expect } = await import('chai'));
};

describe('mediator.send', () => {
  before(loadChai);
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

    const handler: MessageHandler<CreatePersonMessage> = fake();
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
    expect((handler as SinonSpy).calledOnce).to.be.true;
    (handler as SinonSpy).calledOnceWith([expected]);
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
    expect(actual).to.be.deep.equal(expected);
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
    expect(actualMessageMetadata).to.be.deep.equal(expectedMessageMetadata);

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

    expect(actualAllMetadata).to.deep.equal(expectedAllMetadata);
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
    let actual: Error = new Error('This is not the error you are looking for!');
    try {
      await mediator.send<CreatePersonMessage>(message);
    } catch (e) {
      actual = e as Error;
    }

    // Assert
    expect(actual).to.be.instanceOf(UnknownMessageError);
    expect(actual.message).to.be.equal(
      `The message doesn't have any corresponding handler (MESSAGE_TYPE: CREATE_PERSON)`,
    );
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
    let actual: Error = new Error('This is not the error you are looking for!');
    try {
      await mediator.send<CreatePersonMessage>(message);
    } catch (e) {
      actual = e as Error;
    }

    // Assert
    expect(actual).to.be.instanceOf(MultipleHandlersError);
    expect(actual.message).to.be.equal(
      'Multiple handlers are registred, use publish function instead (MESSAGE_TYPE: CREATE_PERSON)',
    );
  });
});

describe('mediator.publish', () => {
  before(loadChai);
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

    const handler1: MessageHandler<CreatePersonMessage> = fake();
    mediator.register(type, handler1);

    const handler2: MessageHandler<CreatePersonMessage> = fake();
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
    expect((handler1 as SinonSpy).calledOnce).to.be.true;
    (handler1 as SinonSpy).calledOnceWith([expected]);

    expect((handler2 as SinonSpy).calledOnce).to.be.true;
    (handler2 as SinonSpy).calledOnceWith([expected]);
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
    let actual: Error = new Error('This is not the error you are looking for!');
    try {
      await mediator.publish<CreatePersonMessage>(message);
    } catch (e) {
      actual = e as Error;
    }

    // Assert
    expect(actual).to.be.instanceOf(UnknownMessageError);
    expect(actual.message).to.be.equal(
      `The message doesn't have any corresponding handler (MESSAGE_TYPE: CREATE_PERSON)`,
    );
  });
});

describe('mediator.use', () => {
  before(loadChai);
  afterEach(() => clear());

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

    const handler: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };
    const middleware = fake(middlewareImplementation);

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
    expect(middleware.calledOnce).to.be.true;
    expect(middleware.getCall(0).args[0]).to.be.deep.equal(message);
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

    const handler: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };
    const middleware1 = fake(middlewareImplementation);
    const middleware2 = fake(middlewareImplementation);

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
    expect(middleware1.calledOnce).to.be.true;
    expect(middleware1.getCall(0).args[0]).to.be.deep.equal(message);

    expect(middleware2.called).to.be.false;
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

    const createPersonMessageHandler: MessageHandler<CreatePersonMessage> =
      fake();
    const anotherMessageHandler: MessageHandler<AnotherMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };
    const middleware: Middleware<CreatePersonMessage | AnotherMessage> = fake(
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
    expect((middleware as SinonSpy).callCount).to.be.equal(2);
    expect((middleware as SinonSpy).getCall(0).args[0]).to.be.deep.equal(
      message1,
    );
    expect((middleware as SinonSpy).getCall(1).args[0]).to.be.deep.equal(
      message2,
    );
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

    const handler: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };

    const middleware = fake(middlewareImplementation);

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
    expect(middleware.calledOnce).to.be.true;
    expect(middleware.getCall(0).args[0]).to.be.deep.equal(message);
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

    const handler1: MessageHandler<CreatePersonMessage> = fake();
    const handler2: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };
    const middleware = fake(middlewareImplementation);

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
    expect(middleware.callCount).to.be.equal(2);
    expect(middleware.getCall(0).args[0]).to.be.deep.equal(message);
    expect(middleware.getCall(1).args[0]).to.be.deep.equal(message);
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

    const handler1: MessageHandler<CreatePersonMessage> = fake();
    const handler2: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };

    const middleware1 = fake(middlewareImplementation);
    const middleware2 = fake(middlewareImplementation);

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
    expect(middleware1.callCount).to.be.equal(2);
    expect(middleware1.getCall(0).args[0]).to.be.deep.equal(message);
    expect(middleware1.getCall(1).args[0]).to.be.deep.equal(message);

    expect(middleware2.called).to.be.false;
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

    const handler1: MessageHandler<CreatePersonMessage> = fake();
    const handler2: MessageHandler<CreatePersonMessage> = fake();

    const middlewareImplementation: Middleware = async (message, next) => {
      await next();
    };

    const middleware = fake(middlewareImplementation);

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
    expect(middleware.calledOnce).to.be.true;
    expect(middleware.getCall(0).args[0]).to.be.deep.equal(message);
  });
});
