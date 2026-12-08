import {
  useQuery as useTanStackQuery,
  useQueryClient,
} from "@tanstack/react-query";
import useSWR, { SWRConfig } from "swr";
import {
  useEffect,
  useState,
  type ComponentType,
  type KeyboardEvent,
} from "react";
import { CarsTable } from "./CarsTable";
import {
  EffectorCreateModal,
  JotaiCreateModal,
  MobXCreateModal,
  ReactCreateModal,
  ReatomCreateModal,
  RxJSCreateModal,
  SWRCreateModal,
  TanStackCreateModal,
  XStateCreateModal,
  ZustandCreateModal,
} from "./CarCreateAdapters";
import type { CreateModalProps } from "./CarFormModal";
import {
  DEFAULT_CARS_QUERY,
  fetchCarsPage,
  mockCars,
  PAGE_SIZE,
  type CarsPage,
  type CarsQueryParams,
} from "./cars";
import {
  useQueryEffector,
  useQueryJotai,
  useQueryMobX,
  useQueryReact,
  useQueryReatom,
  useQueryRxJS,
  useQueryXState,
  useQueryZustand,
} from "./useQuery";
import {
  RTKCarsProvider,
  RTKQueryCreateModal,
  useGetCarsQuery,
} from "./rtkCarsApi";
import { toQueryError } from "./queryError";

const loadCars = (params: CarsQueryParams, controller: AbortController) => {
  return fetchCarsPage(params, controller.signal);
};

type CarsQuery = {
  data: CarsPage | undefined;
  error: Error | null | undefined;
  isLoading: boolean;
};

type TabProps = {
  params: CarsQueryParams;
  onParamsChange: (params: CarsQueryParams) => void;
};

function usePageFetch(
  fetchData: (params: CarsQueryParams) => unknown,
  params: CarsQueryParams,
) {
  useEffect(() => {
    void fetchData(params);
  }, [fetchData, params]);
}

function QueryPanel({
  name,
  description,
  query,
  onRefresh,
  CreateModal,
  onCreated,
  params,
  onParamsChange,
}: {
  name: string;
  description: string;
  query: CarsQuery;
  onRefresh: () => void;
  CreateModal: ComponentType<CreateModalProps>;
  onCreated?: () => void;
  params: CarsQueryParams;
  onParamsChange: (params: CarsQueryParams) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const pageData =
    query.data?.params.page === params.page &&
    query.data.params.search === params.search &&
    query.data.params.sortBy === params.sortBy &&
    query.data.params.order === params.order
      ? query.data
      : undefined;
  const cars = pageData?.items ?? [];
  const total = pageData?.total ?? mockCars.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const status = query.isLoading
    ? "Loading"
    : query.error
      ? "Error"
      : pageData
        ? "Ready"
        : "Waiting";

  return (
    <>
      <div className="panel-heading">
        <div>
          <div className="panel-eyebrow">Active data source</div>
          <h2>{name}</h2>
          <p>{description}</p>
        </div>
        <div className="panel-actions">
          <span
            className={`status-badge ${query.isLoading ? "loading" : query.error ? "error" : pageData ? "ready" : "idle"}`}
            role="status"
          >
            <span className="status-dot" />
            {status}
          </span>
          <button
            className="create-button"
            type="button"
            onClick={() => {
              setCreateOpen(true);
            }}
          >
            + Create car
          </button>
          <button
            className="refresh-button"
            type="button"
            onClick={onRefresh}
            disabled={query.isLoading}
          >
            Refresh data
          </button>
        </div>
      </div>
      {query.error && (
        <div className="error-banner" role="alert">
          Could not load cars: {query.error.message}
        </div>
      )}
      <CarsTable
        cars={cars}
        isLoading={query.isLoading}
        total={total}
        search={params.search}
        sortBy={params.sortBy}
        order={params.order}
        onSearchChange={(search) => {
          onParamsChange({ ...params, search, page: 1 });
        }}
        onSortChange={(sortBy) => {
          onParamsChange({
            ...params,
            sortBy,
            order:
              sortBy === params.sortBy && params.order === "asc"
                ? "desc"
                : "asc",
            page: 1,
          });
        }}
      />
      <nav className="pagination" aria-label="Catalog pages">
        <span>
          Items {total === 0 ? 0 : (params.page - 1) * PAGE_SIZE + 1}–
          {Math.min(params.page * PAGE_SIZE, total)} of {total}
        </span>
        <div className="pagination-controls">
          <button
            type="button"
            disabled={params.page === 1}
            onClick={() => {
              onParamsChange({ ...params, page: params.page - 1 });
            }}
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, index) => {
            const pageNumber = index + 1;
            return (
              <button
                key={pageNumber}
                type="button"
                aria-label={`Page ${pageNumber}`}
                aria-current={params.page === pageNumber ? "page" : undefined}
                className={params.page === pageNumber ? "current" : undefined}
                onClick={() => {
                  onParamsChange({ ...params, page: pageNumber });
                }}
              >
                {pageNumber}
              </button>
            );
          })}
          <button
            type="button"
            disabled={params.page === totalPages}
            onClick={() => {
              onParamsChange({ ...params, page: params.page + 1 });
            }}
          >
            Next
          </button>
        </div>
      </nav>
      {createOpen && (
        <CreateModal
          onClose={() => {
            setCreateOpen(false);
          }}
          onCreated={() => {
            onCreated?.();
            setCreateOpen(false);
          }}
        />
      )}
    </>
  );
}

