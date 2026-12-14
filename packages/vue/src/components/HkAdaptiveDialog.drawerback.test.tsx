import { createApp, defineComponent, h, nextTick } from "vue";
import { describe, expect, it, vi } from "vitest";

import HkAdaptiveDialog from "./HkAdaptiveDialog";

/**
 * Drawer-branch backGuard forwarding (round 1 review S2; pin per the
 * round 4 adversarial reviewer's measured recipe). Own file: the test
 * walks real window.history, which the shared suite's accumulated
 * entries would race.
 *
 * MUT:adaptive-backguard-drawer — deleting the drawer-branch forward
 * (backGuard={props.backGuard} on HDrawer) reds the __hkBack assertion.
 */

const setWidth = (w: number) => {
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: w,
  });
  window.dispatchEvent(new Event("resize"));
};

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((r) => setTimeout(r, 30));
  await nextTick();
}

function mountDialog(props: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Wrapper = defineComponent({
    setup() {
      return () => h(HkAdaptiveDialog, {
        title: "Test dialog",
        ...props,
        modelValue: true,
      } as never);
    },
  });
  const app = createApp(Wrapper);
  const container2 = container;
  app.mount(container2);
  return {
    unmount: () => {
      app.unmount();
      container2.remove();
    },
  };
}

function drawerPanel(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".hk-drawer-panel");
}

function backMarker(): unknown {
  return (window.history.state as Record<string, unknown> | null)?.__hkBack;
}

describe("HkAdaptiveDialog drawer-branch backGuard", () => {
  it("pushes the sentinel while open (default) and none when opted out", async () => {
    setWidth(375);
    const guarded = mountDialog();
    await settle();
    expect(drawerPanel()).toBeTruthy();
    expect(backMarker()).toEqual(expect.any(String));
    guarded.unmount();
    await settle();
    window.history.replaceState(null, "", window.location.href);

    const unguarded = mountDialog({ backGuard: false });
    await settle();
    expect(drawerPanel()).toBeTruthy();
    expect(backMarker()).toBeUndefined();
    unguarded.unmount();
    await settle();
    window.history.replaceState(null, "", window.location.href);
  });
});
