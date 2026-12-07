# Восемь реализаций `useQuery`

Хуки экспортируются из `src/useQuery/index.ts`:

- `useQueryReact`
- `useQueryZustand`
- `useQueryEffector`
- `useQueryMobX`
- `useQueryJotai`
- `useQueryRxJS`
- `useQueryReatom`
- `useQueryXState`

Все хуки возвращают `data`, `error`, `isLoading`, `fetchData`, `refetch` и `resetStore`. Состояние принадлежит конкретному вызову хука. Provider не требуется. React-версия хранит состояние в хуках React; остальные создают модель своего менеджера в фабрике и подключают её к компоненту через небольшой хук.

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
      {cars.isLoading ? "Загрузка…" : (cars.data?.name ?? "Загрузить")}
    </button>
  );
}
```

Для запроса без payload используйте `queryFn: (controller) => Promise<T>` и `fetchData()`. Типы payload и ответа выводятся из `queryFn`. Необязательный `initialState` задаёт начальное значение `data`; `resetStore()` восстанавливает его. Фабрики получают `queryFn` и `initialState` при создании модели. `queryKey` здесь не нужен: эти реализации не хранят кэш по ключам.

`fetchData` запускает запрос и возвращает `Promise<Data | undefined>` в версиях на React, Zustand, MobX, Jotai, RxJS, Reatom и XState. В версии на Effector это событие, которое возвращает `void`. Ошибка записывается в `error`. Новый вызов отменяет предыдущий через `AbortController` и игнорирует его запоздалый результат. `refetch()` повторяет последние аргументы; до первого запроса и после `resetStore()` он ничего не делает. `resetStore()` отменяет запрос, восстанавливает `initialState` и очищает `error` и `isLoading`. Чтобы сетевая операция действительно прервалась, передайте `controller.signal` в `fetch` или другой API с поддержкой отмены.

Эти хуки намеренно не реализуют кэш, дедупликацию между компонентами, автоматические повторы и инвалидацию. Отдельные `useAsyncMutation` или `useInfiniteStore` имеют смысл вводить тогда, когда для них появятся отличающиеся требования к состоянию и операциям.

Проверки: `npm test` и `npm run build`.
