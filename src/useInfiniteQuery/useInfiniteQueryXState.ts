import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { assign, createActor, createMachine } from "xstate";
import {
  initialInfiniteState,
  nextPageParam,
  type InfiniteData,
  type InfiniteQueryProps,
  type InfiniteQueryResult,
  type InfiniteQueryState,
} from "./core";

function createXStateInfiniteQuery<PageParam, Page, Err>(
  props: InfiniteQueryProps<PageParam, Page>,
) {
  const machine = createMachine({
    types: {} as {
      context: InfiniteQueryState<Page, PageParam, Err>;
      events: {
        type: "SET";
        next: InfiniteQueryState<Page, PageParam, Err>;
      };
    },
    context: initialInfiniteState<Page, PageParam, Err>(props),
    initial: "idle",
    states: { idle: {}, loading: {}, fetchingNext: {} },
    on: {
      SET: [
        {
          guard: ({ event }) => {
            return event.next.isLoading;
          },
          target: ".loading",
          actions: assign(({ event }) => {
            return event.next;
          }),
        },
        {
          guard: ({ event }) => {
            return event.next.isFetchingNextPage;
          },
          target: ".fetchingNext",
          actions: assign(({ event }) => {
            return event.next;
          }),
        },
        {
          target: ".idle",
          actions: assign(({ event }) => {
            return event.next;
          }),
        },
      ],
    },
  });
  const actor = createActor(machine).start();
  const read = () => {
    return actor.getSnapshot().context;
  };
  const write = (next: InfiniteQueryState<Page, PageParam, Err>) => {
    actor.send({ type: "SET", next });
  };
  let controller: AbortController | null = null;
  let requestId = 0;
  let active = false;

  const fetchNextPage = async (): Promise<Page | undefined> => {
    if (active) {
      return undefined;
    }
    const before = read();
    const pageParam = nextPageParam(props, before.data);
    if (pageParam === undefined) {
      return undefined;
    }
    active = true;
    const currentId = ++requestId;
    const requestController = new AbortController();
    controller = requestController;
    const hasPages = (before.data?.pages.length ?? 0) > 0;
    write({
      ...before,
      error: undefined,
      isLoading: !hasPages,
      isFetchingNextPage: hasPages,
    });
    const isCurrent = () => {
      return currentId === requestId && !requestController.signal.aborted;
    };
    try {
      const page = await props.queryFn(pageParam, requestController);
      if (!isCurrent()) {
        return undefined;
      }
      const previous = read().data;
      const data: InfiniteData<Page, PageParam> = {
        pages: [...(previous?.pages ?? []), page],
        pageParams: [...(previous?.pageParams ?? []), pageParam],
      };
      write({
        data,
        error: undefined,
        isLoading: false,
        isFetchingNextPage: false,
        hasNextPage: nextPageParam(props, data) !== undefined,
      });
      return page;
    } catch (error) {
      if (isCurrent()) {
        write({
          ...read(),
          error: error as Err,
          isLoading: false,
          isFetchingNextPage: false,
        });
      }
      return undefined;
    } finally {
      if (currentId === requestId) {
        active = false;
        controller = null;
      }
    }
  };
  const reset = () => {
    requestId += 1;
    controller?.abort();
    controller = null;
    active = false;
    write(initialInfiniteState<Page, PageParam, Err>(props));
  };
  const refetch = () => {
    requestId += 1;
    controller?.abort();
    controller = null;
    active = false;
    write(
      initialInfiniteState<Page, PageParam, Err>({
        ...props,
        initialState: undefined,
      }),
    );
    return fetchNextPage();
  };
  return {
    actor,
    fetchNextPage,
    refetch,
    reset,
    autoFetch: props.initialState === undefined,
  };
}

export function useInfiniteQueryXState<PageParam, Page, Err = Error>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryResult<Page, PageParam, Err> {
  const [model] = useState(() => {
    return createXStateInfiniteQuery<PageParam, Page, Err>(props);
  });
  useEffect(() => {
    if (model.autoFetch) {
      void model.fetchNextPage();
    }
  }, [model]);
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
  const state = useSyncExternalStore(subscribe, getSnapshot).context;
  return {
    ...state,
    fetchNextPage: model.fetchNextPage,
    refetch: model.refetch,
    reset: model.reset,
  };
}
