import { useState, type ComponentType, type KeyboardEvent } from "react";
import { DEFAULT_CARS_QUERY, type CarsQueryParams } from "./cars";
import type { TabProps } from "./tabs/tabData";
import { ReactTab } from "./tabs/ReactTab";
import { ZustandTab } from "./tabs/ZustandTab";
import { EffectorTab } from "./tabs/EffectorTab";
import { MobXTab } from "./tabs/MobXTab";
import { JotaiTab } from "./tabs/JotaiTab";
import { RxJSTab } from "./tabs/RxJSTab";
import { ReatomTab } from "./tabs/ReatomTab";
import { XStateTab } from "./tabs/XStateTab";
import { TanStackQueryTab } from "./tabs/TanStackQueryTab";
import { SWRTab } from "./tabs/SWRTab";
import { RTKQueryTab } from "./tabs/RTKQueryTab";

const tabs: {
  id: string;
  label: string;
  Component: ComponentType<TabProps>;
}[] = [
  { id: "react", label: "React", Component: ReactTab },
  { id: "zustand", label: "Zustand", Component: ZustandTab },
  { id: "effector", label: "Effector", Component: EffectorTab },
  { id: "mobx", label: "MobX", Component: MobXTab },
  { id: "jotai", label: "Jotai", Component: JotaiTab },
  { id: "rxjs", label: "RxJS", Component: RxJSTab },
  { id: "reatom", label: "Reatom", Component: ReatomTab },
  { id: "xstate", label: "XState", Component: XStateTab },
  { id: "react-query", label: "React Query", Component: TanStackQueryTab },
  { id: "swr", label: "SWR", Component: SWRTab },
  { id: "rtk-query", label: "RTK Query", Component: RTKQueryTab },
];

export function App() {
  const [activeId, setActiveId] = useState("react");
  const [params, setParams] = useState<CarsQueryParams>(DEFAULT_CARS_QUERY);
  const activeTab =
    tabs.find((tab) => {
      return tab.id === activeId;
    }) ?? tabs[0];
  const ActiveComponent = activeTab.Component;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveId(nextTab.id);
    setParams(DEFAULT_CARS_QUERY);
    document.getElementById(`tab-${nextTab.id}`)?.focus();
  };

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="header-mark" aria-hidden="true">
          Q
        </div>
        <div>
          <span className="app-kicker">STATE MANAGEMENT / SERVER DATA</span>
          <h1>One catalog. Eleven ways to load data.</h1>
          <p>
            60 starter cars, 20 per page. Each tab lets you create a car with
            a form and a template list that loads more as you scroll.
          </p>
        </div>
      </header>

      <div className="workspace-card">
        <nav
          className="tabs"
          role="tablist"
          aria-label="Data loading method"
        >
          {tabs.map((tab, index) => {
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={activeId === tab.id}
                aria-controls="cars-panel"
                tabIndex={activeId === tab.id ? 0 : -1}
                className={activeId === tab.id ? "tab active" : "tab"}
                onClick={() => {
                  setActiveId(tab.id);
                  setParams(DEFAULT_CARS_QUERY);
                }}
                onKeyDown={(event) => {
                  handleTabKeyDown(event, index);
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
        <section
          id="cars-panel"
          className="tab-panel"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab.id}`}
        >
          <ActiveComponent
            key={activeTab.id}
            params={params}
            onParamsChange={setParams}
          />
        </section>
      </div>
      <p className="app-note">
        Data comes from a local asynchronous mock. The table, template list,
        and car creation use the hooks of the selected tab.
      </p>
    </main>
  );
}
