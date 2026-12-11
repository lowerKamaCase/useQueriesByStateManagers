import { useQueryReatom } from "../useQuery";
import { useInfiniteQueryReatom } from "../useInfiniteQuery";
import { useMutationReatom } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function ReatomCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryReatom(templateProps);
  const mutation = useMutationReatom(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function ReatomTab({ params, onParamsChange }: TabProps) {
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

