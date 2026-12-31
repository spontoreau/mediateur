import type { Message } from './message.js';
import type { MessageHandler } from './messageHandler.js';
import type { MessageResult } from './messageResult.js';

/**
 * Wraps one handler invocation. Receives the message envelope and a callback
 * that advances to the next middleware or runs the handler.
 */
export type Middleware<TMessage extends Message = Message> = (
  message: TMessage,
  next: () => Promise<MessageResult<TMessage>>,
) => Promise<MessageResult<TMessage>>;

const globalMiddlewares: Set<Middleware> = new Set();
const messageMiddlewares: Array<{
  type: string | RegExp;
  middlewares: ReadonlyArray<Middleware>;
}> = [];
const resolvedMiddlewares = new Map<string, ReadonlyArray<Middleware>>();

const resolveMessageMiddlewares = (messageType: string) => {
  const cached = resolvedMiddlewares.get(messageType);
  if (cached) {
    return cached;
  }

  const matched = messageMiddlewares.flatMap(({ type, middlewares }) => {
    if (typeof type === 'string') {
      return type === messageType ? middlewares : [];
    }

    type.lastIndex = 0;
    return type.test(messageType) ? middlewares : [];
  });

  resolvedMiddlewares.set(messageType, matched);
  return matched;
};
const handlerMiddlewares: Map<
  (data: never) => Promise<unknown>,
  ReadonlyArray<Middleware>
> = new Map();

const createChain = <TMessage extends Message>(
  messageType: Message['type'],
  handler: MessageHandler<TMessage>,
): MessageHandler<TMessage> => {
  const middlewares = [
    ...globalMiddlewares,
    ...resolveMessageMiddlewares(messageType),
    ...(handlerMiddlewares.get(handler) ?? []),
  ];

  const chain = (): MessageHandler<TMessage> => {
    const middlewareToExecute = middlewares.shift() as
      | Middleware<TMessage>
      | undefined;

    if (!middlewareToExecute) {
      return handler;
    }

    return async (data: TMessage['data']): Promise<MessageResult<TMessage>> => {
      return await middlewareToExecute(
        {
          type: messageType,
          data,
        } as TMessage,
        async () => chain()(data),
      );
    };
  };

  return chain();
};

type AddMessageMiddlewaresOptions<TMessage extends Message> = {
  scope: 'message';
  messageType: TMessage['type'] | Array<TMessage['type']> | RegExp;
  middlewares: ReadonlyArray<Middleware<TMessage>>;
};

type AddHandlerMiddlewaresOptions<TMessage extends Message> = {
  scope: 'handler';
  handler: MessageHandler<TMessage>;
  middlewares: ReadonlyArray<Middleware<TMessage>>;
};

type AddGlobalMiddlewaresOptions = {
  scope: 'global';
  middlewares: ReadonlyArray<Middleware>;
};

export type AddOptions<TMessage extends Message> =
  | AddMessageMiddlewaresOptions<TMessage>
  | AddHandlerMiddlewaresOptions<TMessage>
  | AddGlobalMiddlewaresOptions;

const isAddMessageMiddlewaresOptions = <TMessage extends Message>(
  value: AddOptions<TMessage>,
): value is AddMessageMiddlewaresOptions<TMessage> => {
  return value.scope === 'message';
};

const isAddHandlerMiddlewaresOptions = <TMessage extends Message>(
  value: AddOptions<TMessage>,
): value is AddHandlerMiddlewaresOptions<TMessage> => {
  return value.scope === 'handler';
};

const add = <TMessage extends Message>(options: AddOptions<TMessage>) => {
  if (isAddMessageMiddlewaresOptions(options)) {
    const messageTypes = Array.isArray(options.messageType)
      ? options.messageType
      : [options.messageType];

    for (const type of messageTypes) {
      messageMiddlewares.push({
        type: typeof type === 'string' ? type : new RegExp(type),
        middlewares: [...(options.middlewares as ReadonlyArray<Middleware>)],
      });
    }
    resolvedMiddlewares.clear();
  } else if (isAddHandlerMiddlewaresOptions(options)) {
    const middlewares = handlerMiddlewares.get(options.handler) ?? [];

    handlerMiddlewares.set(options.handler, [
      ...middlewares,
      ...(options.middlewares as ReadonlyArray<Middleware>),
    ]);
  } else {
    for (const middleware of options.middlewares) {
      globalMiddlewares.add(middleware);
    }
  }
};

const apply = <TMessage extends Message>(
  messageType: TMessage['type'],
  handler: MessageHandler<TMessage>,
) => {
  if (
    !globalMiddlewares.size &&
    !messageMiddlewares.length &&
    !handlerMiddlewares.has(handler)
  ) {
    return handler;
  }

  return createChain(messageType, handler);
};

const clear = () => {
  globalMiddlewares.clear();
  messageMiddlewares.length = 0;
  resolvedMiddlewares.clear();
  handlerMiddlewares.clear();
};

export const middlewares = {
  add,
  apply,
  clear,
};
