import { observable, reaction, runInAction } from "mobx";
import { useCallback, useState, useSyncExternalStore } from "react";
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

function createMobXMutation<F extends MutationFn, Err>({
  mutationFn,
  initialState,
}: MutationProps<F>) {
  type Data = MutationData<F>;
  const box = observable.box<MutationState<Data, Err>>(
    initialMutationState<Data, Err>(initialState),
    { deep: false },
  );
  const read = () => {
    return box.get();
  };
  const write = (next: MutationState<Data, Err>) => {
    runInAction(() => {
      box.set(next);
    });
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
  return { box, mutate, mutateAsync, reset };
}

export function useMutationMobX<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  const [model] = useState(() => {
    return createMobXMutation<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      return reaction(() => {
        return model.box.get();
      }, notify);
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.box.get();
  }, [model]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return {
    ...state,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
