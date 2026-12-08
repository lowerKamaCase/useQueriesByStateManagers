// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { App } from "./App";
import { mockCars, resetMockCars } from "./cars";

afterEach(() => {
  cleanup();
  resetMockCars();
});

it("loads 20 cars per page in every tab", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );

  const labels = [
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
  expect(mockCars).toHaveLength(60);
  expect(screen.getAllByRole("tab")).toHaveLength(labels.length);
  const secondPageBrand = [...mockCars].sort((left, right) => {
    return left.brand.localeCompare(right.brand, "en-US");
  })[20].brand;

  for (const label of labels) {
    fireEvent.click(screen.getByRole("tab", { name: label }));
    await waitFor(() => {
      expect(screen.getAllByRole("row")).toHaveLength(21);
    });
    expect(
      screen.getByRole("tab", { name: label }).getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.queryByText(secondPageBrand)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() => {
      expect(screen.getAllByRole("row")).toHaveLength(21);
      expect(screen.getAllByText(secondPageBrand)).toHaveLength(5);
    });
  }

  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "Toyota" },
  });
  expect(
    screen
      .getByRole("button", { name: "Page 1" })
      .getAttribute("aria-current"),
  ).toBe("page");
  await waitFor(() => {
    expect(screen.getAllByRole("row")).toHaveLength(6);
    expect(
      screen.getByRole("navigation", { name: "Catalog pages" }).textContent,
    ).toContain("of 5");
  });

  fireEvent.change(screen.getByRole("searchbox"), {
    target: { value: "" },
  });
  await waitFor(() => {
    expect(screen.getAllByRole("row")).toHaveLength(21);
  });
  fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
  await waitFor(() => {
    expect(screen.getAllByText(secondPageBrand)).toHaveLength(5);
  });
  fireEvent.click(screen.getByRole("button", { name: "Year" }));
  expect(
    screen
      .getByRole("button", { name: "Page 1" })
      .getAttribute("aria-current"),
  ).toBe("page");
  await waitFor(() => {
    expect(screen.getAllByRole("row")).toHaveLength(21);
  });
  expect(
    screen.getByRole("columnheader", { name: /Year/ }).getAttribute("aria-sort"),
  ).toBe("ascending");
}, 20_000);
