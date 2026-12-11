import { useEffect } from "react";
import {
  createCar,
  DEFAULT_CARS_QUERY,
  fetchCarsPage,
  getNextCarsPage,
  type CarsQueryParams,
} from "../cars";

export const templateProps = {
  queryFn: (pageParam: number, controller: AbortController) => {
    return fetchCarsPage(
      { ...DEFAULT_CARS_QUERY, page: pageParam },
      controller.signal,
    );
  },
  initialPageParam: 1,
  getNextPageParam: getNextCarsPage,
};

export const mutationProps = { mutationFn: createCar };

export const loadCars = (params: CarsQueryParams, controller: AbortController) => {
  return fetchCarsPage(params, controller.signal);
};

export type TabProps = {
  params: CarsQueryParams;
  onParamsChange: (params: CarsQueryParams) => void;
};

export function usePageFetch(
  fetchData: (params: CarsQueryParams) => unknown,
  params: CarsQueryParams,
) {
  useEffect(() => {
    void fetchData(params);
  }, [fetchData, params]);
}
