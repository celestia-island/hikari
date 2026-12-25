import { afterEach, describe, expect, it } from "vitest";
import { nextTick } from "vue";

import { hasLiveWindow, usePopupManager, WINDOW_OPEN_ATTR } from "./usePopupManager";

/**
 * The caption band's MASK leg keys on one document flag (2026-12-24 user
 * direction): html[data-hk-window-open] stands while ANY window is live,
 * and styles/admin-tokens.scss reads exactly that presence to blur and
 * pointer-block the band. The flag must therefore be a faithful image of
 * the popup registry's window set across EVERY registry path — a register,
 * an unregister, and the in-place rebands a dropdown goes through when it
 * docks as a blocking sheet and back — never a second hand-rolled count
 * that could drift from the stack the modal breadcrumb lists.
 */

const manager = usePopupManager();

afterEach(async () => {
  for (const entry of [...manager.registry.value.values()]) {
    manager.unregister(entry.id);
  }
  await nextTick();
  document.body.style.overflow = "";
});

function open(): boolean {
  return document.documentElement.hasAttribute(WINDOW_OPEN_ATTR);
}

describe("html[data-hk-window-open] — the band mask's document flag", () => {
  it("is absent while no window is live", async () => {
    await nextTick();
    expect(hasLiveWindow.value).toBe(false);
    expect(open()).toBe(false);
  });

  it("stands while a modal is registered and falls when it unregisters", async () => {
    const handle = manager.register("modal", true, "Custom theme");
    await nextTick();
    expect(open()).toBe(true);
    // Presence, not a value: the stylesheet matches the attribute alone,
    // and an empty string is what a host's own CSS sees too.
    expect(document.documentElement.getAttribute(WINDOW_OPEN_ATTR)).toBe("");
    manager.unregister(handle.id);
    await nextTick();
    expect(open()).toBe(false);
  });

  it("stays up until the LAST window of a stack closes", async () => {
    const settings = manager.register("modal", true, "Settings");
    const theme = manager.register("modal", true, "Custom theme");
    await nextTick();
    manager.unregister(settings.id);
    await nextTick();
    expect(open()).toBe(true);
    manager.unregister(theme.id);
    await nextTick();
    expect(open()).toBe(false);
  });

  it("ignores an anchored dropdown until it docks as a blocking sheet", async () => {
    // A desktop popover is an attachment, not a window: the band stays live.
    const handle = manager.register("dropdown", false, "Pick a color");
    await nextTick();
    expect(open()).toBe(false);
    // Docked as a mobile bottom sheet it blocks like a window — the band
    // yields, and yields through the SAME reband the breadcrumb lists.
    manager.setBlocking(handle.id, true);
    await nextTick();
    expect(open()).toBe(true);
    manager.setBlocking(handle.id, false);
    await nextTick();
    expect(open()).toBe(false);
  });

  it("counts drawers as windows", async () => {
    const handle = manager.register("drawer", true, "Details");
    await nextTick();
    expect(open()).toBe(true);
    manager.unregister(handle.id);
    await nextTick();
    expect(open()).toBe(false);
  });
});
