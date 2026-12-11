import { useState, type ComponentType } from "react";
import { CarsTable } from "../CarsTable";
import type { CreateModalProps } from "../CarFormModal";
import { mockCars, PAGE_SIZE, type CarsPage, type CarsQueryParams } from "../cars";

type CarsQuery = {
  data: CarsPage | undefined;
  error: Error | null | undefined;
  isLoading: boolean;
};

export function QueryPanel({
  name,
  description,
  query,
  onRefresh,
  CreateModal,
  onCreated,
  params,
  onParamsChange,
}: {
  name: string;
  description: string;
  query: CarsQuery;
  onRefresh: () => void;
  CreateModal: ComponentType<CreateModalProps>;
  onCreated?: () => void;
  params: CarsQueryParams;
  onParamsChange: (params: CarsQueryParams) => void;
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const pageData =
    query.data?.params.page === params.page &&
    query.data.params.search === params.search &&
    query.data.params.sortBy === params.sortBy &&
    query.data.params.order === params.order
      ? query.data
      : undefined;
  const cars = pageData?.items ?? [];
  const total = pageData?.total ?? mockCars.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const status = query.isLoading
    ? "Loading"
    : query.error
      ? "Error"
      : pageData
        ? "Ready"
        : "Waiting";

  return (
    <>
      <div className="panel-heading">
        <div>
          <div className="panel-eyebrow">Active data source</div>
          <h2>{name}</h2>
          <p>{description}</p>
        </div>
        <div className="panel-actions">
          <span
            className={`status-badge ${query.isLoading ? "loading" : query.error ? "error" : pageData ? "ready" : "idle"}`}
            role="status"
          >
            <span className="status-dot" />
            {status}
          </span>
          <button
            className="create-button"
            type="button"
            onClick={() => {
              setCreateOpen(true);
            }}
          >
            + Create car
          </button>
          <button
            className="refresh-button"
            type="button"
            onClick={onRefresh}
            disabled={query.isLoading}
          >
            Refresh data
          </button>
        </div>
      </div>
      {query.error && (
        <div className="error-banner" role="alert">
          Could not load cars: {query.error.message}
        </div>
      )}
      <CarsTable
        cars={cars}
        isLoading={query.isLoading}
        total={total}
        search={params.search}
        sortBy={params.sortBy}
        order={params.order}
        onSearchChange={(search) => {
          onParamsChange({ ...params, search, page: 1 });
        }}
        onSortChange={(sortBy) => {
          onParamsChange({
            ...params,
            sortBy,
            order:
              sortBy === params.sortBy && params.order === "asc"
                ? "desc"
                : "asc",
            page: 1,
          });
        }}
      />
      <nav className="pagination" aria-label="Catalog pages">
        <span>
          Items {total === 0 ? 0 : (params.page - 1) * PAGE_SIZE + 1}–
          {Math.min(params.page * PAGE_SIZE, total)} of {total}
        </span>
        <div className="pagination-controls">
          <button
            type="button"
            disabled={params.page === 1}
            onClick={() => {
              onParamsChange({ ...params, page: params.page - 1 });
            }}
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, index) => {
            const pageNumber = index + 1;
            return (
              <button
                key={pageNumber}
                type="button"
                aria-label={`Page ${pageNumber}`}
                aria-current={params.page === pageNumber ? "page" : undefined}
                className={params.page === pageNumber ? "current" : undefined}
                onClick={() => {
                  onParamsChange({ ...params, page: pageNumber });
                }}
              >
                {pageNumber}
              </button>
            );
          })}
          <button
            type="button"
            disabled={params.page === totalPages}
            onClick={() => {
              onParamsChange({ ...params, page: params.page + 1 });
            }}
          >
            Next
          </button>
        </div>
      </nav>
      {createOpen && (
        <CreateModal
          onClose={() => {
            setCreateOpen(false);
          }}
          onCreated={() => {
            onCreated?.();
            setCreateOpen(false);
          }}
        />
      )}
    </>
  );
}

