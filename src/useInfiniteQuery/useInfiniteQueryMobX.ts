import { observable, reaction, runInAction } from "mobx";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  initialInfiniteState,
  nextPageParam,
  type InfiniteData,
  type InfiniteQueryProps,
  type InfiniteQueryResult,
  type InfiniteQueryState,
} from "./core";

function createMobXInfiniteQuery<PageParam, Page, Err>(
  props: InfiniteQueryProps<PageParam, Page>,
) {
  const box = observable.box<InfiniteQueryState<Page, PageParam, Err>>(
    initialInfiniteState<Page, PageParam, Err>(props),
    { deep: false },
  );
  const read = () => {
    return box.get();
  };
  const write = (next: InfiniteQueryState<Page, PageParam, Err>) => {
    runInAction(() => {
      box.set(next);
    });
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
    box,
    fetchNextPage,
    refetch,
    reset,
    autoFetch: props.initialState === undefined,
  };
}

export function useInfiniteQueryMobX<PageParam, Page, Err = Error>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryResult<Page, PageParam, Err> {
  const [model] = useState(() => {
    return createMobXInfiniteQuery<PageParam, Page, Err>(props);
  });
  useEffect(() => {
    if (model.autoFetch) {
      void model.fetchNextPage();
    }
  }, [model]);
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
    fetchNextPage: model.fetchNextPage,
    refetch: model.refetch,
    reset: model.reset,
  };
}
