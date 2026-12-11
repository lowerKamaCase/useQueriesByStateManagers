import { useQueryEffector } from "../useQuery";
import { useInfiniteQueryEffector } from "../useInfiniteQuery";
import { useMutationEffector } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function EffectorCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryEffector(templateProps);
  const mutation = useMutationEffector(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function EffectorTab({ params, onParamsChange }: TabProps) {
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

