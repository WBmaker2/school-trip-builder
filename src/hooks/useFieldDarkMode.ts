import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "stb_field_dark_mode_v1";

function readInitialDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "dark";
  } catch {
    return false;
  }
}

export function useFieldDarkMode() {
  const [isDark, setIsDark] = useState<boolean>(readInitialDarkMode);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    try {
      window.localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, [isDark]);

  const toggleDarkMode = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  return {
    isDark,
    setDarkMode: setIsDark,
    toggleDarkMode,
  };
}
