import { atom, createCtx } from "@reatom/core";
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

function createReatomQuery<F extends QueryFn, Err>({
  queryFn,
  initialState,
}: UseQueryProps<F>) {
  type Data = ResponseDto<F>;
  const ctx = createCtx();
  const stateAtom = atom<AsyncState<Data, Err>>(
    initialAsyncState<Data, Err>(initialState),
  );
  const read = () => {
    return ctx.get(stateAtom);
  };
  const write = (next: AsyncState<Data, Err>) => {
    stateAtom(ctx, next);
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

  return { ctx, stateAtom, dataFetched, dataResetted, dataRefetched };
}

export function useQueryReatom<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
): UseQueryResult<F, Err> {
  const [model] = useState(() => {
    return createReatomQuery<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      return model.ctx.subscribe(model.stateAtom, notify);
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.ctx.get(model.stateAtom);
  }, [model]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return {
    ...state,
    fetchData: model.dataFetched,
    resetStore: model.dataResetted,
    refetch: model.dataRefetched,
  };
}
