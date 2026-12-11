import useSWR, { SWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import useSWRMutation from "swr/mutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import {
  createCar,
  DEFAULT_CARS_QUERY,
  fetchCarsPage,
  getNextCarsPage,
  type CarsPage,
  type CreateCarInput,
} from "../cars";
import { QueryPanel } from "./QueryPanel";
import type { TabProps } from "./tabData";

export function SWRCreateModal(props: CreateModalProps) {
  const templates = useSWRInfinite<CarsPage>(
    (index, previousPage) => {
      if (previousPage && getNextCarsPage(previousPage) === undefined) {
        return null;
      }
      return ["car-templates", index + 1] as const;
    },
    ([, page]) => {
      return fetchCarsPage(
        { ...DEFAULT_CARS_QUERY, page: page as number },
        new AbortController().signal,
      );
    },
    { revalidateOnFocus: false },
  );
  const mutation = useSWRMutation(
    "create-car",
    (_key: string, { arg }: { arg: CreateCarInput }) => {
      return createCar(arg);
    },
  );
  const lastPage = templates.data?.at(-1);
  return (
    <CarFormModal
      {...props}
      templates={{
        data: templates.data ? { pages: templates.data } : undefined,
        error: templates.error,
        isLoading: templates.isLoading,
        isFetchingNextPage:
          templates.isValidating && (templates.data?.length ?? 0) < templates.size,
        hasNextPage: lastPage
          ? getNextCarsPage(lastPage) !== undefined
          : true,
        fetchNextPage: () => {
          return templates.setSize((size) => {
            return size + 1;
          });
        },
      }}
      mutation={{
        mutateAsync: mutation.trigger,
        isPending: mutation.isMutating,
        error: mutation.error,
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

export function SWRTab(props: TabProps) {
  return (
    <SWRConfig value={{ provider: createSWRCache }}>
      <SWRTabContent {...props} />
    </SWRConfig>
  );
}

