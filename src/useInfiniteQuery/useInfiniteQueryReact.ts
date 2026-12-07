import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  initialInfiniteState,
  nextPageParam,
  type InfiniteData,
  type InfiniteQueryProps,
  type InfiniteQueryResult,
  type InfiniteQueryState,
} from "./core";

export function useInfiniteQueryReact<PageParam, Page, Err = Error>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryResult<Page, PageParam, Err> {
  const [options] = useState(props);
  const [state, setState] = useState(() => {
    return initialInfiniteState<Page, PageParam, Err>(options);
  });
  const stateRef = useRef(state);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const activeRef = useRef(false);

  const write = useCallback(
    (next: InfiniteQueryState<Page, PageParam, Err>) => {
      stateRef.current = next;
      setState(next);
    },
    [],
  );

  const fetchNextPage = useCallback(async (): Promise<Page | undefined> => {
    if (activeRef.current) {
      return undefined;
    }
    const before = stateRef.current;
    const pageParam = nextPageParam(options, before.data);
    if (pageParam === undefined) {
      return undefined;
    }
    activeRef.current = true;
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    const hasPages = (before.data?.pages.length ?? 0) > 0;
    write({
      ...before,
      error: undefined,
      isLoading: !hasPages,
      isFetchingNextPage: hasPages,
    });
    const isCurrent = () => {
      return requestId === requestIdRef.current && !controller.signal.aborted;
    };
    try {
      const page = await options.queryFn(pageParam, controller);
      if (!isCurrent()) {
        return undefined;
      }
      const previous = stateRef.current.data;
      const data: InfiniteData<Page, PageParam> = {
        pages: [...(previous?.pages ?? []), page],
        pageParams: [...(previous?.pageParams ?? []), pageParam],
      };
      write({
        data,
        error: undefined,
        isLoading: false,
        isFetchingNextPage: false,
        hasNextPage: nextPageParam(options, data) !== undefined,
      });
      return page;
    } catch (error) {
      if (isCurrent()) {
        write({
          ...stateRef.current,
          error: error as Err,
          isLoading: false,
          isFetchingNextPage: false,
        });
      }
      return undefined;
    } finally {
      if (requestId === requestIdRef.current) {
        activeRef.current = false;
        controllerRef.current = null;
      }
    }
  }, [options, write]);

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    activeRef.current = false;
    write(initialInfiniteState<Page, PageParam, Err>(options));
  }, [options, write]);

  const refetch = useCallback(() => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    activeRef.current = false;
    write(
      initialInfiniteState<Page, PageParam, Err>({
        ...options,
        initialState: undefined,
      }),
    );
    return fetchNextPage();
  }, [options, write, fetchNextPage]);

  useEffect(() => {
    if (!options.initialState) {
      void fetchNextPage();
    }
  }, [options, fetchNextPage]);

  return useMemo(() => {
    return { ...state, fetchNextPage, refetch, reset };
  }, [state, fetchNextPage, refetch, reset]);
}
