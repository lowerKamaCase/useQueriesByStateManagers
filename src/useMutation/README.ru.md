# Восемь реализаций `useMutation`

[English](README.md) | Русский

Папка экспортирует `useMutationReact`, `useMutationZustand`, `useMutationEffector`, `useMutationMobX`, `useMutationJotai`, `useMutationRxJS`, `useMutationReatom` и `useMutationXState`.

```tsx
const mutation = useMutationJotai({
  mutationFn: (input: CreateCarInput) => createCar(input),
});

mutation.mutate(input);
const car = await mutation.mutateAsync(input);
// mutation.data, mutation.error, mutation.isPending, mutation.reset()
```

`mutateAsync` возвращает результат и пробрасывает ошибку. `mutate` запускает операцию без возвращаемого Promise; ошибка доступна в `error`. `reset()` восстанавливает необязательный `initialState`. При параллельных вызовах каждый Promise завершается самостоятельно, а состояние хука показывает последний запущенный вызов. Состояние изолировано для каждого вызова хука.

Это минимальный вариант: здесь нет колбэков, повторных попыток, очереди мутаций и интеграции с кэшем запросов. Полный интерфейс описан в [документации TanStack Query](https://tanstack.com/query/latest/docs/framework/react/reference/functions/useMutation).
