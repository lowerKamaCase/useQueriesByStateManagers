import { createDomain, type Store } from "effector";
import { useUnit } from "effector-react";
import { useState } from "react";
import {
  callMutation,
  type MutationArgs,
  type MutationData,
  type MutationFn,
  type MutationProps,
  type MutationResult,
} from "./core";

export function createEffectorMutation<
  F extends MutationFn,
  Err extends Error = Error,
>({ mutationFn, initialState }: MutationProps<F>) {
  type Data = MutationData<F>;
  const domain = createDomain();
  const started = domain.createEvent();
  const succeeded = domain.createEvent<Data>();
  const failed = domain.createEvent<Err>();
  const resetted = domain.createEvent();
  const mutateFx = domain.createEffect<MutationArgs<F>, Data, Err>((args) => {
    return callMutation(mutationFn, args);
  });
  const $data = domain
    .createStore<{ value: Data | undefined }>({ value: initialState })
    .on(succeeded, (_, value) => {
      return { value };
    })
    .reset(resetted);
  const $error = domain
    .createStore<Err | null>(null)
    .on(failed, (_, error) => {
      return error;
    })
    .reset([started, succeeded, resetted]);
  const $isPending: Store<boolean> = domain
    .createStore(false)
    .on(started, () => {
      return true;
    })
    .reset([succeeded, failed, resetted]);
  let requestId = 0;

  const mutateAsync = async (...args: MutationArgs<F>): Promise<Data> => {
    const currentId = ++requestId;
    started();
    try {
      const result = await mutateFx(args);
      if (currentId === requestId) {
        succeeded(result);
      }
      return result;
    } catch (error) {
      if (currentId === requestId) {
        failed(error as Err);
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
    resetted();
  };
  return { $data, $error, $isPending, mutate, mutateAsync, reset };
}

export function useMutationEffector<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  type ErrorType = Err extends Error ? Err : Error;
  const [model] = useState(() => {
    return createEffectorMutation<F, ErrorType>(props);
  });
  const [data, error, isPending] = useUnit([
    model.$data,
    model.$error,
    model.$isPending,
  ]);
  return {
    data: data.value,
    error: (error ?? undefined) as Err | undefined,
    isPending,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
