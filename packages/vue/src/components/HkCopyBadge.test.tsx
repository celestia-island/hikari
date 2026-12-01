import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h, defineComponent, nextTick } from "vue";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import HkCopyBadge from "./HkCopyBadge";
import { useToast } from "../runtime/useToast";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];
const appUnmounts: Array<{ app: ReturnType<typeof createApp> }> = [];

function mount(renderNode: () => ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: renderNode });
  app.mount(container);
  mounts.push({ app, container });
  appUnmounts.push({ app });
  return container;
}

afterEach(() => {
  vi.useRealTimers();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  useToast().toasts.splice(0);
});

// `navigator.clipboard` does not exist under happy-dom — install a
// controllable stub and restore whatever was there before.
let writeText: ReturnType<typeof vi.fn>;
const originalClipboard = navigator.clipboard;

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

afterEach(() => {
  Object.defineProperty(navigator, "clipboard", {
    value: originalClipboard,
    configurable: true,
  });
});

describe("HkCopyBadge", () => {
  it("renders a HkBadge inside the tooltip wrapper with button semantics", () => {
    const c = mount(() => h(HkCopyBadge, { variant: "muted", mono: true }, () => "#d.132"));
    // The badge keeps its HkBadge identity (variant class, mono flag)…
    const badge = c.querySelector(".hk-badge");
    expect(badge).not.toBeNull();
    expect(badge!.classList.contains("hk-badge-muted")).toBe(true);
    expect(badge!.hasAttribute("data-mono")).toBe(true);
    expect(badge!.textContent).toBe("#d.132");
    // …wrapped by the house tooltip, with button semantics on the badge.
    expect(c.querySelector(".hk-tooltip-wrapper")).not.toBeNull();
    expect(badge!.getAttribute("role")).toBe("button");
    expect(badge!.getAttribute("tabindex")).toBe("0");
    expect(badge!.classList.contains("hk-copy-badge")).toBe(true);
  });

  it("copies the rendered text on click and toasts the localized default", async () => {
    const c = mount(() => h(HkCopyBadge, null, () => "#demiurge.132"));
    (c.querySelector(".hk-badge") as HTMLElement).click();
    // The copy write runs through the shared clipboard hub (user direction
    // 2026-12-01): more promise hops between the click and the toast —
    // still zero-milliseconds in real time, so flush to a settled state
    // instead of counting microtasks.
    for (let i = 0; i < 10; i++) await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith("#demiurge.132");
    const success = useToast().toasts.find((t) => t.type === "success");
    expect(success?.messages.some((m) => m.text === "Copied")).toBe(true);
  });

  it("prefers the value prop over the rendered label as the copy payload", async () => {
    const c = mount(() =>
      h(HkCopyBadge, { value: "demiurge.132" }, () => "#d.132"),
    );
    (c.querySelector(".hk-badge") as HTMLElement).click();
    await Promise.resolve();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalledWith("demiurge.132");
    expect(writeText).not.toHaveBeenCalledWith("#d.132");
  });

  it("stops the click from reaching clickable ancestors", async () => {
    const rowClick = vi.fn();
    const Row = defineComponent({
      setup() {
        return () =>
          h("div", { onClick: rowClick }, h(HkCopyBadge, null, () => "#d.132"));
      },
    });
    const c = mount(() => h(Row));
    (c.querySelector(".hk-badge") as HTMLElement).click();
    await Promise.resolve();

    expect(writeText).toHaveBeenCalled();
    expect(rowClick).not.toHaveBeenCalled();
  });

  it("activates on Enter and Space but not other keys", async () => {
    const c = mount(() => h(HkCopyBadge, null, () => "x"));
    const badge = c.querySelector(".hk-badge") as HTMLElement;

    badge.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await Promise.resolve();
    badge.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledTimes(2);

    badge.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }));
    await Promise.resolve();
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it("swaps the click behavior when `action` is set", async () => {
    const action = vi.fn();
    const c = mount(() => h(HkCopyBadge, { action, tooltip: "Open details" }, () => "#d.132"));
    (c.querySelector(".hk-badge") as HTMLElement).click();
    await Promise.resolve();

    expect(action).toHaveBeenCalledTimes(1);
    expect(writeText).not.toHaveBeenCalled();
  });

  /** Engage the lazy tooltip the way a mouse user does: hover the
   *  wrapper through the 300ms show delay. (A touch press no longer
   *  mounts the popup — the touch half is the long-press hint bar, so
   *  the tap vehicle this helper replaced is gone for good.) */
  async function engageTooltip(c: HTMLElement) {
    c.querySelector(".hk-tooltip-wrapper")!.dispatchEvent(new MouseEvent("mouseenter"));
    await vi.advanceTimersByTimeAsync(300);
    await nextTick();
  }

  it("renders the custom tooltip text", async () => {
    vi.useFakeTimers();
    const c = mount(() => h(HkCopyBadge, { tooltip: "Open details" }, () => "#d.132"));
    // The popup mounts lazily on first engage (dense-list contract).
    expect(document.querySelector(".hk-tooltip-popup")).toBeNull();
    await engageTooltip(c);
    const content = document.body.querySelector(".hk-tooltip-popup .hk-tooltip-content");
    expect(content?.textContent).toBe("Open details");
  });

  it("shows the localized click-to-copy tooltip by default", async () => {
    vi.useFakeTimers();
    const c = mount(() => h(HkCopyBadge, null, () => "#d.132"));
    await engageTooltip(c);
    const content = document.body.querySelector(".hk-tooltip-popup .hk-tooltip-content");
    expect(content?.textContent).toBe("Click to copy");
  });

  it("links the badge to the popup via aria-describedby across the whole lifecycle", async () => {
    vi.useFakeTimers();
    const c = mount(() => h(HkCopyBadge, { tooltip: "Open details" }, () => "#d.132"));
    const badge = c.querySelector(".hk-badge")!;

    // Dormant: no popup, no describedby.
    expect(badge.getAttribute("aria-describedby")).toBeNull();
    expect(document.body.querySelector(".hk-tooltip-popup")).toBeNull();

    // Engage: describedby == the popup id.
    await engageTooltip(c);
    const popup = document.body.querySelector(".hk-tooltip-popup")!;
    expect(badge.getAttribute("aria-describedby")).toBe(popup.getAttribute("id"));
    expect(popup.querySelector(".hk-tooltip-content")!.textContent).toBe("Open details");

    // Leave: the attribute flips BACK (slot re-invocation must not stick).
    c.querySelector(".hk-tooltip-wrapper")!.dispatchEvent(new MouseEvent("mouseleave"));
    await nextTick();
    expect(badge.getAttribute("aria-describedby")).toBeNull();

    // Re-engage: returns, reusing the same popup element.
    await engageTooltip(c);
    expect(badge.getAttribute("aria-describedby")).toBe(
      document.body.querySelector(".hk-tooltip-popup")!.getAttribute("id"),
    );

    // Unmount while visible: the teleported popup goes away.
    appUnmounts.splice(0).forEach(({ app }) => app.unmount());
    expect(document.body.querySelector(".hk-tooltip-popup")).toBeNull();
  });

  it("renders the inert badge face when disabled", () => {
    const c = mount(() => h(HkCopyBadge, { disabled: true }, () => "#d.132"));
    const badge = c.querySelector(".hk-badge")!;
    expect(badge.getAttribute("role")).toBeNull();
    expect(badge.getAttribute("tabindex")).toBeNull();
    expect(badge.classList.contains("hk-copy-badge")).toBe(false);
    // No tooltip wrapper at all.
    expect(c.querySelector(".hk-tooltip-wrapper")).toBeNull();
  });

  it("keeps the workspace tag contract: no badge text selection, ever", () => {
    // Source contract on the HkBadge base sheet — every tag in every host
    // inherits the no-selection rule, copyable or not.
    const here = dirname(fileURLToPath(import.meta.url));
    const scss = readFileSync(join(here, "HkBadge.scss"), "utf-8");
    expect(scss).toMatch(/@include user-select\(\s*none\s*\)/);
  });

  it("lands consumer class on the badge element, not the tooltip wrapper", () => {
    const c = mount(() => h(HkCopyBadge, { class: "s-kanban-card-tag" }, () => "#tag"));
    const badge = c.querySelector(".hk-badge")!;
    expect(badge.classList.contains("s-kanban-card-tag")).toBe(true);
    expect(badge.classList.contains("hk-copy-badge")).toBe(true);
    const wrapper = c.querySelector(".hk-tooltip-wrapper")!;
    expect(wrapper.classList.contains("s-kanban-card-tag")).toBe(false);
  });

  it("keeps consumer class when disabled", () => {
    const c = mount(() => h(HkCopyBadge, { disabled: true, class: "x-pill" }, () => "#tag"));
    expect(c.querySelector(".hk-badge")!.classList.contains("x-pill")).toBe(true);
  });
});
