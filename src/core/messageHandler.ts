import type { Message } from './message.js';
import type { MessageResult } from './messageResult.js';

/** An async function that receives a message payload and returns its result. */
export type MessageHandler<TMessage extends Message = Message> = (
  data: TMessage['data'],
) => Promise<MessageResult<TMessage>>;
