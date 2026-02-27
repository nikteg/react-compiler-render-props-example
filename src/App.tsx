import { useCallback, useState } from "react";
import { DataProvider, CountRenderer } from "./DataProvider";
import { PageLayout, SidebarLayout, ListLayout, TabLayout } from "./Layouts";
import { RenderTracker } from "./RenderTracker";
import "./App.css";

type User = { id: number; name: string; role: string };

const USERS: User[] = [
  { id: 1, name: "Alice", role: "Admin" },
  { id: 2, name: "Bob", role: "Editor" },
  { id: 3, name: "Charlie", role: "Viewer" },
];

const NAV_ITEMS = ["Dashboard", "Users", "Settings"];

function App() {
  const [counter, setCounter] = useState(0);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // ─────────────────────────────────────────────────────────────────────
  // SINGLE-LEVEL CASES (original)
  // ─────────────────────────────────────────────────────────────────────

  const inlineRenderProp = (items: string[]) => (
    <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
  );

  const closureRenderProp = (items: string[]) => (
    <div>
      <p>Parent counter: {counter}</p>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );

  const memoizedRenderProp = useCallback(
    (items: string[]) => (
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    ),
    [],
  );

  const tickRenderProp = (tick: number) => (
    <p>Tick: <strong>{tick}</strong></p>
  );

  // ─────────────────────────────────────────────────────────────────────
  // NESTED / MULTI-LEVEL CASES
  // ─────────────────────────────────────────────────────────────────────

  // Case 5: PageLayout → all three render-prop slots are pure (no state closure)
  const renderHeader = () => <strong>App Title</strong>;
  const renderBody = () => <p>Static body content</p>;
  const renderFooter = () => <small>© 2026</small>;

  // Case 6: SidebarLayout → ListLayout (two levels deep)
  //   Parent owns the data and passes render-props at both levels.
  const renderSidebar = () => (
    <ListLayout
      items={NAV_ITEMS}
      renderItem={(item, i) => <div key={i} style={{ padding: "4px 0" }}>{item}</div>}
    />
  );
  const renderContent = () => (
    <ListLayout
      items={USERS}
      renderItem={(user) => (
        <div key={user.id} style={{ padding: "4px 0" }}>
          {user.name} — <em>{user.role}</em>
        </div>
      )}
    />
  );

  // Case 7: Three levels — PageLayout → SidebarLayout → ListLayout
  //   All render-props are pure (no state closure).
  const renderNestedHeader = () => <strong>Nested Page</strong>;
  const renderNestedBody = () => (
    <SidebarLayout
      renderSidebar={() => (
        <ListLayout
          items={NAV_ITEMS}
          renderItem={(item, i) => <div key={i}>{item}</div>}
        />
      )}
      renderContent={() => <p>Main area</p>}
    />
  );

  // Case 8: Three levels deep with state closure at the leaf.
  //   PageLayout → SidebarLayout → ListLayout, where the leaf renderItem
  //   closes over `selectedUser` + `setSelectedUser`.
  const renderStatefulHeader = () => (
    <span>Selected: <strong>{selectedUser?.name ?? "none"}</strong></span>
  );
  const renderStatefulBody = () => (
    <SidebarLayout
      renderSidebar={() => (
        <ListLayout
          items={NAV_ITEMS}
          renderItem={(item, i) => <div key={i}>{item}</div>}
        />
      )}
      renderContent={() => (
        <ListLayout
          items={USERS}
          renderItem={(user) => (
            <div
              key={user.id}
              onClick={() => setSelectedUser(user)}
              style={{
                padding: "4px 8px",
                cursor: "pointer",
                background: selectedUser?.id === user.id ? "#646cff33" : "transparent",
                borderRadius: 4,
              }}
            >
              {user.name}
            </div>
          )}
        />
      )}
    />
  );

  // Case 9: TabLayout → ListLayout (child has own state for active tab,
  //   parent provides a renderContent that itself nests a ListLayout with renderItem)
  const renderTabContent = (activeIndex: number) => {
    const sections = [
      { title: "Fruits", items: ["Apple", "Banana", "Cherry"] },
      { title: "Colors", items: ["Red", "Green", "Blue"] },
    ];
    const section = sections[activeIndex] ?? sections[0];
    return (
      <div>
        <h4>{section.title}</h4>
        <ListLayout
          items={section.items}
          renderItem={(item, i) => <div key={i}>• {item}</div>}
        />
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: 24 }}>
      <h1>React Compiler — Render-Prop Memoization</h1>

      <p style={{ color: "#aaa", marginBottom: 24 }}>
        Click the button to trigger a parent re-render. Watch whether each
        render-prop's function reference stays stable (MEMOIZED) or gets
        recreated (NOT MEMOIZED).
      </p>

      <button
        onClick={() => setCounter((c) => c + 1)}
        style={{ marginBottom: 24, fontSize: 16 }}
      >
        Re-render parent (counter: {counter})
      </button>

      <h2 style={{ borderBottom: "1px solid #444", paddingBottom: 8 }}>Single-level</h2>

      <RenderTracker label="Case 1: Inline render-prop (no closure)" callback={inlineRenderProp}>
        <DataProvider>{inlineRenderProp}</DataProvider>
      </RenderTracker>

      <RenderTracker label="Case 2: Inline render-prop (closes over counter)" callback={closureRenderProp}>
        <DataProvider>{closureRenderProp}</DataProvider>
      </RenderTracker>

      <RenderTracker label="Case 3: useCallback render-prop (manual baseline)" callback={memoizedRenderProp}>
        <DataProvider>{memoizedRenderProp}</DataProvider>
      </RenderTracker>

      <RenderTracker label="Case 4: Inline render-prop → self-re-rendering child" callback={tickRenderProp}>
        <CountRenderer>{tickRenderProp}</CountRenderer>
      </RenderTracker>

      <h2 style={{ borderBottom: "1px solid #444", paddingBottom: 8, marginTop: 32 }}>
        Multi-level (nested render-props)
      </h2>

      <RenderTracker
        label="Case 5: PageLayout with 3 pure render slots"
        callbacks={{ renderHeader, renderBody, renderFooter }}
      >
        <PageLayout renderHeader={renderHeader} renderBody={renderBody} renderFooter={renderFooter} />
      </RenderTracker>

      <RenderTracker
        label="Case 6: SidebarLayout → ListLayout (2 levels, pure)"
        callbacks={{ renderSidebar, renderContent }}
      >
        <SidebarLayout renderSidebar={renderSidebar} renderContent={renderContent} />
      </RenderTracker>

      <RenderTracker
        label="Case 7: PageLayout → SidebarLayout → ListLayout (3 levels, pure)"
        callbacks={{ renderNestedHeader, renderNestedBody }}
      >
        <PageLayout renderHeader={renderNestedHeader} renderBody={renderNestedBody} />
      </RenderTracker>

      <RenderTracker
        label="Case 8: 3 levels deep — leaf closes over selectedUser state"
        callbacks={{ renderStatefulHeader, renderStatefulBody }}
      >
        <PageLayout renderHeader={renderStatefulHeader} renderBody={renderStatefulBody} />
      </RenderTracker>

      <RenderTracker
        label="Case 9: TabLayout (own state) → ListLayout → renderItem"
        callbacks={{ renderTabContent }}
      >
        <TabLayout tabs={["Fruits", "Colors"]} renderContent={renderTabContent} />
      </RenderTracker>
    </div>
  );
}

export default App;
