# Eight `useQuery` implementations

English | [Russian](README.ru.md)

The hooks are exported from `src/useQuery/index.ts`:

- `useQueryReact`
- `useQueryZustand`
- `useQueryEffector`
- `useQueryMobX`
- `useQueryJotai`
- `useQueryRxJS`
- `useQueryReatom`
- `useQueryXState`

All hooks return `data`, `error`, `isLoading`, `fetchData`, `refetch`, and `resetStore`. Each hook call owns its state. No provider is required. The React version uses React's built-in hooks; the other versions create a state-manager model in a factory and connect it to the component through a small hook.

```tsx
import { useQueryZustand } from "./useQuery";

type Car = { id: string; name: string };

function Cars() {
  const cars = useQueryZustand({
    queryFn: async (id: string, controller: AbortController): Promise<Car> => {
      const response = await fetch(`/api/cars/${id}`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<Car>;
    },
  });

  return (
    <button onClick={() => void cars.fetchData("car-1")}>
      {cars.isLoading ? "Loading…" : (cars.data?.name ?? "Load")}
    </button>
  );
}
```

For a query without a payload, use `queryFn: (controller) => Promise<T>` and `fetchData()`. The payload and response types are inferred from `queryFn`. Optional `initialState` sets the initial `data`; `resetStore()` restores it. Factories receive `queryFn` and `initialState` when creating the model. These implementations do not cache by key, so they do not need a `queryKey`.

`fetchData` starts a request and returns `Promise<Data | undefined>` in the React, Zustand, MobX, Jotai, RxJS, Reatom, and XState versions. In the Effector version, it is an event that returns `void`. Errors are stored in `error`. A new call aborts the previous request through `AbortController` and ignores any late result. `refetch()` repeats the last arguments; it does nothing before the first request or after `resetStore()`. `resetStore()` aborts the request, restores `initialState`, and clears `error` and `isLoading`. To actually stop the network operation, pass `controller.signal` to `fetch` or another API that supports cancellation.

These hooks deliberately omit caching, cross-component deduplication, automatic retries, and invalidation. Separate mutation and infinite-query hooks have their own implementations in this project.

Checks: `npm test` and `npm run build`.
