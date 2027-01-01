import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
const ResourceContext = createContext<Record<string, unknown>>({});
export function ResourceProvider({
  value,
  children,
}: {
  value: Record<string, unknown>;
  children: ReactNode;
}) {
  return createElement(ResourceContext.Provider, { value }, children);
}
export function useResource<T>(
  loader: () => Promise<T>,
  dependencies: unknown[] = [],
  key?: string,
) {
  const initial = useContext(ResourceContext);
  const seed = key ? (initial[key] as T | undefined) : undefined;
  const [data, setData] = useState<T | undefined>(seed);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(seed === undefined);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loader()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e.message || "Caricamento non riuscito.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [...dependencies, key]);
  return { data, error, loading, setData };
}
