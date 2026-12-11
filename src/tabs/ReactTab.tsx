import { useQueryReact } from "../useQuery";
import { useInfiniteQueryReact } from "../useInfiniteQuery";
import { useMutationReact } from "../useMutation";
import { CarFormModal, type CreateModalProps } from "../CarFormModal";
import { QueryPanel } from "./QueryPanel";
import { loadCars, mutationProps, templateProps, usePageFetch, type TabProps } from "./tabData";

export function ReactCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryReact(templateProps);
  const mutation = useMutationReact(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}


export function ReactTab({ params, onParamsChange }: TabProps) {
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

