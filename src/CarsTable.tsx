import type { Car, CarSortField, SortOrder } from "./cars";

const columns: { key: CarSortField | null; label: string }[] = [
  { key: "brand", label: "Brand" },
  { key: null, label: "Model" },
  { key: "year", label: "Year" },
  { key: "price", label: "Price" },
  { key: "mileage", label: "Mileage" },
  { key: null, label: "Color" },
  { key: null, label: "Body type" },
  { key: "createdAt", label: "Date added" },
];

const bodyTypeLabels: Record<Car["bodyType"], string> = {
  SEDAN: "Sedan",
  SUV: "SUV",
  HATCHBACK: "Hatchback",
  COUPE: "Coupe",
  WAGON: "Wagon",
  PICKUP: "Pickup",
  VAN: "Van",
  CONVERTIBLE: "Convertible",
};

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat("en-US");
const dateFormatter = new Intl.DateTimeFormat("en-US");

export function CarsTable({
  cars,
  isLoading,
  total,
  search,
  sortBy,
  order,
  onSearchChange,
  onSortChange,
}: {
  cars: readonly Car[];
  isLoading: boolean;
  total: number;
  search: string;
  sortBy: CarSortField;
  order: SortOrder;
  onSearchChange: (value: string) => void;
  onSortChange: (field: CarSortField) => void;
}) {
  return (
    <section className="table-section" aria-label="Cars table">
      <div className="table-toolbar">
        <div>
          <h2>Cars</h2>
          <p>
            Showing <strong>{cars.length}</strong> of {total}
          </p>
        </div>
        <label className="search-field" htmlFor="car-search">
          <span>Search the entire catalog</span>
          <input
            id="car-search"
            type="search"
            value={search}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="For example, Toyota"
          />
        </label>
      </div>
      <div className="table-wrap">
        <table className="cars-table">
          <thead>
            <tr>
              {columns.map((column) => {
                return (
                  <th
                    key={column.label}
                    scope="col"
                    aria-sort={
                      column.key === sortBy
                        ? order === "asc"
                          ? "ascending"
                          : "descending"
                        : undefined
                    }
                  >
                    {column.key ? (
                      <button
                        className="sort-button"
                        type="button"
                        onClick={() => {
                          onSortChange(column.key as CarSortField);
                        }}
                      >
                        {column.label}
                        {column.key === sortBy ? (
                          <span aria-hidden="true">
                            {order === "asc" ? " ↑" : " ↓"}
                          </span>
                        ) : null}
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {cars.map((car) => {
              return (
                <tr key={car.id}>
                  <td className="brand-cell">{car.brand}</td>
                  <td>{car.model}</td>
                  <td>{car.year}</td>
                  <td>{priceFormatter.format(car.price)}</td>
                  <td>{numberFormatter.format(car.mileage)} km</td>
                  <td>{car.color}</td>
                  <td>{bodyTypeLabels[car.bodyType]}</td>
                  <td>{dateFormatter.format(new Date(car.createdAt))}</td>
                </tr>
              );
            })}
            {cars.length === 0 && (
              <tr>
                <td className="empty-cell" colSpan={columns.length}>
                  {isLoading
                    ? "Loading cars…"
                    : search.trim()
                      ? "No cars match your search"
                      : "No cars yet"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
