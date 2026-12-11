import { useQueryZustand } from "../useQuery";
import { useInfiniteQueryZustand } from "../useInfiniteQuery";
import { useMutationZustand } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function ZustandCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryZustand(templateProps);
  const mutation = useMutationZustand(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function ZustandTab({ params, onParamsChange }: TabProps) {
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

