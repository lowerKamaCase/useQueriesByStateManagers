// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { UseQueryProps, UseQueryResult } from "./core";
import {
  useQueryEffector,
  useQueryJotai,
  useQueryMobX,
  useQueryReact,
  useQueryReatom,
  useQueryRxJS,
  useQueryXState,
  useQueryZustand,
} from "./index";
import { createEffectorQuery } from "./useQueryEffector";

type TestQuery = (
  payload: number,
  controller: AbortController,
) => Promise<number>;
type TestHook = (props: UseQueryProps<TestQuery>) => UseQueryResult<TestQuery>;

const variants: [string, TestHook][] = [
  ["React", useQueryReact],
  ["Zustand", useQueryZustand],
  ["MobX", useQueryMobX],
  ["Jotai", useQueryJotai],
  ["RxJS", useQueryRxJS],
  ["Reatom", useQueryReatom],
  ["XState", useQueryXState],
];

afterEach(cleanup);

for (const [name, useStore] of variants) {
  describe(name, () => {
    it("restores initialState on reset", async () => {
      const queryFn: TestQuery = async (payload) => {
        return payload * 2;
      };
      const { result } = renderHook(() => {
        return useStore({ queryFn, initialState: 5 });
      });
      expect(result.current.data).toBe(5);
      await act(async () => {
        await result.current.fetchData(3);
      });
      expect(result.current.data).toBe(6);
      act(() => {
        result.current.resetStore();
      });
      expect(result.current).toMatchObject({
        data: 5,
        error: undefined,
        isLoading: false,
      });
    });

    it("isolates two mounted hook instances", async () => {
      const queryFn: TestQuery = async (payload) => {
        return payload;
      };
      const first = renderHook(() => {
        return useStore({ queryFn });
      });
      const second = renderHook(() => {
        return useStore({ queryFn });
      });

      await act(async () => {
        await first.result.current.fetchData(7);
      });
      expect(first.result.current.data).toBe(7);
      expect(second.result.current.data).toBeUndefined();
      first.unmount();
      second.unmount();
    });

    it("loads, refetches and resets data", async () => {
      const calls: number[] = [];
      const queryFn: TestQuery = async (payload) => {
        calls.push(payload);
        return payload * 2;
      };
      const { result } = renderHook(() => {
        return useStore({ queryFn });
      });

      expect(result.current).toMatchObject({
        data: undefined,
        error: undefined,
        isLoading: false,
      });
      await act(async () => {
        expect(await result.current.fetchData(3)).toBe(6);
      });
      expect(result.current).toMatchObject({ data: 6, isLoading: false });
      await act(async () => {
        expect(await result.current.refetch()).toBe(6);
      });
      expect(calls).toEqual([3, 3]);
      expect(result.current.data).toBe(6);
      act(() => {
        result.current.resetStore();
      });
      expect(result.current).toMatchObject({
        data: undefined,
        error: undefined,
        isLoading: false,
      });
      await act(async () => {
        expect(await result.current.refetch()).toBeUndefined();
      });
      expect(calls).toEqual([3, 3]);
    });

    it("keeps only the latest request and records an error", async () => {
      const pending = new Map<number, (value: number) => void>();
      const signals = new Map<number, AbortSignal>();
      const queryFn: TestQuery = (payload, controller) => {
        signals.set(payload, controller.signal);
        if (payload === 3) {
          return Promise.reject(new Error("failed"));
        }
        return new Promise<number>((resolve) => {
          return pending.set(payload, resolve);
        });
      };
      const { result } = renderHook(() => {
        return useStore({ queryFn });
      });
      let first!: Promise<number | undefined>;
      let second!: Promise<number | undefined>;
      act(() => {
        first = result.current.fetchData(1);
        second = result.current.fetchData(2);
      });
      expect(signals.get(1)?.aborted).toBe(true);
      expect(result.current.isLoading).toBe(true);
      await act(async () => {
        pending.get(2)!(20);
        expect(await second).toBe(20);
      });
      await act(async () => {
        pending.get(1)!(10);
        expect(await first).toBeUndefined();
      });
      expect(result.current.data).toBe(20);
      await act(async () => {
        expect(await result.current.fetchData(3)).toBeUndefined();
      });
      expect(result.current.data).toBe(20);
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.isLoading).toBe(false);

      let fourth!: Promise<number | undefined>;
      act(() => {
        fourth = result.current.fetchData(4);
      });
      act(() => {
        result.current.resetStore();
      });
      expect(signals.get(4)?.aborted).toBe(true);
      pending.get(4)!(40);
      await act(async () => {
        expect(await fourth).toBeUndefined();
      });
      expect(result.current.data).toBeUndefined();
    });
  });
}

