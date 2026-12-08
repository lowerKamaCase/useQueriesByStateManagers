# Eleven ways to load a car catalog

English | [Russian](README.ru.md)

This mini app renders the same car table using React hooks, Zustand, Effector, MobX, Jotai, RxJS, Reatom, XState, TanStack React Query, SWR, and RTK Query. The mock catalog starts with 60 cars. Each tab initially loads 20 cars per page. The table follows the `CarsTable` columns from `D:\myapps\tables-backend`: brand, model, year, price, mileage, color, body type, and date added.

The data lives in `src/cars.ts`. Switching tabs creates a new local state-manager model. React Query and SWR cache results by query parameters; RTK Query creates a Redux store inside its tab. The mock filters and sorts the full catalog before pagination. Changing the search term or sort order resets pagination to page one.

Every tab uses the same car creation form. Its template list loads 20 cars at a time and fetches the next page when scrolled to the bottom. Choosing a template fills the editable form fields, and a mutation from the selected technology creates the car. The table updates after a successful creation. The React Query, SWR, and RTK Query tabs use their respective library hooks.

The base RTK Query API contains only the table query. On the first opening, `RTKQueryCreateModal` injects `getCarTemplates` and `createCar` through `injectEndpoints`, then calls the generated hooks. Injected endpoints remain in the API after the modal closes, so later openings reuse them.

## Run

```powershell
npm install
npm run dev
```

Checks: `npm test`, `npm run lint`, and `npm run build`.

Hook implementations and contracts are documented in [`useQuery`](src/useQuery/README.md), [`useInfiniteQuery`](src/useInfiniteQuery/README.md), and [`useMutation`](src/useMutation/README.md).
