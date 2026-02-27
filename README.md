# Render Props Are Back: React Compiler Makes Them Viable Again

## TL;DR

The React Compiler automatically memoizes inline render-prop functions — including
nested, multi-level chains. Pure render-props get **hoisted to module scope** (zero
runtime cost), and closures over state get **auto-cached with correct dependencies**
(equivalent to a hand-written `useCallback`). This eliminates the main performance
objection to the render-prop pattern and makes it a practical way to keep logic and
data in the parent while letting layout components stay generic.

## Background: why render props fell out of favor

The render-prop pattern lets a parent component inject behavior into a child by passing
a function:

```tsx
<ListLayout
  items={users}
  renderItem={(user) => <UserCard user={user} />}
/>
```

The problem: every time the parent re-renders, `(user) => <UserCard user={user} />`
creates a **new function reference**. If `ListLayout` (or anything it renders) uses
`React.memo` or any reference-equality check, the optimization is defeated. The
workaround was to manually wrap every render-prop in `useCallback`, which became
untenable at multiple nesting levels.

## What the compiler does

We built a test app with 9 cases covering single-level and nested render-props, then
inspected the compiler's Babel output. Here's what it does with each pattern.

### Pure render-props → hoisted to module scope

An inline render-prop that **doesn't close over any component state** gets extracted
to a module-level function:

**Source:**

```tsx
function App() {
  const renderHeader = () => <strong>App Title</strong>;
  return <PageLayout renderHeader={renderHeader} />;
}
```

**Compiler output:**

```js
function App() {
  const renderHeader = _temp7;            // ← stable reference, always same object
  return <PageLayout renderHeader={renderHeader} />;
}

function _temp7() {                       // ← hoisted to module scope
  return <strong>App Title</strong>;
}
```

The function is created once at module load time. Its identity **never changes**,
regardless of how many times the parent re-renders.

### State closures → cached with auto-tracked dependencies

A render-prop that **closes over component state** gets wrapped in a memo cache
keyed on the values it captures:

**Source:**

```tsx
function App() {
  const [counter, setCounter] = useState(0);

  const closureRenderProp = (items: string[]) => (
    <div>
      <p>Parent counter: {counter}</p>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  );

  return <DataProvider>{closureRenderProp}</DataProvider>;
}
```

**Compiler output:**

```js
function App() {
  const $ = _c(2);                        // ← memo cache with 2 slots
  const [counter, setCounter] = useState(0);

  let t0;
  if ($[0] !== counter) {                 // ← only re-create when `counter` changes
    t0 = (items) => <div>...</div>;
    $[0] = counter;
    $[1] = t0;
  } else {
    t0 = $[1];                            // ← reuse cached function
  }
  const closureRenderProp = t0;
  // ...
}
```

This is the **exact equivalent** of `useCallback(..., [counter])` — but automatic,
with no dependency array to maintain.

### Multi-level nesting → each level hoisted independently

This is where it gets interesting. When render-props are nested multiple levels deep,
the compiler hoists each level independently:

**Source (3 levels: PageLayout → SidebarLayout → ListLayout):**

```tsx
function App() {
  const renderBody = () => (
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

  return <PageLayout renderHeader={() => <strong>Title</strong>} renderBody={renderBody} />;
}
```

**Compiler output:**

```js
function App() {
  const renderBody = _temp16;
  // ...
}

// Level 1: renderBody
function _temp16() {
  return <SidebarLayout renderSidebar={_temp14} renderContent={_temp15} />;
}

// Level 2: renderSidebar
function _temp14() {
  return <ListLayout items={NAV_ITEMS} renderItem={_temp13} />;
}

// Level 2: renderContent
function _temp15() {
  return <p>Main area</p>;
}

// Level 3: renderItem
function _temp13(item, i) {
  return <div key={i}>{item}</div>;
}
```

Every function at every level is a **stable module-scope reference**. Zero unnecessary
re-renders, no manual memoization at any level.

### Manual useCallback → also hoisted (redundant)

The compiler recognizes `useCallback` and still hoists the function if it has no
dependencies:

