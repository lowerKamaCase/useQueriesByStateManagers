import type { Car, CarSortField, SortOrder } from "./cars";

const columns: { key: CarSortField | null; label: string }[] = [
  { key: "brand", label: "Марка" },
  { key: null, label: "Модель" },
  { key: "year", label: "Год" },
  { key: "price", label: "Цена" },
  { key: "mileage", label: "Пробег" },
  { key: null, label: "Цвет" },
  { key: null, label: "Кузов" },
  { key: "createdAt", label: "Добавлен" },
];

const bodyTypeLabels: Record<Car["bodyType"], string> = {
  SEDAN: "Седан",
  SUV: "Кроссовер",
  HATCHBACK: "Хэтчбек",
  COUPE: "Купе",
  WAGON: "Универсал",
  PICKUP: "Пикап",
  VAN: "Минивэн",
  CONVERTIBLE: "Кабриолет",
};

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat("ru-RU");
const dateFormatter = new Intl.DateTimeFormat("ru-RU");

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
    <section className="table-section" aria-label="Таблица автомобилей">
      <div className="table-toolbar">
        <div>
          <h2>Автомобили</h2>
          <p>
            На странице <strong>{cars.length}</strong> из {total}
          </p>
        </div>
        <label className="search-field" htmlFor="car-search">
          <span>Поиск по всему каталогу</span>
          <input
            id="car-search"
            type="search"
            value={search}
            onChange={(event) => {
              onSearchChange(event.target.value);
            }}
            placeholder="Например, Toyota"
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
                  <td>{numberFormatter.format(car.mileage)} км</td>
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
                    ? "Загружаем автомобили…"
                    : search.trim()
                      ? "По вашему запросу ничего не найдено"
                      : "Данных пока нет"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
