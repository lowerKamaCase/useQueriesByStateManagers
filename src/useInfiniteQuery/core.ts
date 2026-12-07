export type InfiniteQueryFn<PageParam, Page> = (
  pageParam: PageParam,
  controller: AbortController,
) => Promise<Page>;

export type InfiniteData<Page, PageParam> = {
  pages: Page[];
  pageParams: PageParam[];
};

export type InfiniteQueryProps<PageParam, Page> = {
  queryFn: InfiniteQueryFn<PageParam, Page>;
  initialPageParam: PageParam;
  getNextPageParam: (
    lastPage: Page,
    allPages: Page[],
    lastPageParam: PageParam,
    allPageParams: PageParam[],
  ) => PageParam | null | undefined;
  initialState?: InfiniteData<Page, PageParam>;
};

export type InfiniteQueryState<Page, PageParam, Err> = {
  data: InfiniteData<Page, PageParam> | undefined;
  error: Err | undefined;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
};

export type InfiniteQueryResult<
  Page,
  PageParam,
  Err = Error,
> = InfiniteQueryState<Page, PageParam, Err> & {
  fetchNextPage: () => Promise<Page | undefined>;
  refetch: () => Promise<Page | undefined>;
  reset: () => void;
};

export function initialInfiniteState<Page, PageParam, Err>(
  props: InfiniteQueryProps<PageParam, Page>,
): InfiniteQueryState<Page, PageParam, Err> {
  const data = props.initialState
    ? {
        pages: [...props.initialState.pages],
        pageParams: [...props.initialState.pageParams],
      }
    : undefined;
  return {
    data,
    error: undefined,
    isLoading: false,
    isFetchingNextPage: false,
    hasNextPage: nextPageParam(props, data) !== undefined,
  };
}

export function nextPageParam<PageParam, Page>(
  props: InfiniteQueryProps<PageParam, Page>,
  data: InfiniteData<Page, PageParam> | undefined,
): PageParam | undefined {
  if (!data || data.pages.length === 0) {
    return props.initialPageParam;
  }
  const index = data.pages.length - 1;
  return (
    props.getNextPageParam(
      data.pages[index],
      data.pages,
      data.pageParams[index],
      data.pageParams,
    ) ?? undefined
  );
}
