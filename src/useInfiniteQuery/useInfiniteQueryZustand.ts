import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import {
  initialInfiniteState,
  nextPageParam,
  type InfiniteData,
  type InfiniteQueryProps,
  type InfiniteQueryResult,
  type InfiniteQueryState,
} from "./core";

function createZustandInfiniteQuery<PageParam, Page, Err>(
  props: InfiniteQueryProps<PageParam, Page>,
) {
  const store = createStore<InfiniteQueryState<Page, PageParam, Err>>(() => {
    return initialInfiniteState<Page, PageParam, Err>(props);
  });
  const read = () => {
    return store.getState();
  };
  const write = (next: InfiniteQueryState<Page, PageParam, Err>) => {
    store.setState(next, true);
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
    store,
    fetchNextPage,
    refetch,
    reset,
    autoFetch: props.initialState === undefined,
  };
}

export function useInfiniteQueryZustand<PageParam, Page, Err = Error>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryResult<Page, PageParam, Err> {
  const [model] = useState(() => {
    return createZustandInfiniteQuery<PageParam, Page, Err>(props);
  });
  useEffect(() => {
    if (model.autoFetch) {
      void model.fetchNextPage();
    }
  }, [model]);
  const state = useStore(model.store);
  return {
    ...state,
    fetchNextPage: model.fetchNextPage,
    refetch: model.refetch,
    reset: model.reset,
  };
}
