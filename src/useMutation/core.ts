export type MutationFn =
  ((variables: never) => Promise<unknown>) | (() => Promise<unknown>);

export type MutationArgs<F extends MutationFn> =
  Parameters<F> extends [] ? [] : [variables: Parameters<F>[0]];

export type MutationData<F extends MutationFn> = Awaited<ReturnType<F>>;

export type MutationProps<F extends MutationFn> = {
  mutationFn: F;
  initialState?: MutationData<F>;
};

export type MutationState<Data, Err> = {
  data: Data | undefined;
  error: Err | undefined;
  isPending: boolean;
};

export type MutationResult<F extends MutationFn, Err = Error> = MutationState<
  MutationData<F>,
  Err
> & {
  mutate: (...args: MutationArgs<F>) => void;
  mutateAsync: (...args: MutationArgs<F>) => Promise<MutationData<F>>;
  reset: () => void;
};

export function initialMutationState<Data, Err>(
  initialState?: Data,
): MutationState<Data, Err> {
  return { data: initialState, error: undefined, isPending: false };
}

export function callMutation<F extends MutationFn>(
  mutationFn: F,
  args: MutationArgs<F>,
): Promise<MutationData<F>> {
  if (args.length === 0) {
    return (mutationFn as () => Promise<MutationData<F>>)();
  }
  return (
    mutationFn as (variables: Parameters<F>[0]) => Promise<MutationData<F>>
  )(args[0] as Parameters<F>[0]);
}
