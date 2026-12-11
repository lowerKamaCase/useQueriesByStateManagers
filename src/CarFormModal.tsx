import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type UIEvent,
} from "react";
import {
  BODY_TYPES,
  type BodyType,
  type Car,
  type CarsPage,
  type CreateCarInput,
} from "./cars";

type FormValues = Omit<CreateCarInput, "bodyType"> & {
  bodyType: BodyType | "";
};

const bodyTypeLabels: Record<BodyType, string> = {
  SEDAN: "Sedan",
  SUV: "SUV",
  HATCHBACK: "Hatchback",
  COUPE: "Coupe",
  WAGON: "Wagon",
  PICKUP: "Pickup",
  VAN: "Van",
  CONVERTIBLE: "Convertible",
};

const emptyValues: FormValues = {
  brand: "",
  model: "",
  year: new Date().getFullYear(),
  price: 0,
  mileage: 0,
  color: "",
  bodyType: "",
};

export type CarTemplatesContract = {
  data: { pages: CarsPage[] } | undefined;
  error: Error | null | undefined;
  isLoading: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => unknown;
};

export type CreateCarContract = {
  mutateAsync: (input: CreateCarInput) => Promise<Car>;
  isPending: boolean;
  error: Error | null | undefined;
};

export type CreateModalProps = {
  onClose: () => void;
  onCreated: (car: Car) => void;
};

export function CarFormModal({
  templates,
  mutation,
  onClose,
  onCreated,
}: CreateModalProps & {
  templates: CarTemplatesContract;
  mutation: CreateCarContract;
}) {
  const uid = useId();
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [selectedId, setSelectedId] = useState<string>();
  const [selectorOpen, setSelectorOpen] = useState(false);
  const selectorRef = useRef<HTMLDivElement>(null);
  const [formError, setFormError] = useState<string>();
  const options =
    templates.data?.pages.flatMap((page) => {
      return page.items;
    }) ?? [];
  const selectedCar = options.find((car) => {
    return car.id === selectedId;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!selectorOpen) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!selectorRef.current?.contains(event.target as Node)) {
        setSelectorOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [selectorOpen]);

  const setField = <K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) => {
    setValues((current) => {
      return { ...current, [key]: value };
    });
  };

  const selectCar = (car: Car) => {
    const { brand, model, year, price, mileage, color, bodyType } = car;
    setSelectedId(car.id);
    setValues({ brand, model, year, price, mileage, color, bodyType });
    setSelectorOpen(false);
    setFormError(undefined);
  };

  const handleOptionsScroll = (event: UIEvent<HTMLDivElement>) => {
    const list = event.currentTarget;
    const reachedLast =
      list.scrollTop + list.clientHeight >= list.scrollHeight - 24;
    if (reachedLast && templates.hasNextPage && !templates.isFetchingNextPage) {
      void templates.fetchNextPage();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const maxYear = new Date().getFullYear() + 1;
    if (!values.brand.trim() || !values.model.trim() || !values.color.trim()) {
      setFormError("Enter a brand, model, and color");
      return;
    }
    if (
      !Number.isInteger(values.year) ||
      values.year < 1900 ||
      values.year > maxYear ||
      !Number.isFinite(values.price) ||
      values.price < 0 ||
      !Number.isInteger(values.mileage) ||
      values.mileage < 0 ||
      !values.bodyType
    ) {
      setFormError("Check the year, price, mileage, and body type");
      return;
    }
    setFormError(undefined);
    try {
      const car = await mutation.mutateAsync({
        ...values,
        bodyType: values.bodyType,
      });
      onCreated(car);
    } catch (reason) {
      setFormError(
        reason instanceof Error
          ? reason.message
          : "Could not create the car",
      );
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !mutation.isPending) {
          onClose();
        }
      }}
    >
      <div
        className="car-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
      >
        <div className="modal-heading">
          <div>
            <span className="panel-eyebrow">New entry</span>
            <h2 id={`${uid}-title`}>Create car</h2>
            <p>
              Choose an existing car as a template or fill out the fields
              manually.
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <div className="template-field" ref={selectorRef}>
            <label id={`${uid}-template-label`}>Car template</label>
            <button
              type="button"
              className="template-trigger"
              aria-labelledby={`${uid}-template-label`}
              aria-expanded={selectorOpen}
              aria-controls={`${uid}-options`}
              onClick={() => {
                setSelectorOpen((current) => {
                  return !current;
                });
              }}
            >
              {selectedCar
                ? `${selectedCar.brand} ${selectedCar.model} · ${selectedCar.year}`
                : "Choose from catalog"}
              <span aria-hidden="true">⌄</span>
            </button>
            {selectorOpen && (
              <div
                id={`${uid}-options`}
                className="template-options"
                role="listbox"
                aria-labelledby={`${uid}-template-label`}
                onScroll={handleOptionsScroll}
              >
                {options.map((car) => {
                  return (
                    <button
                      key={car.id}
                      type="button"
                      role="option"
                      aria-selected={selectedId === car.id}
                      onClick={() => {
                        selectCar(car);
                      }}
                    >
                      <strong>
                        {car.brand} {car.model}
                      </strong>
                      <span>
                        {car.year} · {bodyTypeLabels[car.bodyType]}
                      </span>
                    </button>
                  );
                })}
                {(templates.isLoading || templates.isFetchingNextPage) && (
                  <p className="template-message">Loading cars…</p>
                )}
                {templates.error && (
                  <p className="template-message error">
                    {templates.error.message}
                  </p>
                )}
                {!templates.hasNextPage && options.length > 0 && (
                  <p className="template-message">All cars loaded</p>
                )}
              </div>
            )}
          </div>

          <div className="form-grid">
            <label>
              Brand *
              <input
                value={values.brand}
                maxLength={50}
                onChange={(event) => {
                  setField("brand", event.target.value);
                }}
              />
            </label>
            <label>
              Model *
              <input
                value={values.model}
                maxLength={50}
                onChange={(event) => {
                  setField("model", event.target.value);
                }}
              />
            </label>
            <label>
              Year *
              <input
                type="number"
                min={1900}
                max={new Date().getFullYear() + 1}
                value={values.year}
                onChange={(event) => {
                  setField("year", Number(event.target.value));
                }}
              />
            </label>
            <label>
              Price, $ *
              <input
                type="number"
                min={0}
                value={values.price}
                onChange={(event) => {
                  setField("price", Number(event.target.value));
                }}
              />
            </label>
            <label>
              Mileage, km *
              <input
                type="number"
                min={0}
                value={values.mileage}
                onChange={(event) => {
                  setField("mileage", Number(event.target.value));
                }}
              />
            </label>
            <label>
              Color *
              <input
                value={values.color}
                maxLength={30}
                onChange={(event) => {
                  setField("color", event.target.value);
                }}
              />
            </label>
            <label className="wide-field">
              Body type *
              <select
                value={values.bodyType}
                onChange={(event) => {
                  setField("bodyType", event.target.value as BodyType | "");
                }}
              >
                <option value="">Choose a body type</option>
                {BODY_TYPES.map((bodyType) => {
                  return (
                    <option key={bodyType} value={bodyType}>
                      {bodyTypeLabels[bodyType]}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
          {(formError || mutation.error) && (
            <p className="form-error" role="alert">
              {formError ?? mutation.error?.message}
            </p>
          )}
          <div className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="create-button"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? "Saving…" : "Create car"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