it("supports a query function with no payload", async () => {
  const noPayloadHooks = [
    useQueryReact,
    useQueryZustand,
    useQueryMobX,
    useQueryJotai,
    useQueryRxJS,
    useQueryReatom,
    useQueryXState,
  ];
  for (const useStore of noPayloadHooks) {
    const { result, unmount } = renderHook(() => {
      return useStore({
        queryFn: async (controller: AbortController) => {
          return controller.signal.aborted ? "aborted" : "ready";
        },
      });
    });
    await act(async () => {
      expect(await result.current.fetchData()).toBe("ready");
    });
    expect(result.current.data).toBe("ready");
    unmount();
  }

  const effector = renderHook(() => {
    return useQueryEffector({
      queryFn: async (_controller: AbortController) => {
        return "ready";
      },
    });
  });
  act(() => {
    effector.result.current.fetchData();
  });
  await waitFor(() => {
    expect(effector.result.current.data).toBe("ready");
  });
});

it("Effector events fetch, refetch and reset the resource", async () => {
  const calls: number[] = [];
  const { result } = renderHook(() => {
    return useQueryEffector({
      queryFn: async (payload: number, _controller: AbortController) => {
        calls.push(payload);
        return payload * 2;
      },
    });
  });

  act(() => {
    result.current.fetchData(3);
  });
  expect(calls).toEqual([3]);
  await waitFor(() => {
    expect(result.current.data).toBe(6);
  });
  act(() => {
    result.current.refetch();
  });
  await waitFor(() => {
    expect(calls).toEqual([3, 3]);
  });
  act(() => {
    result.current.resetStore();
  });
  expect(result.current.data).toBeUndefined();
  expect(result.current.error).toBeUndefined();
});

it("Effector restores initialState on reset", async () => {
  const { result } = renderHook(() => {
    return useQueryEffector({
      queryFn: async (payload: number, _controller: AbortController) => {
        return payload * 2;
      },
      initialState: 5,
    });
  });
  expect(result.current.data).toBe(5);
  act(() => {
    result.current.fetchData(3);
  });
  await waitFor(() => {
    expect(result.current.data).toBe(6);
  });
  act(() => {
    result.current.resetStore();
  });
  expect(result.current.data).toBe(5);
});

it("Effector keeps loading, data and error tied to the latest request", async () => {
  const pending = new Map<
    number,
    { resolve: (value: number) => void; reject: (error: Error) => void }
  >();
  const model = createEffectorQuery<number, number>({
    queryFn: (payload: number, _controller: AbortController) => {
      return new Promise<number>((resolve, reject) => {
        pending.set(payload, { resolve, reject });
      });
    },
  });

  model.dataFetched(1);
  model.dataFetched(2);
  expect(model.$isLoading.getState()).toBe(true);
  pending.get(2)!.reject(new Error("latest"));
  await waitFor(() => {
    expect(model.$isLoading.getState()).toBe(false);
    expect(model.$error.getState()?.message).toBe("latest");
  });
  pending.get(1)!.resolve(10);
  await Promise.resolve();
  expect(model.$data.getState()).toBeNull();
  expect(model.$error.getState()?.message).toBe("latest");

  model.dataFetched(3);
  model.dataFetched(4);
  pending.get(4)!.resolve(40);
  await waitFor(() => {
    expect(model.$data.getState()).toBe(40);
    expect(model.$isLoading.getState()).toBe(false);
  });
  model.dataResetted();
  expect(model.$isLoading.getState()).toBe(false);
  pending.get(3)!.resolve(30);
  await Promise.resolve();
  expect(model.$data.getState()).toBeNull();

  model.dataFetched(5);
  expect(model.$isLoading.getState()).toBe(true);
  model.dataResetted();
  expect(model.$isLoading.getState()).toBe(false);
  pending.get(5)!.resolve(50);
  await Promise.resolve();
  expect(model.$data.getState()).toBeNull();
});
