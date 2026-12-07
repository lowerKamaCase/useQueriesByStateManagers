import { useCallback, useState, useSyncExternalStore } from "react";
import { assign, createActor, createMachine } from "xstate";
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

function createXStateQuery<F extends QueryFn, Err>({
  queryFn,
  initialState,
}: UseQueryProps<F>) {
  type Data = ResponseDto<F>;
  const machine = createMachine({
    types: {} as {
      context: AsyncState<Data, Err>;
      events:
        | { type: "FETCH" }
        | { type: "RESOLVE"; data: Data }
        | { type: "REJECT"; error: Err }
        | { type: "RESET" };
    },
    context: initialAsyncState<Data, Err>(initialState),
    initial: "idle",
    states: {
      idle: {},
      loading: {},
      success: {},
      failure: {},
    },
    on: {
      FETCH: {
        target: ".loading",
        actions: assign({
          error: () => {
            return undefined;
          },
          isLoading: () => {
            return true;
          },
        }),
      },
      RESOLVE: {
        target: ".success",
        actions: assign({
          data: ({ event }) => {
            return event.data;
          },
          error: () => {
            return undefined;
          },
          isLoading: () => {
            return false;
          },
        }),
      },
      REJECT: {
        target: ".failure",
        actions: assign({
          error: ({ event }) => {
            return event.error;
          },
          isLoading: () => {
            return false;
          },
        }),
      },
      RESET: {
        target: ".idle",
        actions: assign(() => {
          return initialAsyncState<Data, Err>(initialState);
        }),
      },
    },
  });
  const actor = createActor(machine).start();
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
    actor.send({ type: "FETCH" });

    const isCurrent = () => {
      return currentId === requestId && !requestController.signal.aborted;
    };
    try {
      const response = await callQuery(queryFn, args, requestController);
      if (!isCurrent()) {
        return undefined;
      }
      const data = response;
      actor.send({ type: "RESOLVE", data });
      return data;
    } catch (error) {
      if (isCurrent()) {
        actor.send({ type: "REJECT", error: error as Err });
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
    actor.send({ type: "RESET" });
  };
  const dataRefetched = () => {
    return lastArgs === null
      ? Promise.resolve(undefined)
      : dataFetched(...lastArgs);
  };

  return { actor, dataFetched, dataResetted, dataRefetched };
}

export function useQueryXState<F extends QueryFn, Err = Error>(
  props: UseQueryProps<F>,
): UseQueryResult<F, Err> {
  const [model] = useState(() => {
    return createXStateQuery<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      const subscription = model.actor.subscribe(notify);
      return () => {
        subscription.unsubscribe();
      };
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.actor.getSnapshot();
  }, [model]);
  const snapshot = useSyncExternalStore(subscribe, getSnapshot);
  return {
    ...snapshot.context,
    isLoading: snapshot.matches("loading"),
    fetchData: model.dataFetched,
    resetStore: model.dataResetted,
    refetch: model.dataRefetched,
  };
}
