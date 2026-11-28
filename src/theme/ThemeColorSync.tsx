"use client";

import { useEffect } from "react";
import { useAppearance } from "./AppearanceProvider";
import { cssColorToHex } from "./browser-color";

/**
 * Keeps the browser chrome (the mobile status bar) matching the page surface.
 *
 * The surface depends on theme and mode, both of which change at runtime, so a
 * static `viewport.themeColor` cannot be right. The color is read from the live
 * `--surface` token rather than mirrored here. A passive effect runs after the
 * provider has written the applied theme and mode to <html>.
 */
export function ThemeColorSync() {
  const { theme, mode } = useAppearance();

  useEffect(() => {
    let color: string;
    try {
      color = cssColorToHex(
        getComputedStyle(document.documentElement).getPropertyValue("--surface"),
      );
    } catch {
      // Tinting the browser chrome is cosmetic; keep the browser's own color.
      return;
    }
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.append(meta);
    }
    meta.content = color;
  }, [theme, mode]);

  return null;
}