```tsx
// Source
const memoizedRenderProp = useCallback(
  (items: string[]) => (
    <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
  ),
  [],
);

// Compiler output
const memoizedRenderProp = _temp5;   // ← hoisted, useCallback becomes a no-op
```

With the compiler enabled, `useCallback` is redundant for render-props.

## Test results summary

| Case | Pattern | Depth | Memoized? | Details |
|------|---------|:-----:|:---------:|---------|
| 1 | Inline render-prop, no closure | 1 | **Yes** | Hoisted to module scope |
| 2 | Inline render-prop, closes over `counter` | 1 | **Partially** | Cached — new ref only when `counter` changes |
| 3 | `useCallback` render-prop (baseline) | 1 | **Yes** | Hoisted; `useCallback` is redundant |
| 4 | Inline render-prop → self-re-rendering child | 1 | **Yes** | Hoisted; child's own re-renders don't affect it |
| 5 | `PageLayout` with 3 pure render slots | 1 | **Yes** | All 3 hoisted |
| 6 | `SidebarLayout` → `ListLayout` | 2 | **Yes** | Both levels hoisted |
| 7 | `PageLayout` → `SidebarLayout` → `ListLayout` | 3 | **Yes** | All 3 levels hoisted |
| 8 | 3 levels, leaf closes over `selectedUser` state | 3 | **Partially** | Outer cached on `selectedUser`; inner re-created per call |
| 9 | `TabLayout` (own state) → `ListLayout` → `renderItem` | 2 | **Yes** | All hoisted despite child having own state |

## The practical pattern: layout components + render props

This is the pattern the compiler makes viable for everyday use:

```tsx
// Layout component — generic, reusable, no knowledge of data
function PageLayout({ renderHeader, renderBody, renderFooter }) {
  return (
    <div className="page">
      <header>{renderHeader()}</header>
      <main>{renderBody()}</main>
      {renderFooter && <footer>{renderFooter()}</footer>}
    </div>
  );
}

function ListLayout({ items, renderItem, renderEmpty }) {
  if (items.length === 0) return renderEmpty?.() ?? <p>No items</p>;
  return <div>{items.map((item, i) => renderItem(item, i))}</div>;
}

// Parent component — owns ALL data and logic
function UsersPage() {
  const [users] = useUsers();
  const [selected, setSelected] = useState(null);

  return (
    <PageLayout
      renderHeader={() => <h1>Users</h1>}
      renderBody={() => (
        <ListLayout
          items={users}
          renderItem={(user) => (
            <UserRow
              key={user.id}
              user={user}
              selected={selected?.id === user.id}
              onClick={() => setSelected(user)}
            />
          )}
        />
      )}
      renderFooter={() => <p>{users.length} users total</p>}
    />
  );
}
```

**Benefits:**
- No prop drilling — `ListLayout` never knows about `users`, `selected`, or `setSelected`
- Layout components are fully generic and reusable
- All data fetching and logic stays in the parent
- The compiler handles all memoization automatically

## One caveat

When a **cached closure itself creates inner callbacks** (like `onClick` handlers
inside a render-prop that closes over state), those inner callbacks are re-created
each time the closure runs. This is fine for DOM event handlers, but if you pass them
as props to `React.memo`-wrapped components, the memo boundary won't hold. In practice
this rarely matters — the compiler memoizes the *render-prop function itself*, and
React's reconciler handles the rest.

## How to verify yourself

1. Clone the test repo and run `npm install && npm run dev`
2. Click "Re-render parent" and observe the MEMOIZED/NOT MEMOIZED badges
3. To inspect the raw compiler output:

```bash
npm install -D @babel/core @babel/cli @babel/preset-typescript
npx babel --presets=@babel/preset-typescript \
          --plugins=babel-plugin-react-compiler \
          --filename=App.tsx src/App.tsx
```

## Setup reference

**Dependencies (React 19 + Vite):**

```json
{
  "dependencies": {
    "react": "^19.2.0",
    "react-dom": "^19.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^5.1.1",
    "babel-plugin-react-compiler": "latest",
    "vite": "^7.3.1"
  }
}
```

**Vite config:**

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler', {}]],
      },
    }),
  ],
})
```

No other configuration needed. The compiler works out of the box with React 19.
