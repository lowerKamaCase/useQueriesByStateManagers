export type QueryFnWithPayload<Payload, Response> = (
  payload: Payload,
  abortController: AbortController,
) => Promise<Response>;

export type QueryFnWithoutPayload<Response> = (
  abortController: AbortController,
) => Promise<Response>;

export type QueryFn =
  QueryFnWithPayload<never, unknown> | QueryFnWithoutPayload<unknown>;

export type RequestDto<F extends QueryFn> =
  Parameters<F> extends [AbortController] ? void : Parameters<F>[0];

export type ResponseDto<F extends QueryFn> = Awaited<ReturnType<F>>;

export type RequestArgs<F extends QueryFn> =
  Parameters<F> extends [AbortController] ? [] : [payload: RequestDto<F>];

export type AsyncState<Data, Err> = {
  data: Data | undefined;
  error: Err | undefined;
  isLoading: boolean;
};

export type UseQueryProps<F extends QueryFn> = {
  queryFn: F;
  initialState?: ResponseDto<F>;
};

export type UseQueryResult<F extends QueryFn, Err = Error> = AsyncState<
  ResponseDto<F>,
  Err
> & {
  fetchData: (...args: RequestArgs<F>) => Promise<ResponseDto<F> | undefined>;
  refetch: () => Promise<ResponseDto<F> | undefined>;
  resetStore: () => void;
};

export function initialAsyncState<Data, Err>(
  initialState?: Data,
): AsyncState<Data, Err> {
  return { data: initialState, error: undefined, isLoading: false };
}

export function callQuery<F extends QueryFn>(
  queryFn: F,
  args: RequestArgs<F>,
  controller: AbortController,
): Promise<ResponseDto<F>> {
  if (args.length === 0) {
    return (queryFn as QueryFnWithoutPayload<ResponseDto<F>>)(controller);
  }
  return (queryFn as QueryFnWithPayload<RequestDto<F>, ResponseDto<F>>)(
    args[0] as RequestDto<F>,
    controller,
  );
}
