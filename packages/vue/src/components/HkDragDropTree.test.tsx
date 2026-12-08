import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";

import HkDragDropTree, {
  DRAG_ARM_PX,
  dragDropMoves,
  dragLeaveAction,
  dragPressArmed,
  type DropEvent,
} from "./HkDragDropTree";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

const DATA = [
  {
    itemKey: "alpha",
    title: "Alpha",
    nodeChildren: [{ itemKey: "beta", title: "Beta", nodeChildren: [], disabled: false }],
    disabled: false,
  },
  { itemKey: "gamma", title: "Gamma", nodeChildren: [], disabled: false },
];

interface Row {
  el: HTMLElement;
  key: string;
}

function rows(c: Element): Row[] {
  return [...c.querySelectorAll(".hk-drag-node")].map((el) => ({
    el: el as HTMLElement,
    key: (el as HTMLElement).querySelector(".hk-node-content")?.textContent ?? "",
  }));
}

function mouse(type: string, el: HTMLElement, init: MouseEventInit = {}) {
  // mouseenter/mouseleave do not bubble in a real DOM — dispatching them
  // bubbling would fire the ancestor rows' own enter handlers and the
  // gesture state would not match a real pointer walk.
  const bubbles = type !== "mouseenter" && type !== "mouseleave";
  el.dispatchEvent(new MouseEvent(type, { bubbles, cancelable: true, ...init }));
}

/** The full pointer walk that arms and commits a drag from `from` to `to`. */
async function dragTo(from: Row, to: Row, dx = 12, dy = 0) {
  mouse("mousedown", from.el, { clientX: 100, clientY: 100, button: 0 });
  mouse("mousemove", from.el, { clientX: 100 + dx, clientY: 100 + dy, button: 0 });
  mouse("mouseenter", to.el, { clientX: 100 + dx, clientY: 100 + dy, buttons: 1 });
  mouse("mouseup", to.el, { clientX: 100 + dx, clientY: 100 + dy, button: 0 });
  await nextTick();
}

describe("HkDragDropTree gesture rules (pure helpers)", () => {
  it("the arm threshold matches the canonical arm px", () => {
    expect(DRAG_ARM_PX).toBe(5);
    expect(dragPressArmed(0, 0, 0, 0)).toBe(false);
    expect(dragPressArmed(0, 0, 0, 5)).toBe(false);
    expect(dragPressArmed(0, 0, 3, 4)).toBe(false);
    expect(dragPressArmed(0, 0, 0, 6)).toBe(true);
    expect(dragPressArmed(0, 0, 4, 4)).toBe(true);
  });

  it("the drop rule rejects from == to", () => {
    expect(dragDropMoves("alpha", "alpha")).toBe(false);
    expect(dragDropMoves("alpha", "beta")).toBe(true);
  });

  it("the leave rule retires a pending press or an untargeted armed drag", () => {
    expect(dragLeaveAction(true, false, null)).toBe("retire");
    expect(dragLeaveAction(false, true, null)).toBe("retire");
    expect(dragLeaveAction(false, true, "beta")).toBe("keep");
    expect(dragLeaveAction(false, false, null)).toBe("keep");
  });
});

