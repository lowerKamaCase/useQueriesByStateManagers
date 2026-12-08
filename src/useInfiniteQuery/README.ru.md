# Восемь реализаций `useInfiniteQuery`

[English](README.md) | Русский

Папка экспортирует `useInfiniteQueryReact`, `useInfiniteQueryZustand`, `useInfiniteQueryEffector`, `useInfiniteQueryMobX`, `useInfiniteQueryJotai`, `useInfiniteQueryRxJS`, `useInfiniteQueryReatom` и `useInfiniteQueryXState`.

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

Первая страница загружается при монтировании, если `initialState` не задан. `data` хранит `pages` и `pageParams`. `fetchNextPage()` добавляет страницу, `hasNextPage` вычисляется через `getNextPageParam`. `refetch()` загружает заново только первую страницу; `reset()` восстанавливает `initialState`. Состояние изолировано для каждого вызова хука.

Это минимальный вариант: здесь нет кэша, `queryKey`, загрузки предыдущих страниц, `maxPages` и повторной загрузки всех накопленных страниц. Полный интерфейс описан в [документации TanStack Query](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useInfiniteQuery).
