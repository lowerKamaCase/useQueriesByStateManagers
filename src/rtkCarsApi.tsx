import {
  ApiProvider,
  createApi,
  fakeBaseQuery,
} from "@reduxjs/toolkit/query/react";
import { useState, type ReactNode } from "react";
import { CarFormModal, type CreateModalProps } from "./CarFormModal";
import {
  createCar,
  DEFAULT_CARS_QUERY,
  fetchCarsPage,
  getNextCarsPage,
  type Car,
  type CarsPage,
  type CarsQueryParams,
  type CreateCarInput,
} from "./cars";
import { toQueryError } from "./queryError";

const rtkCarsApi = createApi({
  reducerPath: "rtkCarsApi",
  baseQuery: fakeBaseQuery<{ message: string }>(),
  tagTypes: ["Cars"],
  endpoints: (build) => {
    return {
      getCars: build.query<CarsPage, CarsQueryParams>({
        async queryFn(params, { signal }) {
          try {
            return { data: await fetchCarsPage(params, signal) };
          } catch (error) {
            return { error: { message: toQueryError(error).message } };
          }
        },
        providesTags: ["Cars"],
      }),
    };
  },
});

function injectCarModalEndpoints() {
  return rtkCarsApi.injectEndpoints({
    endpoints: (build) => {
      return {
        getCarTemplates: build.infiniteQuery<CarsPage, void, number>({
          infiniteQueryOptions: {
            initialPageParam: 1,
            getNextPageParam: getNextCarsPage,
          },
          async queryFn({ pageParam }, { signal }) {
            try {
              return {
                data: await fetchCarsPage(
                  { ...DEFAULT_CARS_QUERY, page: pageParam },
                  signal,
                ),
              };
            } catch (error) {
              return { error: { message: toQueryError(error).message } };
            }
          },
          providesTags: ["Cars"],
        }),
        createCar: build.mutation<Car, CreateCarInput>({
          async queryFn(input) {
            try {
              return { data: await createCar(input) };
            } catch (error) {
              return { error: { message: toQueryError(error).message } };
            }
          },
          invalidatesTags: ["Cars"],
        }),
      };
    },
  });
}

type CarModalApi = ReturnType<typeof injectCarModalEndpoints>;
// RTK Query keeps injected endpoints after the modal unmounts.
// Reuse the injected API to avoid a duplicate-endpoint warning on reopen.
let carModalApi: CarModalApi | undefined;

// oxlint-disable-next-line react/only-export-components -- The hook and components share one private API definition.
export const { useGetCarsQuery } = rtkCarsApi;

export function RTKCarsProvider({ children }: { children: ReactNode }) {
  return <ApiProvider api={rtkCarsApi}>{children}</ApiProvider>;
}

export function RTKQueryCreateModal(props: CreateModalProps) {
  const [modalApi] = useState(() => {
    carModalApi ??= injectCarModalEndpoints();
    return carModalApi;
  });
  const templates = modalApi.useGetCarTemplatesInfiniteQuery(undefined);
  const [create, mutation] = modalApi.useCreateCarMutation();
  return (
    <CarFormModal
      {...props}
      templates={{
        data: templates.data,
        error: templates.error ? toQueryError(templates.error) : undefined,
        isLoading: templates.isLoading,
        isFetchingNextPage: templates.isFetchingNextPage,
        hasNextPage: templates.hasNextPage,
        fetchNextPage: templates.fetchNextPage,
      }}
      mutation={{
        mutateAsync: async (input) => {
          try {
            return await create(input).unwrap();
          } catch (error) {
            throw toQueryError(error);
          }
        },
        isPending: mutation.isLoading,
        error: mutation.error ? toQueryError(mutation.error) : undefined,
      }}
    />
  );
}
