// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { MutationProps, MutationResult } from "./core";
import {
  useMutationEffector,
  useMutationJotai,
  useMutationMobX,
  useMutationReact,
  useMutationReatom,
  useMutationRxJS,
  useMutationXState,
  useMutationZustand,
} from "./index";

type TestMutation = (value: number) => Promise<number>;
type TestHook = (
  props: MutationProps<TestMutation>,
) => MutationResult<TestMutation>;

const variants: [string, TestHook][] = [
  ["React", useMutationReact],
  ["Zustand", useMutationZustand],
  ["Effector", useMutationEffector],
  ["MobX", useMutationMobX],
  ["Jotai", useMutationJotai],
  ["RxJS", useMutationRxJS],
  ["Reatom", useMutationReatom],
  ["XState", useMutationXState],
];

afterEach(cleanup);

for (const [name, useMutation] of variants) {
  describe(name, () => {
    it("runs a mutation, records errors and resets", async () => {
      const mutationFn: TestMutation = async (value) => {
        if (value < 0) {
          throw new Error("failed");
        }
        return value * 2;
      };
      const { result } = renderHook(() => {
        return useMutation({ mutationFn, initialState: 5 });
      });
      expect(result.current.data).toBe(5);

      await act(async () => {
        expect(await result.current.mutateAsync(3)).toBe(6);
      });
      expect(result.current).toMatchObject({
        data: 6,
        error: undefined,
        isPending: false,
      });

      await act(async () => {
        await expect(result.current.mutateAsync(-1)).rejects.toThrow("failed");
      });
      expect(result.current.data).toBe(6);
      expect(result.current.error).toBeInstanceOf(Error);

      act(() => {
        result.current.reset();
        result.current.mutate(4);
      });
      await waitFor(() => {
        expect(result.current.data).toBe(8);
      });
      expect(result.current.error).toBeUndefined();
    });

    it("keeps the latest mutation result and ignores completion after reset", async () => {
      const pending = new Map<number, (value: number) => void>();
      const mutationFn: TestMutation = (value) => {
        return new Promise<number>((resolve) => {
          pending.set(value, resolve);
        });
      };
      const { result } = renderHook(() => {
        return useMutation({ mutationFn, initialState: 0 });
      });

      let first!: Promise<number>;
      let second!: Promise<number>;
      act(() => {
        first = result.current.mutateAsync(1);
        second = result.current.mutateAsync(2);
      });
      await act(async () => {
        pending.get(2)!(20);
        expect(await second).toBe(20);
      });
      await act(async () => {
        pending.get(1)!(10);
        expect(await first).toBe(10);
      });
      expect(result.current.data).toBe(20);
      expect(result.current.isPending).toBe(false);

      let resetRequest!: Promise<number>;
      act(() => {
        resetRequest = result.current.mutateAsync(3);
        result.current.reset();
      });
      await act(async () => {
        pending.get(3)!(30);
        expect(await resetRequest).toBe(30);
      });
      expect(result.current.data).toBe(0);
      expect(result.current.isPending).toBe(false);
    });
  });
}
