import { atom, createStore, useAtomValue } from "jotai";
import { useState } from "react";
import {
  callMutation,
  initialMutationState,
  type MutationArgs,
  type MutationData,
  type MutationFn,
  type MutationProps,
  type MutationResult,
  type MutationState,
} from "./core";

function createJotaiMutation<F extends MutationFn, Err>({
  mutationFn,
  initialState,
}: MutationProps<F>) {
  type Data = MutationData<F>;
  const store = createStore();
  const stateAtom = atom<MutationState<Data, Err>>(
    initialMutationState<Data, Err>(initialState),
  );
  const read = () => {
    return store.get(stateAtom);
  };
  const write = (next: MutationState<Data, Err>) => {
    store.set(stateAtom, next);
  };
  let requestId = 0;

  const mutateAsync = async (...args: MutationArgs<F>): Promise<Data> => {
    const currentId = ++requestId;
    write({ ...read(), error: undefined, isPending: true });
    try {
      const result = await callMutation(mutationFn, args);
      if (currentId === requestId) {
        write({ data: result, error: undefined, isPending: false });
      }
      return result;
    } catch (error) {
      if (currentId === requestId) {
        write({ ...read(), error: error as Err, isPending: false });
      }
      throw error;
    }
  };
  const mutate = (...args: MutationArgs<F>): void => {
    void mutateAsync(...args).catch(() => {
      return undefined;
    });
  };
  const reset = () => {
    requestId += 1;
    write(initialMutationState<Data, Err>(initialState));
  };
  return { store, stateAtom, mutate, mutateAsync, reset };
}

export function useMutationJotai<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  const [model] = useState(() => {
    return createJotaiMutation<F, Err>(props);
  });
  const state = useAtomValue(model.stateAtom, { store: model.store });
  return {
    ...state,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
