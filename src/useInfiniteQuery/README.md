# Eight `useInfiniteQuery` implementations

English | [Russian](README.ru.md)

This directory exports `useInfiniteQueryReact`, `useInfiniteQueryZustand`, `useInfiniteQueryEffector`, `useInfiniteQueryMobX`, `useInfiniteQueryJotai`, `useInfiniteQueryRxJS`, `useInfiniteQueryReatom`, and `useInfiniteQueryXState`.

```tsx
const query = useInfiniteQueryZustand({
  queryFn: (pageParam: number, controller: AbortController) =>
    fetchPage(pageParam, { signal: controller.signal }),
  initialPageParam: 1,
  getNextPageParam: (lastPage) => lastPage.nextPage,
});

const items = query.data?.pages.flatMap((page) => page.items) ?? [];
// query.fetchNextPage(), query.refetch(), query.reset()
```

The first page loads on mount unless `initialState` is set. `data` contains `pages` and `pageParams`. `fetchNextPage()` appends a page, while `getNextPageParam` determines `hasNextPage`. `refetch()` reloads only the first page; `reset()` restores `initialState`. Each hook call owns its state.

These are minimal implementations. They do not provide caching, `queryKey`, previous-page loading, `maxPages`, or reloading all accumulated pages. See the [TanStack Query documentation](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useInfiniteQuery) for the full API.
