import {
  useInfiniteQueryReact,
  useInfiniteQueryZustand,
  useInfiniteQueryEffector,
  useInfiniteQueryMobX,
  useInfiniteQueryJotai,
  useInfiniteQueryRxJS,
  useInfiniteQueryReatom,
  useInfiniteQueryXState,
} from "./useInfiniteQuery";
import {
  useMutationReact,
  useMutationZustand,
  useMutationEffector,
  useMutationMobX,
  useMutationJotai,
  useMutationRxJS,
  useMutationReatom,
  useMutationXState,
} from "./useMutation";
import {
  useInfiniteQuery as useTanStackInfiniteQuery,
  useMutation as useTanStackMutation,
} from "@tanstack/react-query";
import { CarFormModal, type CreateModalProps } from "./CarFormModal";
import {
  createCar,
  DEFAULT_CARS_QUERY,
  fetchCarsPage,
  getNextCarsPage,
} from "./cars";

const loadTemplatePage = (pageParam: number, controller: AbortController) => {
  return fetchCarsPage(
    { ...DEFAULT_CARS_QUERY, page: pageParam },
    controller.signal,
  );
};
const templateProps = {
  queryFn: loadTemplatePage,
  initialPageParam: 1,
  getNextPageParam: getNextCarsPage,
};
const mutationProps = { mutationFn: createCar };

export function ReactCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryReact(templateProps);
  const mutation = useMutationReact(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function ZustandCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryZustand(templateProps);
  const mutation = useMutationZustand(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function EffectorCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryEffector(templateProps);
  const mutation = useMutationEffector(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function MobXCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryMobX(templateProps);
  const mutation = useMutationMobX(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function JotaiCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryJotai(templateProps);
  const mutation = useMutationJotai(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function RxJSCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryRxJS(templateProps);
  const mutation = useMutationRxJS(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function ReatomCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryReatom(templateProps);
  const mutation = useMutationReatom(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function XStateCreateModal(props: CreateModalProps) {
  const templates = useInfiniteQueryXState(templateProps);
  const mutation = useMutationXState(mutationProps);
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}

export function TanStackCreateModal(props: CreateModalProps) {
  const templates = useTanStackInfiniteQuery({
    queryKey: ["car-templates"],
    queryFn: ({ pageParam, signal }) => {
      return fetchCarsPage({ ...DEFAULT_CARS_QUERY, page: pageParam }, signal);
    },
    initialPageParam: 1,
    getNextPageParam: getNextCarsPage,
  });
  const mutation = useTanStackMutation({ mutationFn: createCar });
  return <CarFormModal {...props} templates={templates} mutation={mutation} />;
}
