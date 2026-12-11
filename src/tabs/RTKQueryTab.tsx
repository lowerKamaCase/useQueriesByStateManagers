import { QueryPanel } from "./QueryPanel";
import type { TabProps } from "./tabData";
import { RTKCarsProvider, RTKQueryCreateModal, useGetCarsQuery } from "../rtkCarsApi";
import { toQueryError } from "../queryError";

function RTKQueryTabContent({ params, onParamsChange }: TabProps) {
  const query = useGetCarsQuery(params);
  return (
    <QueryPanel
      name="RTK Query"
      CreateModal={RTKQueryCreateModal}
      description="RTK Query stores requests in this tab's Redux store."
      params={params}
      onParamsChange={onParamsChange}
      query={{
        data: query.data,
        error: query.error ? toQueryError(query.error) : undefined,
        isLoading: query.isFetching,
      }}
      onRefresh={() => {
        void query.refetch();
      }}
    />
  );
}

export function RTKQueryTab(props: TabProps) {
  return (
    <RTKCarsProvider>
      <RTKQueryTabContent {...props} />
    </RTKCarsProvider>
  );
}

