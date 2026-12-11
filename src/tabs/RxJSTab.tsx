import { useQueryRxJS } from "../useQuery";
import { useInfiniteQueryRxJS } from "../useInfiniteQuery";
import { useMutationRxJS } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function RxJSCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryRxJS(templateProps);
  const mutation = useMutationRxJS(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function RxJSTab({ params, onParamsChange }: TabProps) {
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