function ReactTab({ params, onParamsChange }: TabProps) {
  const query = useQueryReact({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="React"
      CreateModal={ReactCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="Local state with React's built-in hooks."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function ZustandTab({ params, onParamsChange }: TabProps) {
  const query = useQueryZustand({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="Zustand"
      CreateModal={ZustandCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="A separate Zustand store for this tab."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function EffectorTab({ params, onParamsChange }: TabProps) {
  const query = useQueryEffector({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="Effector"
      CreateModal={EffectorCreateModal}
      onCreated={() => {
        query.refetch();
      }}
      description="Effector events, effects, and stores."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        query.refetch();
      }}
    />
  );
}

function MobXTab({ params, onParamsChange }: TabProps) {
  const query = useQueryMobX({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="MobX"
      CreateModal={MobXCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="Observable state with MobX."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function JotaiTab({ params, onParamsChange }: TabProps) {
  const query = useQueryJotai({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="Jotai"
      CreateModal={JotaiCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="A Jotai atom and a local store."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function RxJSTab({ params, onParamsChange }: TabProps) {
  const query = useQueryRxJS({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="RxJS"
      CreateModal={RxJSCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="A state stream built with BehaviorSubject."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function ReatomTab({ params, onParamsChange }: TabProps) {
  const query = useQueryReatom({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="Reatom"
      CreateModal={ReatomCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="A local Reatom context and atom."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function XStateTab({ params, onParamsChange }: TabProps) {
  const query = useQueryXState({ queryFn: loadCars });
  usePageFetch(query.fetchData, params);
  return (
    <QueryPanel
      name="XState"
      CreateModal={XStateCreateModal}
      onCreated={() => {
        void query.refetch();
      }}
      description="Request states modeled with XState."
      params={params}
      onParamsChange={onParamsChange}
      query={query}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function TanStackQueryTab({ params, onParamsChange }: TabProps) {
  const queryClient = useQueryClient();
  const query = useTanStackQuery({
    queryKey: ["cars", params],
    queryFn: ({ signal }) => {
      return fetchCarsPage(params, signal);
    },
  });
  return (
    <QueryPanel
      name="React Query"
      CreateModal={TanStackCreateModal}
      onCreated={() => {
        void queryClient.invalidateQueries({ queryKey: ["cars"] });
        void queryClient.invalidateQueries({ queryKey: ["car-templates"] });
      }}
      description="TanStack Query caches results by catalog parameters."
      params={params}
      onParamsChange={onParamsChange}
      query={{
        data: query.data,
        error: query.error,
        isLoading: query.isFetching,
      }}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function SWRTabContent({ params, onParamsChange }: TabProps) {
  const query = useSWR(
    ["cars", params] as const,
    ([, queryParams]) => {
      return fetchCarsPage(queryParams, new AbortController().signal);
    },
    { revalidateOnFocus: false },
  );
  return (
    <QueryPanel
      name="SWR"
      CreateModal={SWRCreateModal}
      onCreated={() => {
        void query.mutate();
      }}
      description="SWR caches results by catalog parameters."
      params={params}
      onParamsChange={onParamsChange}
      query={{
        data: query.data,
        error: query.error,
        isLoading: query.isValidating,
      }}
      onRefresh={() => {
        void query.mutate();
      }}
    />
  );
}

function createSWRCache() {
  return new Map();
}

function SWRTab(props: TabProps) {
  return (
    <SWRConfig value={{ provider: createSWRCache }}>
      <SWRTabContent {...props} />
    </SWRConfig>
  );
}

function RTKQueryTabContent({ params, onParamsChange }: TabProps) {
  const query = useGetCarsQuery(params);
  return (
    <QueryPanel
      name="RTK Query"
      CreateModal={RTKQueryCreateModal}
      description="RTK Query stores requests in this tab's Redux store."
      params={params}
      onParamsChange={onParamsChange}
      query={{
        data: query.data,
        error: query.error ? toQueryError(query.error) : undefined,
        isLoading: query.isFetching,
      }}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

function RTKQueryTab(props: TabProps) {
  return (
    <RTKCarsProvider>
      <RTKQueryTabContent {...props} />
    </RTKCarsProvider>
  );
}

const tabs: {
  id: string;
  label: string;
  Component: ComponentType<TabProps>;
}[] = [
  { id: "react", label: "React", Component: ReactTab },
  { id: "zustand", label: "Zustand", Component: ZustandTab },
  { id: "effector", label: "Effector", Component: EffectorTab },
  { id: "mobx", label: "MobX", Component: MobXTab },
  { id: "jotai", label: "Jotai", Component: JotaiTab },
  { id: "rxjs", label: "RxJS", Component: RxJSTab },
  { id: "reatom", label: "Reatom", Component: ReatomTab },
  { id: "xstate", label: "XState", Component: XStateTab },
  { id: "react-query", label: "React Query", Component: TanStackQueryTab },
  { id: "swr", label: "SWR", Component: SWRTab },
  { id: "rtk-query", label: "RTK Query", Component: RTKQueryTab },
];

export function App() {
  const [activeId, setActiveId] = useState("react");
  const [params, setParams] = useState<CarsQueryParams>(DEFAULT_CARS_QUERY);
  const activeTab =
    tabs.find((tab) => {
      return tab.id === activeId;
    }) ?? tabs[0];
  const ActiveComponent = activeTab.Component;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveId(nextTab.id);
    setParams(DEFAULT_CARS_QUERY);
    document.getElementById(`tab-${nextTab.id}`)?.focus();
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="header-mark" aria-hidden="true">
          Q
        </div>
        <div>
          <span className="app-kicker">STATE MANAGEMENT / SERVER DATA</span>
          <h1>One catalog. Eleven ways to load data.</h1>
          <p>
            60 starter cars, 20 per page. Each tab lets you create a car with
            a form and a template list that loads more as you scroll.
          </p>
        </div>
      </header>

      <div className="workspace-card">
        <nav
          className="tabs"
          role="tablist"
          aria-label="Data loading method"
        >
          {tabs.map((tab, index) => {
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeId === tab.id}
                aria-controls="cars-panel"
                tabIndex={activeId === tab.id ? 0 : -1}
                className={activeId === tab.id ? "tab active" : "tab"}
                onClick={() => {
                  setActiveId(tab.id);
                  setParams(DEFAULT_CARS_QUERY);
                }}
                onKeyDown={(event) => {
                  handleTabKeyDown(event, index);
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
        <section
          id="cars-panel"
          className="tab-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab.id}`}
        >
          <ActiveComponent
            key={activeTab.id}
            params={params}
            onParamsChange={setParams}
          />
        </section>
      </div>
      <p className="app-note">
        Data comes from a local asynchronous mock. The table, template list,
        and car creation use the hooks of the selected tab.
      </p>
    </main>
  );
}
