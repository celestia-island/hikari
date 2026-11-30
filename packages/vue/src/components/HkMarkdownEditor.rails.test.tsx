import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkMarkdownEditor from "./HkMarkdownEditor";

/**
 * Rail lifecycle, pinned against a mocked overlay engine: the real one
 * appends tracks the other suites already assert; what they cannot see
 * is the HANDLE bookkeeping — a rail attached twice, or one left alive
 * after its pane is gone, leaks listeners and a ResizeObserver. The
 * mock keeps a registry of live handles; every attach adds one, every
 * detach retires it, and the assertions read the registry.
 */

const live = new Set<string>();
let serial = 0;

vi.mock("../composables/useOverlayScrollbar", () => ({
  attachOverlayScrollbars: (viewport: HTMLElement) => {
    const id = `rail-${++serial}:${viewport.className}`;
    live.add(id);
    return {
      update: () => {},
      setMapSegments: () => {},
      setMarkers: () => {},
      detach: () => {
        live.delete(id);
      },
    };
  },
}));

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mountEditor(props: Record<string, unknown>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    data: () => ({ view: "both" as string, ...props }),
    render() {
      return h(HkMarkdownEditor, {
        modelValue: this.modelValue,
        view: this.view,
        "onUpdate:view": (v: string) => { this.view = v; },
      });
    },
  });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function pill(c: HTMLElement, label: string): HTMLButtonElement {
  const btn = [...c.querySelectorAll<HTMLButtonElement>(".hk-md-editor-views .hk-pill-group-pill")].find(
    (b) => b.textContent?.trim() === label,
  );
  expect(btn, `view pill "${label}"`).toBeTruthy();
  return btn!;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  live.clear();
});

describe("HkMarkdownEditor rail lifecycle", () => {
  it("attaches one rail per scroll viewport and retires both on unmount", async () => {
    const c = mountEditor({ modelValue: "# hi" });
    await nextTick();
    expect([...live].filter((id) => id.endsWith("hk-md-editor-input"))).toHaveLength(1);
    expect([...live].filter((id) => id.endsWith("hk-md-editor-preview"))).toHaveLength(1);
    const all = [...mounts];
    all[0].app.unmount();
    expect(live.size, "no rail outlives the editor").toBe(0);
    mounts.splice(0);
  });

  it("a view switch never leaves a rail without its pane and never stacks a second one", async () => {
    const c = mountEditor({ modelValue: "# hi" });
    await nextTick();
    const inputRail = [...live].find((id) => id.endsWith("hk-md-editor-input"))!;
    // both → preview: the source pane hides (its textarea still mounted,
    // its rail untouched); the preview keeps its rail.
    pill(c, "Preview only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(live.size).toBe(2);
    // preview → text: the preview pane unmounts and its rail must go
    // with it; the source pane shows again on the SAME rail it started
    // with — the source's ref changes once in the editor's whole life.
    pill(c, "Text only").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect([...live]).toEqual([inputRail]);
    // text → both: the preview is back with exactly one new rail.
    pill(c, "Both").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(live.size).toBe(2);
    expect([...live].filter((id) => id.endsWith("hk-md-editor-preview"))).toHaveLength(1);
    expect(live.has(inputRail)).toBe(true);
  });
});
