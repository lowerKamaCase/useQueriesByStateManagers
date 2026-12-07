import { atom, createStore, useAtomValue } from "jotai";
import { useState } from "react";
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

function createJotaiQuery<F extends QueryFn, Err>({
  queryFn,
  initialState,
}: UseQueryProps<F>) {
  type Data = ResponseDto<F>;
  const store = createStore();
  const stateAtom = atom<AsyncState<Data, Err>>(
    initialAsyncState<Data, Err>(initialState),
  );
  const read = () => {
    return store.get(stateAtom);
  };
  const write = (next: AsyncState<Data, Err>) => {
    store.set(stateAtom, next);
  };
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
    write({ ...read(), error: undefined, isLoading: true });

    const isCurrent = () => {
      return currentId === requestId && !requestController.signal.aborted;
    };
    try {
      const response = await callQuery(queryFn, args, requestController);
      if (!isCurrent()) {
        return undefined;
      }
      const data = response;
      write({ data, error: undefined, isLoading: false });
      return data;
    } catch (error) {
      if (isCurrent()) {
        write({ ...read(), error: error as Err, isLoading: false });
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
    write(initialAsyncState<Data, Err>(initialState));
  };
  const dataRefetched = () => {
    return lastArgs === null
      ? Promise.resolve(undefined)
      : dataFetched(...lastArgs);
  };

  return { store, stateAtom, dataFetched, dataResetted, dataRefetched };
}

export function useQueryJotai<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
): UseQueryResult<F, Err> {
  const [model] = useState(() => {
    return createJotaiQuery<F, Err>(props);
  });
  const state = useAtomValue(model.stateAtom, { store: model.store });
  return {
    ...state,
    fetchData: model.dataFetched,
    resetStore: model.dataResetted,
    refetch: model.dataRefetched,
  };
}
