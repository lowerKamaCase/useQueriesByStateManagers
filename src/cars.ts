export type BodyType =
  | "SEDAN"
  | "SUV"
  | "HATCHBACK"
  | "COUPE"
  | "WAGON"
  | "PICKUP"
  | "VAN"
  | "CONVERTIBLE";

export type Car = {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  color: string;
  bodyType: BodyType;
  createdAt: string;
};

export type CreateCarInput = Omit<Car, "id" | "createdAt">;

export const BODY_TYPES: BodyType[] = [
  "SEDAN",
  "SUV",
  "HATCHBACK",
  "COUPE",
  "WAGON",
  "PICKUP",
  "VAN",
  "CONVERTIBLE",
];

export const PAGE_SIZE = 20;

export type CarSortField = "brand" | "year" | "price" | "mileage" | "createdAt";
export type SortOrder = "asc" | "desc";

export type CarsQueryParams = {
  page: number;
  search: string;
  sortBy: CarSortField;
  order: SortOrder;
};

export const DEFAULT_CARS_QUERY: CarsQueryParams = {
  page: 1,
  search: "",
  sortBy: "brand",
  order: "asc",
};

export type CarsPage = {
  items: Car[];
  page: number;
  pageSize: number;
  total: number;
  params: CarsQueryParams;
};

const catalog: [string, [string, BodyType][]][] = [
  [
    "Toyota",
    [
      ["Camry", "SEDAN"],
      ["Corolla", "SEDAN"],
      ["RAV4", "SUV"],
      ["Highlander", "SUV"],
      ["Prius", "HATCHBACK"],
    ],
  ],
  [
    "BMW",
    [
      ["320i", "SEDAN"],
      ["530i", "SEDAN"],
      ["X3", "SUV"],
      ["X5", "SUV"],
      ["M4", "COUPE"],
    ],
  ],
  [
    "Mercedes-Benz",
    [
      ["C 200", "SEDAN"],
      ["E 300", "SEDAN"],
      ["GLC", "SUV"],
      ["GLE", "SUV"],
      ["A 200", "HATCHBACK"],
    ],
  ],
  [
    "Audi",
    [
      ["A3", "SEDAN"],
      ["A4", "SEDAN"],
      ["A6", "SEDAN"],
      ["Q5", "SUV"],
      ["Q7", "SUV"],
    ],
  ],
  [
    "Volkswagen",
    [
      ["Polo", "SEDAN"],
      ["Passat", "SEDAN"],
      ["Tiguan", "SUV"],
      ["Touareg", "SUV"],
      ["Golf", "HATCHBACK"],
    ],
  ],
  [
    "Volvo",
    [
      ["S60", "SEDAN"],
      ["S90", "SEDAN"],
      ["XC40", "SUV"],
      ["XC60", "SUV"],
      ["V60", "WAGON"],
    ],
  ],
  [
    "Mazda",
    [
      ["Mazda3", "SEDAN"],
      ["Mazda6", "SEDAN"],
      ["CX-30", "SUV"],
      ["CX-5", "SUV"],
      ["MX-5", "CONVERTIBLE"],
    ],
  ],
  [
    "Honda",
    [
      ["Civic", "SEDAN"],
      ["Accord", "SEDAN"],
      ["CR-V", "SUV"],
      ["HR-V", "SUV"],
      ["Jazz", "HATCHBACK"],
    ],
  ],
  [
    "Hyundai",
    [
      ["Elantra", "SEDAN"],
      ["Sonata", "SEDAN"],
      ["Tucson", "SUV"],
      ["Santa Fe", "SUV"],
      ["i30", "HATCHBACK"],
    ],
  ],
  [
    "Kia",
    [
      ["K5", "SEDAN"],
      ["Cerato", "SEDAN"],
      ["Sportage", "SUV"],
      ["Sorento", "SUV"],
      ["Ceed", "HATCHBACK"],
    ],
  ],
  [
    "Ford",
    [
      ["Focus", "HATCHBACK"],
      ["Mondeo", "SEDAN"],
      ["Kuga", "SUV"],
      ["Explorer", "SUV"],
      ["Ranger", "PICKUP"],
    ],
  ],
  [
    "Nissan",
    [
      ["Almera", "SEDAN"],
      ["Teana", "SEDAN"],
      ["Qashqai", "SUV"],
      ["X-Trail", "SUV"],
      ["Leaf", "HATCHBACK"],
    ],
  ],
];

const colors = [
  "Белый",
  "Чёрный",
  "Серебристый",
  "Синий",
  "Красный",
  "Графитовый",
];

const initialCars: Car[] = catalog.flatMap(([brand, models], brandIndex) => {
  return models.map(([model, bodyType], modelIndex) => {
    const index = brandIndex * 5 + modelIndex;
    return {
      id: String(index + 1).padStart(3, "0"),
      brand,
      model,
      bodyType,
      year: 2016 + ((index * 7) % 10),
      price: 14_500 + ((index * 3_271) % 53_000),
      mileage: 5_000 + ((index * 7_913) % 142_000),
      color: colors[index % colors.length],
      createdAt: new Date(
        Date.UTC(2025, index % 12, 1 + (index % 27)),
      ).toISOString(),
    };
  });
});
const cars: Car[] = [...initialCars];
export const mockCars: readonly Car[] = cars;
let nextCarId = initialCars.length + 1;

export function resetMockCars(): void {
  cars.splice(0, cars.length, ...initialCars);
  nextCarId = initialCars.length + 1;
}

export function getNextCarsPage(lastPage: CarsPage): number | undefined {
  return lastPage.page * lastPage.pageSize < lastPage.total
    ? lastPage.page + 1
    : undefined;
}

export async function createCar(input: CreateCarInput): Promise<Car> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 350);
  });
  if (!input.brand.trim() || !input.model.trim()) {
    throw new Error("Укажите марку и модель");
  }
  const car: Car = {
    ...input,
    brand: input.brand.trim(),
    model: input.model.trim(),
    color: input.color.trim(),
    id: String(nextCarId++).padStart(3, "0"),
    createdAt: new Date().toISOString(),
  };
  cars.unshift(car);
  return { ...car };
}

export function fetchCarsPage(
  params: CarsQueryParams,
  signal: AbortSignal,
): Promise<CarsPage> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Запрос отменён", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Запрос отменён", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      const term = params.search.trim().toLocaleLowerCase("ru-RU");
      const filtered = cars.filter((car) => {
        return `${car.brand} ${car.model} ${car.color}`
          .toLocaleLowerCase("ru-RU")
          .includes(term);
      });
      filtered.sort((left, right) => {
        const leftValue = left[params.sortBy];
        const rightValue = right[params.sortBy];
        const comparison =
          typeof leftValue === "number" && typeof rightValue === "number"
            ? leftValue - rightValue
            : String(leftValue).localeCompare(String(rightValue), "ru-RU");
        return params.order === "asc" ? comparison : -comparison;
      });
      const start = (params.page - 1) * PAGE_SIZE;
      resolve({
        items: filtered.slice(start, start + PAGE_SIZE).map((car) => {
          return { ...car };
        }),
        page: params.page,
        pageSize: PAGE_SIZE,
        total: filtered.length,
        params: { ...params },
      });
    }, 450);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
