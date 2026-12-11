import { useQueryJotai } from "../useQuery";
import { useInfiniteQueryJotai } from "../useInfiniteQuery";
import { useMutationJotai } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function JotaiCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryJotai(templateProps);
  const mutation = useMutationJotai(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function JotaiTab({ params, onParamsChange }: TabProps) {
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

