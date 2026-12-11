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
  const isCurrentRequest = ({ params }: { params: Request<Args> }) => {
    return (
      params.abortController === abortController &&
      !params.abortController.signal.aborted
    );
  };

  const $lastArgs = domain
    .createStore<{ value: Args } | null>(null)
    .on(dataFetched, (_, args) => {
      return { value: args };
    })
    .reset(dataResetted);
  const $data = domain
    .createStore<Result | null>(initialState ?? null)
    .reset(dataResetted);
  const $isLoading = domain
    .createStore(false)
    .on(dataFetched, () => {
      return true;
    })
    .reset(dataResetted);
  const $error = domain
    .createStore<Err | null>(null)
    .on(dataFetched, () => {
      return null;
    })
    .reset(dataResetted);

  sample({
    clock: dataFetched,
    fn: (args) => {
      abortController.abort();
      abortController = new AbortController();
      return { args, abortController };
    },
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
    filter: isCurrentRequest,
    fn: ({ result }) => {
      return result;
    },
    target: $data,
  });

  sample({
    clock: fetchDataFx.fail,
    filter: isCurrentRequest,
    fn: ({ error }) => {
      return error;
    },
    target: $error,
  });

  sample({
    clock: fetchDataFx.finally,
    filter: isCurrentRequest,
    fn: () => {
      return false;
    },
    target: $isLoading,
  });

  return {
    $data,
    $isLoading,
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
