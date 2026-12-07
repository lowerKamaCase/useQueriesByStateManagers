import {
  createDomain,
  sample,
  type Domain,
  type Effect,
  type EventCallable,
  type Store,
  type StoreWritable,
} from "effector";
import { useUnit } from "effector-react";
import { useState } from "react";
import type {
  QueryFn,
  QueryFnWithPayload,
  QueryFnWithoutPayload,
  RequestDto,
  ResponseDto,
  UseQueryProps,
} from "./core";

export type AsyncFunction<Args, Result> = (
  args: Args,
  abortController: AbortController,
) => Promise<Result>;

type Request<Args> = {
  args: Args;
  requestId: number;
  abortController: AbortController;
};

export interface EffectApiResult<Result, Args, Err extends Error = Error> {
  $data: StoreWritable<Result | null>;
  $isLoading: Store<boolean>;
  $error: StoreWritable<Err | null>;
  dataFetched: EventCallable<Args>;
  dataResetted: EventCallable<void>;
  dataRefetched: EventCallable<void>;
}

/** Creates the Effector events and stores for a single async resource. */
export function createEffectorQuery<
  Result,
  Args = void,
  Err extends Error = Error,
>({
  queryFn,
  initialState,
  domain = createDomain(),
}: {
  queryFn: AsyncFunction<Args, Result> | QueryFnWithoutPayload<Result>;
  initialState?: Result;
  domain?: Domain;
}): EffectApiResult<Result, Args, Err> {
  const dataFetched = domain.createEvent<Args>();
  const dataResetted = domain.createEvent<void>();
  const dataRefetched = domain.createEvent<void>();
  let abortController = new AbortController();

  const requestStarted = domain.createEvent<Request<Args>>();
  const abortRequestFx = domain.createEffect(() => {
    abortController.abort();
    abortController = new AbortController();
  });
  const fetchDataFx: Effect<Request<Args>, Result, Err> = domain.createEffect<
    Request<Args>,
    Result,
    Err
  >(({ args, abortController: requestController }) => {
    if (queryFn.length === 1) {
      return (queryFn as QueryFnWithoutPayload<Result>)(requestController);
    }
    return (queryFn as QueryFnWithPayload<Args, Result>)(
      args,
      requestController,
    );
  });

  const $requestId = domain
    .createStore(0)
    .on(requestStarted, (_, request) => {
      return request.requestId;
    })
    .on(dataResetted, (id) => {
      return id + 1;
    });
  const $lastArgs = domain
    .createStore<{ value: Args } | null>(null)
    .on(dataFetched, (_, args) => {
      return { value: args };
    })
    .reset(dataResetted);
  const $data = domain
    .createStore<Result | null>(initialState ?? null)
    .reset(dataResetted);
  const $error = domain
    .createStore<Err | null>(null)
    .on(dataFetched, () => {
      return null;
    })
    .on(fetchDataFx.done, () => {
      return null;
    })
    .reset(dataResetted);

  sample({
    clock: dataFetched,
    source: $requestId,
    fn: (id, args) => {
      abortController.abort();
      abortController = new AbortController();
      return { args, requestId: id + 1, abortController };
    },
    target: requestStarted,
  });

  sample({
    clock: requestStarted,
    target: fetchDataFx,
  });

  sample({
    clock: dataRefetched,
    source: $lastArgs,
    filter: (lastArgs): lastArgs is { value: Args } => {
      return lastArgs !== null;
    },
    fn: (lastArgs: { value: Args }) => {
      return lastArgs.value;
    },
    target: dataFetched,
  });

  sample({
    clock: dataResetted,
    target: abortRequestFx,
  });

  sample({
    clock: fetchDataFx.done,
    source: $requestId,
    filter: (id, { params }) => {
      return id === params.requestId;
    },
    fn: (_, { result }) => {
      return result;
    },
    target: $data,
  });

  sample({
    clock: fetchDataFx.fail,
    source: $requestId,
    filter: (id, { params }) => {
      return id === params.requestId;
    },
    fn: (_, { error }) => {
      return error;
    },
    target: $error,
  });

  return {
    $data,
    $isLoading: fetchDataFx.pending,
    $error,
    dataFetched,
    dataResetted,
    dataRefetched,
  };
}

export function useQueryEffector<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
) {
  type Args = RequestDto<F>;
  type Result = ResponseDto<F>;
  type ErrorType = Err extends Error ? Err : Error;
  const [model] = useState(() => {
    return createEffectorQuery<Result, Args, ErrorType>({
      queryFn: props.queryFn as
        AsyncFunction<Args, Result> | QueryFnWithoutPayload<Result>,
      initialState: props.initialState,
    });
  });

  const [data, isLoading, error, dataFetched, dataResetted, dataRefetched] =
    useUnit([
      model.$data,
      model.$isLoading,
      model.$error,
      model.dataFetched,
      model.dataResetted,
      model.dataRefetched,
    ]);

  return {
    data: data ?? undefined,
    isLoading,
    error: (error ?? undefined) as Err | undefined,
    fetchData: dataFetched,
    resetStore: dataResetted,
    refetch: dataRefetched,
  };
}
