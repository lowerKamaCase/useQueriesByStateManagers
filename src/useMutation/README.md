# Eight `useMutation` implementations

English | [Russian](README.ru.md)

This directory exports `useMutationReact`, `useMutationZustand`, `useMutationEffector`, `useMutationMobX`, `useMutationJotai`, `useMutationRxJS`, `useMutationReatom`, and `useMutationXState`.

```tsx
const mutation = useMutationJotai({
  mutationFn: (input: CreateCarInput) => createCar(input),
});

mutation.mutate(input);
const car = await mutation.mutateAsync(input);
// mutation.data, mutation.error, mutation.isPending, mutation.reset()
```

`mutateAsync` returns the result or rejects with the error. `mutate` starts the operation without returning its Promise; errors are available in `error`. `reset()` restores the optional `initialState`. Concurrent calls settle independently, while the hook state reflects the most recently started call. Each hook call owns its state.

These are minimal implementations. They do not include callbacks, retries, mutation queues, or query-cache integration. See the [TanStack Query documentation](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useMutation) for the full API.
