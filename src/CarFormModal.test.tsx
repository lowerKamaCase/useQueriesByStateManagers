// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App";
import { CarFormModal } from "./CarFormModal";
import { DEFAULT_CARS_QUERY, mockCars, resetMockCars } from "./cars";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  resetMockCars();
});

it("closes the template dropdown on a pointer down outside it", () => {
  render(
    <CarFormModal
      onClose={vi.fn()}
      onCreated={vi.fn()}
      templates={{
        data: {
          pages: [{
            items: mockCars.slice(0, 2),
            page: 1,
            pageSize: 20,
            total: mockCars.length,
            params: DEFAULT_CARS_QUERY,
          }],
        },
        error: undefined,
        isLoading: false,
        isFetchingNextPage: false,
        hasNextPage: true,
        fetchNextPage: vi.fn(),
      }}
      mutation={{
        mutateAsync: vi.fn(async () => {
          return mockCars[0];
        }),
        isPending: false,
        error: undefined,
      }}
    />,
  );

  const trigger = screen.getByRole("button", { name: "Car template" });
  fireEvent.click(trigger);
  expect(screen.getByRole("listbox")).toBeTruthy();

  fireEvent.pointerDown(screen.getByLabelText("Brand *"));
  expect(screen.queryByRole("listbox")).toBeNull();

  fireEvent.click(trigger);
  const option = within(screen.getByRole("listbox")).getAllByRole("option")[0];
  fireEvent.pointerDown(option);
  expect(screen.getByRole("listbox")).toBeTruthy();
  fireEvent.click(option);
  expect(screen.queryByRole("listbox")).toBeNull();
  expect((screen.getByLabelText("Brand *") as HTMLInputElement).value).toBe(
    mockCars[0].brand,
  );
});

it("creates a car through every tab and loads more templates on scroll", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );

  const tabs = [
    "React",
    "Zustand",
    "Effector",
    "MobX",
    "Jotai",
    "RxJS",
    "Reatom",
    "XState",
    "React Query",
    "SWR",
    "RTK Query",
  ];

  for (const [index, tab] of tabs.entries()) {
    fireEvent.click(screen.getByRole("tab", { name: tab }));
    await waitFor(() => {
      expect(screen.getAllByRole("row")).toHaveLength(21);
    });
    fireEvent.click(
      screen.getByRole("button", { name: "+ Create car" }),
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Car template" }),
    );
    const listbox = within(dialog).getByRole("listbox");
    await waitFor(() => {
      expect(within(listbox).getAllByRole("option")).toHaveLength(20);
    });

    const checkInfiniteScroll = index === 0 || tab === "SWR" || tab === "RTK Query";
    if (checkInfiniteScroll) {
      Object.defineProperty(listbox, "clientHeight", { value: 240 });
      Object.defineProperty(listbox, "scrollHeight", { value: 800 });
      listbox.scrollTop = 600;
      fireEvent.scroll(listbox);
      await waitFor(() => {
        expect(within(listbox).getAllByRole("option")).toHaveLength(40);
      });
    }

    const option = within(listbox).getAllByRole("option")[checkInfiniteScroll ? 24 : 0];
    fireEvent.click(option);
    const brandInput = within(dialog).getByLabelText(
      "Brand *",
    ) as HTMLInputElement;
    expect(brandInput.value).not.toBe("");
    fireEvent.change(brandInput, { target: { value: "Aardvark" } });
    fireEvent.change(within(dialog).getByLabelText("Model *"), {
      target: { value: `New model ${index + 1}` },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Create car" }),
    );

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    await waitFor(() => {
      expect(screen.getByText("Aardvark")).toBeTruthy();
      expect(screen.getAllByRole("row")).toHaveLength(21);
    });
    expect(mockCars).toHaveLength(61);
    resetMockCars();
  }
}, 60_000);

it("reopens the RTK Query modal without reinjecting its endpoints", async () => {
  const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("tab", { name: "RTK Query" }));
  for (let attempt = 0; attempt < 2; attempt += 1) {
    fireEvent.click(screen.getByRole("button", { name: "+ Create car" }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Car template" }));
    const listbox = within(dialog).getByRole("listbox");
    await waitFor(() => {
      expect(within(listbox).getAllByRole("option")).toHaveLength(20);
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  }

  expect(
    errorSpy.mock.calls.some(([message]) => {
      return String(message).includes("already-existing endpointName");
    }),
  ).toBe(false);
});
