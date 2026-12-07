import { useCallback, useState, useSyncExternalStore } from "react";
import { BehaviorSubject } from "rxjs";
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

function createRxJSMutation<F extends MutationFn, Err>({
  mutationFn,
  initialState,
}: MutationProps<F>) {
  type Data = MutationData<F>;
  const subject = new BehaviorSubject<MutationState<Data, Err>>(
    initialMutationState<Data, Err>(initialState),
  );
  const read = () => {
    return subject.getValue();
  };
  const write = (next: MutationState<Data, Err>) => {
    subject.next(next);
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
  return { subject, mutate, mutateAsync, reset };
}

export function useMutationRxJS<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  const [model] = useState(() => {
    return createRxJSMutation<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      const subscription = model.subject.subscribe(notify);
      return () => {
        subscription.unsubscribe();
      };
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.subject.getValue();
  }, [model]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  return {
    ...state,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
