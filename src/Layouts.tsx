import { useState } from "react";

/**
 * Simple two-column layout. The parent decides what goes in each slot.
 */
export function SidebarLayout({
  renderSidebar,
  renderContent,
}: {
  renderSidebar: () => React.ReactNode;
  renderContent: () => React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", gap: 12 }}>
      <div style={{ flex: "0 0 160px", borderRight: "1px solid #444", paddingRight: 12 }}>
        {renderSidebar()}
      </div>
      <div style={{ flex: 1 }}>{renderContent()}</div>
    </div>
  );
}

/**
 * A list layout that delegates the rendering of each item to the parent.
 * This is the classic "renderItem" pattern.
 */
export function ListLayout<T>({
  items,
  renderItem,
  renderEmpty,
}: {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  renderEmpty?: () => React.ReactNode;
}) {
  if (items.length === 0) {
    return <div>{renderEmpty ? renderEmpty() : "No items"}</div>;
  }
  return <div>{items.map((item, i) => renderItem(item, i))}</div>;
}

/**
 * A page-level layout with header/body/footer render slots.
 * Simulates a real app shell where the parent wires everything together.
 */
export function PageLayout({
  renderHeader,
  renderBody,
  renderFooter,
}: {
  renderHeader: () => React.ReactNode;
  renderBody: () => React.ReactNode;
  renderFooter?: () => React.ReactNode;
}) {
  return (
    <div style={{ border: "1px solid #555", borderRadius: 8, overflow: "hidden" }}>
      <div style={{ padding: "8px 12px", borderBottom: "1px solid #555", background: "rgba(255,255,255,0.05)" }}>
        {renderHeader()}
      </div>
      <div style={{ padding: 12, minHeight: 60 }}>{renderBody()}</div>
      {renderFooter && (
        <div style={{ padding: "8px 12px", borderTop: "1px solid #555", background: "rgba(255,255,255,0.05)" }}>
          {renderFooter()}
        </div>
      )}
    </div>
  );
}

/**
 * Wraps children with selectable tabs. The active tab index is passed
 * to the render-prop so the parent controls what each tab shows.
 */
export function TabLayout({
  tabs,
  renderContent,
}: {
  tabs: string[];
  renderContent: (activeIndex: number) => React.ReactNode;
}) {
  const [active, setActive] = useState(0);
  return (
    <div>
      <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
        {tabs.map((tab, i) => (
          <button
            key={tab}
            onClick={() => setActive(i)}
            style={{
              padding: "4px 10px",
              fontSize: 13,
              background: i === active ? "#646cff" : "transparent",
              color: i === active ? "#fff" : "#aaa",
              border: "1px solid #555",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            {tab}
          </button>
        ))}
      </div>
      <div>{renderContent(active)}</div>
    </div>
  );
}
