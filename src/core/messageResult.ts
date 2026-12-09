import type { Message } from './message.js';

/** The result type associated with a message. */
export type MessageResult<TMessage extends Message> =
  TMessage extends Message<infer TType, infer TData, infer TResult>
    ? TResult
    : never;
