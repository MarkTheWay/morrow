import { useEffect, useState } from "react";

export interface Route {
  path: string;
  segments: string[];
  query: URLSearchParams;
  sample: boolean;
}

export function readRoute(hash = window.location.hash): Route {
  const raw = hash.replace(/^#\/?/, "");
  const [pathPart, queryPart = ""] = raw.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  const sample = segments[0] === "sample";
  const rest = sample ? segments.slice(1) : segments;
  return {
    path: rest.join("/"),
    segments: rest,
    query: new URLSearchParams(queryPart),
    sample,
  };
}

export function isSampleRoute(): boolean {
  return typeof window !== "undefined" && readRoute().sample;
}

export function navigate(to: string): void {
  const inSample = isSampleRoute();
  let target = to.startsWith("#") ? to : `#${to.startsWith("/") ? "" : "/"}${to}`;
  if (inSample && !target.startsWith("#/sample")) {
    target = `#/sample${target.slice(1)}`;
  }
  if (window.location.hash === target) return;
  window.location.hash = target;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === "undefined"
      ? { path: "", segments: [], query: new URLSearchParams(), sample: false }
      : readRoute(),
  );
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