describe("HkDragDropTree", () => {
  it("renders the recursive rows with handles and titles, and no draggable attribute", () => {
    const c = mount(h(HkDragDropTree, { data: DATA }));
    const root = c.querySelector(".hk-drag-drop-tree") as HTMLElement;
    expect(root).not.toBeNull();
    const rowEls = rows(c);
    expect(rowEls.map((r) => r.key)).toEqual(["Alpha", "Beta", "Gamma"]);
    expect(c.querySelectorAll(".hk-drag-handle-icon").length).toBe(3);
    expect(root.querySelector("[draggable]")).toBeNull();
    expect(root.innerHTML).not.toContain("draggable");
  });

  it("a press-and-release on the same row is a click: no drop, no ghost", async () => {
    const drops: DropEvent[] = [];
    const c = mount(h(HkDragDropTree, { data: DATA, onDrop: (e) => drops.push(e) }));
    const [alpha] = rows(c);
    mouse("mousedown", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mouseup", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    await nextTick();
    expect(drops).toEqual([]);
    expect(c.querySelector(".hk-drag-ghost")).toBeNull();
    expect(alpha.el.className).not.toContain("hk-drag-node-dragging");
  });

  it("an ARMED release on the source row is still rejected by the commit handler (from == to)", async () => {
    // The second layer, matching the Rust
    // the Rust handler-level pin (a click commits no drop through the handler): the gesture is
    // genuinely armed and `commitDrop` runs with dragged == target, so the
    // from == to gate inside the HANDLER (not just the pure predicate) is
    // what rejects the drop. Deleting that gate must red this test.
    const drops: DropEvent[] = [];
    const c = mount(h(HkDragDropTree, { data: DATA, onDrop: (e) => drops.push(e) }));
    const [alpha] = rows(c);
    mouse("mousedown", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", alpha.el, { clientX: 112, clientY: 100, button: 0 });
    await nextTick();
    // The arm really happened — otherwise the rejection below is trivial.
    expect(alpha.el.className).toContain("hk-drag-node-dragging");
    mouse("mouseup", alpha.el, { clientX: 112, clientY: 100, button: 0 });
    await nextTick();
    expect(drops).toEqual([]);
    // The gesture retires either way: no ghost, no dragging class.
    expect(c.querySelector(".hk-drag-ghost")).toBeNull();
    expect(alpha.el.className).not.toContain("hk-drag-node-dragging");
  });

  it("a row entered with no button held retires an armed drag, and the later release commits nothing", async () => {
    // The `buttons == 0` retirement branch on mouseenter (the Vue mirror of
    // the Rust handler's same branch): a pointer that enters a row with the
    // button already up cannot be mid-drag, so the armed gesture retires
    // instead of highlighting — and a later release has nothing to commit.
    const drops: DropEvent[] = [];
    const c = mount(h(HkDragDropTree, { data: DATA, onDrop: (e) => drops.push(e) }));
    const rowEls = rows(c);
    mouse("mousedown", rowEls[0].el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", rowEls[0].el, { clientX: 112, clientY: 100, button: 0 });
    await nextTick();
    expect(rowEls[0].el.className).toContain("hk-drag-node-dragging");
    mouse("mouseenter", rowEls[1].el, { clientX: 112, clientY: 100, buttons: 0 });
    await nextTick();
    // Retired on entry: the drag is no longer armed.
    expect(rowEls[0].el.className).not.toContain("hk-drag-node-dragging");
    expect(c.querySelector(".hk-drag-ghost")).toBeNull();
    // The stale release after the retirement commits nothing.
    mouse("mouseup", rowEls[1].el, { clientX: 112, clientY: 100, button: 0 });
    await nextTick();
    expect(drops).toEqual([]);
  });

  it("a sub-threshold jitter never arms the ghost", async () => {
    const c = mount(h(HkDragDropTree, { data: DATA }));
    const [alpha] = rows(c);
    mouse("mousedown", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", alpha.el, { clientX: 103, clientY: 104, button: 0 });
    await nextTick();
    expect(c.querySelector(".hk-drag-ghost")).toBeNull();
  });

  it("a release on another row commits DropEvent with position Inside", async () => {
    const drops: DropEvent[] = [];
    const allows: unknown[] = [];
    const c = mount(
      h(HkDragDropTree, {
        data: DATA,
        onDrop: (e) => drops.push(e),
        allowDrop: (t) => allows.push(t),
      }),
    );
    const rowEls = rows(c);
    await dragTo(rowEls[0], rowEls[2]); // alpha -> gamma
    expect(drops).toEqual([
      { draggedKey: "alpha", targetKey: "gamma", position: "Inside" },
    ]);
    expect(allows).toEqual([{ targetKey: "gamma", position: "Inside" }]);
    // The gesture retires after the commit: no ghost, no highlight.
    expect(c.querySelector(".hk-drag-ghost")).toBeNull();
    expect(rowEls[0].el.className).not.toContain("hk-drag-node-dragging");
  });

  it("the ghost and the drop line paint while the drag is in flight", async () => {
    const c = mount(h(HkDragDropTree, { data: DATA }));
    const [alpha, beta] = rows(c);
    mouse("mousedown", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", alpha.el, { clientX: 112, clientY: 100, button: 0 });
    await nextTick();
    expect(alpha.el.className).toContain("hk-drag-node-dragging");
    expect(alpha.el.querySelector(".hk-drag-ghost")).not.toBeNull();
    mouse("mouseenter", beta.el, { clientX: 112, clientY: 100, buttons: 1 });
    await nextTick();
    expect(beta.el.className).toContain("hk-drag-node-drag-over");
    expect(beta.el.querySelector(".hk-drop-line")).not.toBeNull();
    // Retire via the leave edges: the row's own mouseleave clears the
    // highlight first, then the root's leave — with no target left under the
    // pointer — retires the armed drag (the window-pointerup substitute).
    mouse("mouseleave", beta.el);
    const root = c.querySelector(".hk-drag-drop-tree") as HTMLElement;
    root.dispatchEvent(new MouseEvent("mouseleave"));
    await nextTick();
    expect(alpha.el.className).not.toContain("hk-drag-node-dragging");
    expect(beta.el.className).not.toContain("hk-drag-node-drag-over");
  });

  it("allowDrag fires once at arm time with the source key", async () => {
    const drags: Array<[string, boolean]> = [];
    const c = mount(
      h(HkDragDropTree, { data: DATA, allowDrag: (k, ok) => drags.push([k, ok]) }),
    );
    const [alpha] = rows(c);
    mouse("mousedown", alpha.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", alpha.el, { clientX: 103, clientY: 100, button: 0 });
    expect(drags).toEqual([]);
    mouse("mousemove", alpha.el, { clientX: 112, clientY: 100, button: 0 });
    expect(drags).toEqual([["alpha", true]]);
  });

  it("a disabled row neither starts a drag nor paints a handle", async () => {
    const drops: DropEvent[] = [];
    const data = [
      { itemKey: "off", title: "Off", nodeChildren: [], disabled: true },
      { itemKey: "on", title: "On", nodeChildren: [], disabled: false },
    ];
    const c = mount(h(HkDragDropTree, { data, onDrop: (e) => drops.push(e) }));
    const [off, on] = rows(c);
    expect(off.el.className).toContain("hk-drag-node-disabled");
    expect(off.el.querySelector(".hk-drag-handle-icon")).toBeNull();
    mouse("mousedown", off.el, { clientX: 100, clientY: 100, button: 0 });
    mouse("mousemove", off.el, { clientX: 112, clientY: 100, button: 0 });
    mouse("mouseenter", on.el, { clientX: 112, clientY: 100, buttons: 1 });
    mouse("mouseup", on.el, { button: 0 });
    await nextTick();
    expect(drops).toEqual([]);
  });

  it("dropAllowed=false hides the highlight and the drop line but keeps the commit", async () => {
    const drops: DropEvent[] = [];
    const c = mount(
      h(HkDragDropTree, { data: DATA, dropAllowed: false, onDrop: (e) => drops.push(e) }),
    );
    const rowEls = rows(c);
    await dragTo(rowEls[0], rowEls[2]);
    expect(rowEls[2].el.className).not.toContain("hk-drag-node-drag-over");
    expect(rowEls[2].el.querySelector(".hk-drop-line")).toBeNull();
    expect(drops).toHaveLength(1);
  });

  it("a nested row's mouseup commits exactly one drop (no second from the parent)", async () => {
    const drops: DropEvent[] = [];
    const c = mount(h(HkDragDropTree, { data: DATA, onDrop: (e) => drops.push(e) }));
    const [alpha, beta] = rows(c);
    await dragTo(alpha, beta);
    expect(drops).toEqual([{ draggedKey: "alpha", targetKey: "beta", position: "Inside" }]);
  });

  it("the drop indicator never paints: nothing writes a target", () => {
    const c = mount(h(HkDragDropTree, { data: DATA }));
    expect(c.querySelector(".hk-drop-indicator")).toBeNull();
  });

  it("appends the class prop to the root", () => {
    const c = mount(h(HkDragDropTree, { data: DATA, class: "host-ddt" }));
    expect((c.querySelector(".hk-drag-drop-tree") as HTMLElement).className).toBe(
      "hk-drag-drop-tree host-ddt",
    );
  });
});
