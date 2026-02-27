import { useEffect, useState } from "react";

type RenderProp<T> = (data: T) => React.ReactNode;

/**
 * Generic component that accepts a render-prop (`children`).
 * It fetches some "data" and passes it to the render function.
 */
export function DataProvider({
  children,
}: {
  children: RenderProp<string[]>;
}) {
  const [items] = useState(["Apple", "Banana", "Cherry"]);

  return <div>{children(items)}</div>;
}

/**
 * A component that accepts a render-prop and also calls it with
 * a value derived from parent state, so we can test whether closures
 * over changing state affect memoization.
 */
export function CountRenderer({
  children,
}: {
  children: RenderProp<number>;
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2000);
    return () => clearInterval(id);
  }, []);

  return <div>{children(tick)}</div>;
}
