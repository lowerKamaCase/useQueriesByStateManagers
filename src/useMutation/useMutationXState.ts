import { useCallback, useState, useSyncExternalStore } from "react";
import { assign, createActor, createMachine } from "xstate";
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

function createXStateMutation<F extends MutationFn, Err>({
  mutationFn,
  initialState,
}: MutationProps<F>) {
  type Data = MutationData<F>;
  const machine = createMachine({
    types: {} as {
      context: MutationState<Data, Err>;
      events: { type: "SET"; next: MutationState<Data, Err> };
    },
    context: initialMutationState<Data, Err>(initialState),
    initial: "idle",
    states: { idle: {}, pending: {} },
    on: {
      SET: [
        {
          guard: ({ event }) => {
            return event.next.isPending;
          },
          target: ".pending",
          actions: assign(({ event }) => {
            return event.next;
          }),
        },
        {
          target: ".idle",
          actions: assign(({ event }) => {
            return event.next;
          }),
        },
      ],
    },
  });
  const actor = createActor(machine).start();
  const read = () => {
    return actor.getSnapshot().context;
  };
  const write = (next: MutationState<Data, Err>) => {
    actor.send({ type: "SET", next });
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
  return { actor, mutate, mutateAsync, reset };
}

export function useMutationXState<F extends MutationFn, Err = Error>(
  props: MutationProps<F>,
): MutationResult<F, Err> {
  const [model] = useState(() => {
    return createXStateMutation<F, Err>(props);
  });
  const subscribe = useCallback(
    (notify: () => void) => {
      const subscription = model.actor.subscribe(notify);
      return () => {
        subscription.unsubscribe();
      };
    },
    [model],
  );
  const getSnapshot = useCallback(() => {
    return model.actor.getSnapshot();
  }, [model]);
  const state = useSyncExternalStore(subscribe, getSnapshot).context;
  return {
    ...state,
    mutate: model.mutate,
    mutateAsync: model.mutateAsync,
    reset: model.reset,
  };
}
