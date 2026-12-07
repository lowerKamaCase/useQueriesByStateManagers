import { createDomain } from "effector";
import { useUnit } from "effector-react";
import { useEffect, useState } from "react";
import {
  initialInfiniteState,
  nextPageParam,
  type InfiniteData,
  type InfiniteQueryProps,
  type InfiniteQueryResult,
  type InfiniteQueryState,
} from "./core";

export function createEffectorInfiniteQuery<
  PageParam,
  Page,
  Err extends Error = Error,
>(props: InfiniteQueryProps<PageParam, Page>) {
  const domain = createDomain();
  const stateChanged =
    domain.createEvent<InfiniteQueryState<Page, PageParam, Err>>();
  const $state = domain
    .createStore(initialInfiniteState<Page, PageParam, Err>(props))
    .on(stateChanged, (_, next) => {
      return next;
    });
  const fetchPageFx = domain.createEffect<
    { pageParam: PageParam; controller: AbortController },
    Page,
    Err
  >(({ pageParam, controller }) => {
    return props.queryFn(pageParam, controller);
  });
  let controller: AbortController | null = null;
  let requestId = 0;
  let active = false;

  const fetchNextPage = async (): Promise<Page | undefined> => {
    if (active) {
      return undefined;
    }
    const before = $state.getState();
    const pageParam = nextPageParam(props, before.data);
    if (pageParam === undefined) {
      return undefined;
    }
    active = true;
    const currentId = ++requestId;
    const requestController = new AbortController();
    controller = requestController;
    const hasPages = (before.data?.pages.length ?? 0) > 0;
    stateChanged({
      ...before,
      error: undefined,
      isLoading: !hasPages,
      isFetchingNextPage: hasPages,
    });
    const isCurrent = () => {
      return currentId === requestId && !requestController.signal.aborted;
    };
    try {
      const page = await fetchPageFx({
        pageParam,
        controller: requestController,
      });
      if (!isCurrent()) {
        return undefined;
      }
      const previous = $state.getState().data;
      const data: InfiniteData<Page, PageParam> = {
        pages: [...(previous?.pages ?? []), page],
        pageParams: [...(previous?.pageParams ?? []), pageParam],
      };
      stateChanged({
        data,
        error: undefined,
        isLoading: false,
        isFetchingNextPage: false,
        hasNextPage: nextPageParam(props, data) !== undefined,
      });
      return page;
    } catch (error) {
      if (isCurrent()) {
        stateChanged({
          ...$state.getState(),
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
    stateChanged(initialInfiniteState<Page, PageParam, Err>(props));
  };
  const refetch = () => {
    requestId += 1;
    controller?.abort();
    controller = null;
    active = false;
    stateChanged(
      initialInfiniteState<Page, PageParam, Err>({
        ...props,
        initialState: undefined,
      }),
    );
    return fetchNextPage();
  };
  return {
    $state,
    fetchNextPage,
    refetch,
    reset,
    autoFetch: props.initialState === undefined,
  };
}

export function useInfiniteQueryEffector<PageParam, Page, Err = Error>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryResult<Page, PageParam, Err> {
  type ErrorType = Err extends Error ? Err : Error;
  const [model] = useState(() => {
    return createEffectorInfiniteQuery<PageParam, Page, ErrorType>(props);
  });
  useEffect(() => {
    if (model.autoFetch) {
      void model.fetchNextPage();
    }
  }, [model]);
  const state = useUnit(model.$state);
  return {
    ...state,
    error: state.error as Err | undefined,
    fetchNextPage: model.fetchNextPage,
    refetch: model.refetch,
    reset: model.reset,
  };
}
