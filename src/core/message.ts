/**
 * An envelope containing a message type and its payload.
 *
 * @typeParam TType - The string used to route the message.
 * @typeParam TData - The payload received by the handler.
 * @typeParam TResult - The result declared for the handler and `send`.
 */
export interface Message<
  TType extends string = string,
  TData = Record<string, unknown>,
  TResult = void,
> {
  type: TType;
  data: TData;
}
