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
import { afterEach, expect, it } from "vitest";
import { App } from "./App";
import { mockCars, resetMockCars } from "./cars";

afterEach(() => {
  cleanup();
  resetMockCars();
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
  ];

  for (const [index, tab] of tabs.entries()) {
    fireEvent.click(screen.getByRole("tab", { name: tab }));
    await waitFor(() => {
      expect(screen.getAllByRole("row")).toHaveLength(21);
    });
    fireEvent.click(
      screen.getByRole("button", { name: "+ Создать автомобиль" }),
    );
    const dialog = screen.getByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Шаблон автомобиля" }),
    );
    const listbox = within(dialog).getByRole("listbox");
    await waitFor(() => {
      expect(within(listbox).getAllByRole("option")).toHaveLength(20);
    });

    if (index === 0) {
      Object.defineProperty(listbox, "clientHeight", { value: 240 });
      Object.defineProperty(listbox, "scrollHeight", { value: 800 });
      listbox.scrollTop = 600;
      fireEvent.scroll(listbox);
      await waitFor(() => {
        expect(within(listbox).getAllByRole("option")).toHaveLength(40);
      });
    }

    const option = within(listbox).getAllByRole("option")[index === 0 ? 24 : 0];
    fireEvent.click(option);
    const brandInput = within(dialog).getByLabelText(
      "Марка *",
    ) as HTMLInputElement;
    expect(brandInput.value).not.toBe("");
    fireEvent.change(brandInput, { target: { value: "Aardvark" } });
    fireEvent.change(within(dialog).getByLabelText("Модель *"), {
      target: { value: `Новая модель ${index + 1}` },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Создать автомобиль" }),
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
