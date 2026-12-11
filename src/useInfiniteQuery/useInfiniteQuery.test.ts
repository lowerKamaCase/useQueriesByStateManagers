// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { InfiniteQueryProps, InfiniteQueryResult } from "./core";
import {
  useInfiniteQueryEffector,
  useInfiniteQueryJotai,
  useInfiniteQueryMobX,
  useInfiniteQueryReact,
  useInfiniteQueryReatom,
  useInfiniteQueryRxJS,
  useInfiniteQueryXState,
  useInfiniteQueryZustand,
} from "./index";

type Page = { items: number[]; next: number | null };
type TestHook = (
  props: InfiniteQueryProps<number, Page>,
) => InfiniteQueryResult<Page, number>;

const variants: [string, TestHook][] = [
  ["React", useInfiniteQueryReact],
  ["Zustand", useInfiniteQueryZustand],
  ["Effector", useInfiniteQueryEffector],
  ["MobX", useInfiniteQueryMobX],
  ["Jotai", useInfiniteQueryJotai],
  ["RxJS", useInfiniteQueryRxJS],
  ["Reatom", useInfiniteQueryReatom],
  ["XState", useInfiniteQueryXState],
];

afterEach(cleanup);

for (const [name, useInfiniteQuery] of variants) {
  describe(name, () => {
    it("keeps loaded pages when the next page fails", async () => {
      const calls: number[] = [];
      const firstPage: Page = { items: [1], next: 2 };
      const { result } = renderHook(() => {
        return useInfiniteQuery({
          queryFn: async (pageParam: number) => {
            calls.push(pageParam);
            throw new Error("failed");
          },
          initialPageParam: 1,
          initialState: { pages: [firstPage], pageParams: [1] },
          getNextPageParam: (lastPage) => {
            return lastPage.next;
          },
        });
      });
      expect(result.current.data?.pageParams).toEqual([1]);
      expect(calls).toEqual([]);

      await act(async () => {
        expect(await result.current.fetchNextPage()).toBeUndefined();
      });
      expect(calls).toEqual([2]);
      expect(result.current.data?.pages).toEqual([firstPage]);
      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.isFetchingNextPage).toBe(false);
      act(() => {
        result.current.reset();
      });
      expect(result.current.error).toBeUndefined();
      expect(result.current.data?.pageParams).toEqual([1]);
    });

    it("loads pages until there is no next page, then refetches", async () => {
      const calls: number[] = [];
      const queryFn = async (pageParam: number) => {
        calls.push(pageParam);
        return {
          items: [pageParam],
          next: pageParam < 3 ? pageParam + 1 : null,
        };
      };
      const { result } = renderHook(() => {
        return useInfiniteQuery({
          queryFn,
          initialPageParam: 1,
          getNextPageParam: (lastPage) => {
            return lastPage.next;
          },
        });
      });
      await waitFor(() => {
        expect(result.current.data?.pages).toHaveLength(1);
      });
      expect(result.current.data?.pageParams).toEqual([1]);

      await act(async () => {
        await result.current.fetchNextPage();
      });
      expect(result.current.data?.pageParams).toEqual([1, 2]);
      await act(async () => {
        await result.current.fetchNextPage();
      });
      expect(result.current.data?.pageParams).toEqual([1, 2, 3]);
      expect(result.current.hasNextPage).toBe(false);
      await act(async () => {
        expect(await result.current.fetchNextPage()).toBeUndefined();
      });
      expect(calls).toEqual([1, 2, 3]);

      await act(async () => {
        await result.current.refetch();
      });
      expect(result.current.data?.pageParams).toEqual([1]);
      act(() => {
        result.current.reset();
      });
      expect(result.current.data).toBeUndefined();
      expect(result.current.hasNextPage).toBe(true);
    });

    it("ignores a canceled page even when queryFn ignores abort", async () => {
      const firstPage: Page = { items: [1], next: 2 };
      const pending: {
        pageParam: number;
        controller: AbortController;
        resolve: (page: Page) => void;
      }[] = [];
      const { result } = renderHook(() => {
        return useInfiniteQuery({
          queryFn: (pageParam: number, controller: AbortController) => {
            return new Promise<Page>((resolve) => {
              pending.push({ pageParam, controller, resolve });
            });
          },
          initialPageParam: 1,
          initialState: { pages: [firstPage], pageParams: [1] },
          getNextPageParam: (lastPage) => {
            return lastPage.next;
          },
        });
      });

      let oldRequest!: Promise<Page | undefined>;
      let currentRequest!: Promise<Page | undefined>;
      act(() => {
        oldRequest = result.current.fetchNextPage();
        currentRequest = result.current.refetch();
      });
      expect(pending.map(({ pageParam }) => {
        return pageParam;
      })).toEqual([2, 1]);
      expect(pending[0].controller.signal.aborted).toBe(true);
      await act(async () => {
        pending[0].resolve({ items: [2], next: null });
        expect(await oldRequest).toBeUndefined();
      });
      expect(result.current.data).toBeUndefined();
      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        pending[1].resolve(firstPage);
        expect(await currentRequest).toEqual(firstPage);
      });
      expect(result.current.data?.pageParams).toEqual([1]);
      expect(result.current.isLoading).toBe(false);

      let resetRequest!: Promise<Page | undefined>;
      act(() => {
        resetRequest = result.current.fetchNextPage();
        result.current.reset();
      });
      expect(pending[2].controller.signal.aborted).toBe(true);
      await act(async () => {
        pending[2].resolve({ items: [2], next: null });
        expect(await resetRequest).toBeUndefined();
      });
      expect(result.current.data?.pages).toEqual([firstPage]);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.isFetchingNextPage).toBe(false);
    });
  });
}
