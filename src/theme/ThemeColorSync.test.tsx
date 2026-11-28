import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppearanceProvider } from "./AppearanceProvider";
import { ThemeColorSync } from "./ThemeColorSync";
import { useAppearance } from "./AppearanceProvider";

// jsdom has no Canvas color conversion; resolve the token by its theme and mode.
vi.mock("./browser-color", () => ({
  cssColorToHex: (color: string) => {
    if (!color.trim()) throw new Error("No color");
    return color.trim();
  },
}));

const themeColor = () =>
  document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content;

beforeEach(() => {
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.remove());
  // Stands in for the stylesheet: the surface token follows the applied mode.
  const sheet = document.createElement("style");
  sheet.id = "surface-tokens";
  sheet.textContent = `
    html[data-mode="dark"] { --surface: #111111; }
    html[data-mode="light"] { --surface: #fafafa; }
  `;
  document.head.append(sheet);
});
afterEach(() => document.getElementById("surface-tokens")?.remove());

function Toggle() {
  const { setMode } = useAppearance();
  return <button onClick={() => setMode("light")}>light</button>;
}

it("tints the browser chrome with the surface and follows mode changes", () => {
  const { getByText } = render(
    <AppearanceProvider initial={{ mode: "dark" }}>
      <ThemeColorSync />
      <Toggle />
    </AppearanceProvider>,
  );
  expect(themeColor()).toBe("#111111");
  act(() => getByText("light").click());
  expect(themeColor()).toBe("#fafafa");
  expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1);
});

it("leaves the browser color alone when the surface cannot be resolved", () => {
  document.getElementById("surface-tokens")?.remove();
  render(<AppearanceProvider initial={{ mode: "dark" }}><ThemeColorSync /></AppearanceProvider>);
  expect(themeColor()).toBeUndefined();
});
