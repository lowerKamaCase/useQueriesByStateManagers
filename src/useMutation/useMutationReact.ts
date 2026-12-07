import { useCallback, useMemo, useRef, useState } from "react";
import {
  callMutation,
  type MutationArgs,
  type MutationData,
  type MutationFn,
  type MutationProps,
  type MutationResult,
} from "./core";

export function useMutationReact<F extends MutationFn, Err = Error>({
  mutationFn,
  initialState,
}: MutationProps<F>): MutationResult<F, Err> {
  type Data = MutationData<F>;
  const [initialData] = useState<Data | undefined>(initialState);
  const [data, setData] = useState<Data | undefined>(initialData);
  const [error, setError] = useState<Err>();
  const [isPending, setIsPending] = useState(false);
  const requestIdRef = useRef(0);

  const mutateAsync = useCallback(
    async (...args: MutationArgs<F>): Promise<Data> => {
      const requestId = ++requestIdRef.current;
      setError(undefined);
      setIsPending(true);
      try {
        const result = await callMutation(mutationFn, args);
        if (requestId === requestIdRef.current) {
          setData(result);
          setError(undefined);
          setIsPending(false);
        }
        return result;
      } catch (reason) {
        if (requestId === requestIdRef.current) {
          setError(reason as Err);
          setIsPending(false);
        }
        throw reason;
      }
    },
    [mutationFn],
  );

  const mutate = useCallback(
    (...args: MutationArgs<F>) => {
      void mutateAsync(...args).catch(() => {
        return undefined;
      });
    },
    [mutateAsync],
  );

  const reset = useCallback(() => {
    requestIdRef.current += 1;
    setData(initialData);
    setError(undefined);
    setIsPending(false);
  }, [initialData]);

  return useMemo(() => {
    return { data, error, isPending, mutate, mutateAsync, reset };
  }, [data, error, isPending, mutate, mutateAsync, reset]);
}
