import { useState } from "react";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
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

function createZustandMutation<F extends MutationFn, Err>({
  mutationFn,
  initialState,
}: MutationProps<F>) {
  type Data = MutationData<F>;
  const store = createStore<MutationState<Data, Err>>(() => {
    return initialMutationState<Data, Err>(initialState);
  });
  const read = () => {
    return store.getState();
  };
  const write = (next: MutationState<Data, Err>) => {
    store.setState(next, true);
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
  return { store, mutate, mutateAsync, reset };
}

export function useMutationZustand<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  const [model] = useState(() => {
    return createZustandMutation<F, Err>(props);
  });
  const state = useStore(model.store);
  return {
    ...state,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
