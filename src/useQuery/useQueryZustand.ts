import { useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import {
  callQuery,
  initialAsyncState,
  type AsyncState,
  type UseQueryProps,
  type UseQueryResult,
  type QueryFn,
  type RequestArgs,
  type ResponseDto,
} from "./core";

function createZustandQuery<F extends QueryFn, Err>({
  queryFn,
  initialState,
}: UseQueryProps<F>) {
  type Data = ResponseDto<F>;
  const store = createStore<AsyncState<Data, Err>>(() => {
    return initialAsyncState<Data, Err>(initialState);
  });
  let controller: AbortController | null = null;
  let requestId = 0;
  let lastArgs: RequestArgs<F> | null = null;

  const dataFetched = async (
    ...args: RequestArgs<F>
  ): Promise<Data | undefined> => {
    controller?.abort();
    const requestController = new AbortController();
    controller = requestController;
    const currentId = ++requestId;
    lastArgs = args;
    store.setState({ error: undefined, isLoading: true });

    const isCurrent = () => {
      return currentId === requestId && !requestController.signal.aborted;
    };
    try {
      const response = await callQuery(queryFn, args, requestController);
      if (!isCurrent()) {
        return undefined;
      }
      const data = response;
      store.setState({ data, error: undefined, isLoading: false });
      return data;
    } catch (error) {
      if (isCurrent()) {
        store.setState({ error: error as Err, isLoading: false });
      }
      return undefined;
    } finally {
      if (currentId === requestId) {
        controller = null;
      }
    }
  };

  const dataResetted = () => {
    requestId += 1;
    controller?.abort();
    controller = null;
    lastArgs = null;
    store.setState(initialAsyncState<Data, Err>(initialState), true);
  };
  const dataRefetched = () => {
    return lastArgs === null
      ? Promise.resolve(undefined)
      : dataFetched(...lastArgs);
  };

  return { store, dataFetched, dataResetted, dataRefetched };
}

export function useQueryZustand<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
): UseQueryResult<F, Err> {
  const [model] = useState(() => {
    return createZustandQuery<F, Err>(props);
  });
  const state = useStore(model.store);
  return {
    ...state,
    fetchData: model.dataFetched,
    resetStore: model.dataResetted,
    refetch: model.dataRefetched,
  };
}
