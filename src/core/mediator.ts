import type { Message } from './message.js';
import type { MessageHandler } from './messageHandler.js';
import type { MessageResult } from './messageResult.js';
import { MultipleHandlersError } from './errors/multipleHandlers.error.js';
import { UnknownMessageError } from './errors/unknownMessage.error.js';
import { type AddOptions, middlewares } from './middlewares.js';
import type { Metadata } from './metadata.js';

const registry = new Map<string, Array<(data: never) => Promise<unknown>>>();
const metadatas = new Map<string, Metadata>();

/**
 * Appends a handler for a message type. Metadata is shallow-merged per type,
 * with the latest registration taking precedence for overlapping keys.
 */
const register = <TKey extends string, TMessage extends Message<TKey>>(
  messageType: TKey,
  messageHandler: MessageHandler<TMessage>,
  metadata: Metadata = {},
) => {
  const handlers = registry.get(messageType) ?? [];
  registry.set(messageType, [...handlers, messageHandler]);
  const meta = metadatas.get(messageType);
  metadatas.set(messageType, {
    ...meta,
    ...metadata,
  });
};

const getHandlers = <TKey extends string, TMessage extends Message<TKey>>(
  messageType: TKey,
): Array<MessageHandler<TMessage>> => {
  if (!registry.has(messageType)) {
    throw new UnknownMessageError(messageType);
  }

  const handlers = registry.get(messageType) as Array<MessageHandler<TMessage>>;
  return handlers.map((handler) => middlewares.apply(messageType, handler));
};

/**
 * Runs the single handler for a message and returns its result.
 *
 * @throws If the message type has zero or multiple handlers, or if the handler
 * or its middleware fails.
 */
const send = async <TMessage extends Message>({
  type,
  data,
}: TMessage): Promise<MessageResult<TMessage>> => {
  const handlers = getHandlers<typeof type, TMessage>(type);

  if (handlers.length > 1) {
    throw new MultipleHandlersError(type);
  }

  return handlers[0](data);
};

/**
 * Runs all handlers for a message concurrently and discards their results.
 *
 * @throws If the message type has no handlers, or if any handler or its
 * middleware fails.
 */
const publish = async <TMessage extends Message>({ type, data }: TMessage) => {
  const handlers = getHandlers<typeof type, TMessage>(type);

  await Promise.all(handlers.map((handler) => handler(data)));
};

type UseOptions<TMessage extends Message> = AddOptions<TMessage>;

/**
 * Adds middleware for all handlers, one or more message types, or a specific
 * handler function. The scopes run in global, message, then handler order.
 */
const use = <TMessage extends Message>(options: UseOptions<TMessage>) => {
  middlewares.add(options);
};

/** Returns the registered message types sorted by string value. */
const getMessageTypes = () => Array.from(registry.keys()).sort();
/** Returns the registered metadata for a message type, or `undefined`. */
const getMetadata = (type: string) => metadatas.get(type);
/** Returns metadata entries in message-type registration order. */
const getAllMetadata = () =>
  Array.from(metadatas.entries(), ([key, value]) => ({
    type: key,
    metadata: value,
  }));

/** The shared registry and dispatch API for the package. */
const mediator = {
  register,
  send,
  publish,
  use,
  getMessageTypes,
  getMetadata,
  getAllMetadata,
} as const;

/** Clears all registered handlers, metadata, and middleware. */
const clear = () => {
  registry.clear();
  metadatas.clear();
  middlewares.clear();
};

export { mediator, clear };
