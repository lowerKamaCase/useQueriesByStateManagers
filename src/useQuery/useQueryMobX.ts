import { observable, reaction, runInAction } from "mobx";
import { useCallback, useState, useSyncExternalStore } from "react";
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

function createMobXQuery<F extends QueryFn, Err>({
  queryFn,
  initialState,
}: UseQueryProps<F>) {
  type Data = ResponseDto<F>;
  const box = observable.box<AsyncState<Data, Err>>(
    initialAsyncState<Data, Err>(initialState),
    {
      deep: false,
    },
  );
  const read = () => {
    return box.get();
  };
  const write = (next: AsyncState<Data, Err>) => {
    runInAction(() => {
      box.set(next);
    });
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

  return { box, dataFetched, dataResetted, dataRefetched };
}

export function useQueryMobX<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
): UseQueryResult<F, Err> {
  const [model] = useState(() => {
    return createMobXQuery<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      return reaction(() => {
        return model.box.get();
      }, notify);
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.box.get();
  }, [model]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return {
    ...state,
    fetchData: model.dataFetched,
    resetStore: model.dataResetted,
    refetch: model.dataRefetched,
  };
}
