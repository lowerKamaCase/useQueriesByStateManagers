import { useQueryXState } from "../useQuery";
import { useInfiniteQueryXState } from "../useInfiniteQuery";
import { useMutationXState } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function XStateCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryXState(templateProps);
  const mutation = useMutationXState(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function XStateTab({ params, onParamsChange }: TabProps) {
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

