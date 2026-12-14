/**
 * HkMenu's leave contract (2026-12 WoWSP report, the context menu's
 * empty-collapse): a closing level lingers mounted so its panel can play
 * the leave transition, and for that whole window the level is `inert` —
 * its rows answer no input while they fade (the panel box behind them
 * still swallows the click). Pins the root level, a level re-opened
 * inside the window, and a cascade child that leaves together with the
 * menu. The content-retention half lives with the context-menu provider
 * (HkContextMenuProvider.content.test.tsx).
 *
 * AI-generated (GLM-5.4 via DeepSeek Harness), 2026-12-14 — SySL-1.0 §2.3.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, nextTick, ref, type App } from "vue";

import HkMenu, { type HkMenuItem } from "./HkMenu";

const ITEMS: HkMenuItem[] = [
  { key: "a", label: "A", children: [{ key: "b", label: "B" }] },
  { key: "c", label: "C" },
];

/** Zero-size anchor at a point (the context-menu provider's own trick). */
const anchor = {
  getBoundingClientRect: () => new DOMRect(100, 80, 0, 0),
  contains: () => false,
};

const mountedApps: App[] = [];
/** Mount containers, removed in afterEach like the sibling suites. */
const containers: HTMLElement[] = [];

const popouts = () =>
  Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];

const levelOf = (popout: HTMLElement) =>
  popout.querySelector(".hk-menu-level") as HTMLElement;

const rowsOf = (root: ParentNode) =>
  Array.from(root.querySelectorAll(".hk-menu-row")) as HTMLButtonElement[];

/** Mount a controlled popup menu; the caller drives `open`. */
function mountMenu(picked: string[]) {
  const open = ref(true);
  const el = document.createElement("div");
  document.body.appendChild(el);
  containers.push(el);
  const app = createApp(
    defineComponent({
      name: "LeaveHost",
      setup: () => () => (
        <HkMenu
          items={ITEMS}
          open={open.value}
          onUpdate:open={(v: boolean) => (open.value = v)}
          onSelect={(key: string) => picked.push(key)}
          anchorRef={anchor}
          placement="bottom-start"
        />
      ),
    }),
  );
  app.mount(el);
  mountedApps.push(app);
  return { open };
}

async function settle(): Promise<void> {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

async function until(pred: () => boolean, ms = 500): Promise<void> {
  const deadline = Date.now() + ms;
  while (!pred() && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await nextTick();
  }
}

afterEach(async () => {
  for (const app of mountedApps.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim")
    .forEach((el) => el.remove());
  window.history.replaceState(null, "");
});

describe("HkMenu — a leaving level is inert", () => {
  it("turns the root level inert for the leave window, live again on a reopen", async () => {
    const picked: string[] = [];
    const { open } = mountMenu(picked);
    await settle();
    const popout = popouts()[0];
    expect(popout).toBeTruthy();
    expect(levelOf(popout).hasAttribute("inert")).toBe(false);

    open.value = false;
    await nextTick(); // the close's flush: mid-leave (the machine's
    // deadline — a later macrotask — is what unmounts the panel)
    // Still mounted for its leave, rows and all — and inert.
    expect(popouts()[0]).toBe(popout);
    expect(rowsOf(popout).map((r) => r.textContent)).toEqual(["A", "C"]);
    expect(levelOf(popout).hasAttribute("inert")).toBe(true);

    // A reopen inside the window is live again (no remount: the same
    // instance, the same level element).
    open.value = true;
    await nextTick();
    expect(popouts()[0]).toBe(popout);
    expect(levelOf(popout).hasAttribute("inert")).toBe(false);

    open.value = false;
    await until(() => popouts().length === 0);
    expect(picked).toEqual([]);
  });

  it("leaves an open cascade inert on every level", async () => {
    const picked: string[] = [];
    mountMenu(picked);
    await settle();
    rowsOf(popouts()[0])[0].click(); // the branch row opens its child
    await settle();
    expect(popouts()).toHaveLength(2);
    const [root, child] = popouts();
    expect(levelOf(root).hasAttribute("inert")).toBe(false);
    expect(levelOf(child).hasAttribute("inert")).toBe(false);

    rowsOf(child)[0].click(); // pick "B": the whole menu closes
    await nextTick(); // the selection's flush: both panels mid-leave
    expect(picked).toEqual(["b"]);
    // Both panels linger for the leave — both levels are inert.
    expect(popouts()).toHaveLength(2);
    expect(levelOf(root).hasAttribute("inert")).toBe(true);
    expect(levelOf(child).hasAttribute("inert")).toBe(true);
    await until(() => popouts().length === 0);
  });
});
