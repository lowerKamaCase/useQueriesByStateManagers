import {
  useInfiniteQuery as useTanStackInfiniteQuery,
  useMutation as useTanStackMutation,
  useQuery as useTanStackQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { createCar, DEFAULT_CARS_QUERY, fetchCarsPage, getNextCarsPage } from "../cars";
import { QueryPanel } from "./QueryPanel";
import type { TabProps } from "./tabData";

export function TanStackCreateModal(props: CreateModalProps) {
  const templates = useTanStackInfiniteQuery({
    queryKey: ["car-templates"],
    queryFn: ({ pageParam, signal }) => {
      return fetchCarsPage({ ...DEFAULT_CARS_QUERY, page: pageParam }, signal);
    },
    initialPageParam: 1,
    getNextPageParam: getNextCarsPage,
    gcTime: 0,
  });
  const mutation = useTanStackMutation({ mutationFn: createCar });
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function TanStackQueryTab({ params, onParamsChange }: TabProps) {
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

