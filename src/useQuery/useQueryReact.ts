import { useCallback, useMemo, useRef, useState } from "react";
import {
  callQuery,
  type UseQueryProps,
  type UseQueryResult,
  type QueryFn,
  type RequestArgs,
  type ResponseDto,
} from "./core";

export function useQueryReact<F extends QueryFn, Err = Error>({
  queryFn,
  initialState,
}: UseQueryProps<F>): UseQueryResult<F, Err> {
  type Data = ResponseDto<F>;
  const [initialData] = useState<Data | undefined>(initialState);
  const [data, setData] = useState<Data | undefined>(initialData);
  const [error, setError] = useState<Err>();
  const [isLoading, setIsLoading] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const lastArgsRef = useRef<RequestArgs<F> | null>(null);

  const fetchData = useCallback(
    async (...args: RequestArgs<F>): Promise<Data | undefined> => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      const requestId = ++requestIdRef.current;
      lastArgsRef.current = args;
      setIsLoading(true);
      setError(undefined);

      const isCurrent = () => {
        return requestId === requestIdRef.current && !controller.signal.aborted;
      };
      try {
        const response = await callQuery(queryFn, args, controller);
        if (!isCurrent()) {
          return undefined;
        }
        setData(response);
        setError(undefined);
        return response;
      } catch (reason) {
        if (isCurrent()) {
          setError(reason as Err);
        }
        return undefined;
      } finally {
        if (isCurrent()) {
          setIsLoading(false);
          controllerRef.current = null;
        }
      }
    },
    [queryFn],
  );

  const resetStore = useCallback(() => {
    requestIdRef.current += 1;
    controllerRef.current?.abort();
    controllerRef.current = null;
    lastArgsRef.current = null;
    setData(initialData);
    setError(undefined);
    setIsLoading(false);
  }, [initialData]);

  const refetch = useCallback(() => {
    return lastArgsRef.current === null
      ? Promise.resolve(undefined)
      : fetchData(...lastArgsRef.current);
  }, [fetchData]);

  return useMemo(() => {
    return { data, error, isLoading, fetchData, resetStore, refetch };
  }, [data, error, isLoading, fetchData, resetStore, refetch]);
}
