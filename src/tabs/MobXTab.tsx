import { useQueryMobX } from "../useQuery";
import { useInfiniteQueryMobX } from "../useInfiniteQuery";
import { useMutationMobX } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function MobXCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryMobX(templateProps);
  const mutation = useMutationMobX(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function MobXTab({ params, onParamsChange }: TabProps) {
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

