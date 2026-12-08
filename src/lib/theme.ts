import { useEffect } from "react";

/**
 * The app and the landing page share one field: black, cream, violet and
 * ember. There is no paper mode; a light surface would break that voice.
 */
export function useTheme(): void {
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = "dark";
  }, []);
}
