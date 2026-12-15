// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, reactive, ref, type Ref } from "vue";

import HkBoard, { type BoardNodeInput } from "./HkBoard";

/**
 * The board's `snap` option: where a dragged node comes to rest.
 *
 * `gridSnap.test.ts` pins the arithmetic on its own; this file pins the
 * WIRING — that the board's one node landing point reads the option and the
 * grid size, and that every other path keeps the landing it had before.
 *
 * The `MUT:` ids name the rows of the PR's mutation table — each one is a
 * source edit that must turn a NAMED test below red.
 */

/** Pointer event the suite can dispatch (happy-dom has PointerEvent; the id
 *  is passed through the constructor, so the helper needs no cast). */
function pointerEvent(type: string, x: number, y: number): PointerEvent {
  return new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    pointerId: 1,
  });
}

/** A press, a move and a release on a node's shell: the shell's own
 *  `pointerdown` starts the drag, and the move/release bubble to the board
 *  root the same way a real pointer would. */
function drag(shell: HTMLElement, from: [number, number], to: [number, number]): void {
  shell.dispatchEvent(pointerEvent("pointerdown", from[0], from[1]));
  shell.dispatchEvent(pointerEvent("pointermove", to[0], to[1]));
  shell.dispatchEvent(pointerEvent("pointerup", to[0], to[1]));
}

/** Press and move WITHOUT releasing — one drag, several moves. A helper that
 *  presses before every move cannot tell a per-move read of the grid size
 *  from a per-press one: each entry would take a fresh snapshot. */
function press(shell: HTMLElement, at: [number, number]): void {
  shell.dispatchEvent(pointerEvent("pointerdown", at[0], at[1]));
}

/** One more move of the drag already in progress. */
function move(shell: HTMLElement, to: [number, number]): void {
  shell.dispatchEvent(pointerEvent("pointermove", to[0], to[1]));
}

/** Release the drag in progress. */
function release(shell: HTMLElement, at: [number, number]): void {
  shell.dispatchEvent(pointerEvent("pointerup", at[0], at[1]));
}

interface BoardOptions {
  /** Omitted in the default-behaviour case: the prop's own default is under test. */
  snap?: boolean;
  /** A live grid size, so a MID-DRAG change can be dispatched. */
  gridSize?: Ref<number>;
  node?: Partial<BoardNodeInput>;
}

/** Mounts the board the repo's own way (no @vue/test-utils in this package):
 *  a throwaway app on document.body, with reactive nodes so a landing is
 *  visible in the shell's own style. */
function mountBoard(options: BoardOptions = {}) {
  const nodes = reactive<BoardNodeInput[]>([
    { id: "a", x: 0, y: 0, w: 100, h: 60, draggable: true, ...options.node },
  ]);
  const onNodeMove = vi.fn();
  const host = document.createElement("div");
  document.body.appendChild(host);
  const app = createApp(defineComponent({
    setup: () => () => h(HkBoard, {
      nodes,
      onNodeMove,
      // The mount fit animates the camera; these cases are about the landing
      // point, which is world-space and independent of the framing.
      fitOnMount: false,
      ...(options.snap === undefined ? {} : { snap: options.snap }),
      ...(options.gridSize ? { gridSize: options.gridSize.value } : {}),
    }),
  }));
  app.mount(host);
  const shell = document.body.querySelector<HTMLElement>(".hk-board-node");
  if (!shell) throw new Error("the board rendered no node shell to drag");
  return { nodes, onNodeMove, shell, unmount: () => app.unmount() };
}

beforeEach(() => {
  // happy-dom has no pointer capture; the board arms it on every press.
  if (!Element.prototype.setPointerCapture) {
    Object.defineProperty(Element.prototype, "setPointerCapture", { configurable: true, value: () => {} });
  }
});

afterEach(() => {
  document.body.innerHTML = "";
});

describe("HkBoard snap — default behaviour", () => {
  it("keeps the whole-unit landing when snap is left off", () => {
    // MUT:board-snap-off-unchanged — snapping regardless of the flag lands
    // the first move on 24 instead of the 14 / 13 this case asserts.
    const board = mountBoard();
    drag(board.shell, [10, 10], [23.6, 23]);
    expect(board.nodes[0].x).toBe(14);
    expect(board.nodes[0].y).toBe(13);
    board.unmount();
  });
});

describe("HkBoard snap — enabled", () => {
  it("lands the node on the grid lattice and reports the landed point", async () => {
    const board = mountBoard({ snap: true });
    drag(board.shell, [10, 10], [23, 23]);
    await nextTick();
    expect(board.nodes[0].x).toBe(24);
    expect(board.nodes[0].y).toBe(24);
    expect(board.onNodeMove).toHaveBeenLastCalledWith(board.nodes[0], 24, 24);
    expect(board.shell.style.left).toBe("24px");
    expect(board.shell.style.top).toBe("24px");
    board.unmount();
  });

  it("sends a half-cell drag to the greater lattice line", () => {
    const board = mountBoard({ snap: true });
    drag(board.shell, [10, 10], [21, 21]);
    expect(board.nodes[0].x).toBe(0);
    expect(board.nodes[0].y).toBe(0);
    drag(board.shell, [10, 10], [22, 22]);
    expect(board.nodes[0].x).toBe(24);
    expect(board.nodes[0].y).toBe(24);
    board.unmount();
  });

  it("snaps the landing point itself, not the drag delta", () => {
    const board = mountBoard({ snap: true, node: { x: 5, y: 30 } });
    drag(board.shell, [10, 10], [11, 10]);
    expect(board.nodes[0].x).toBe(0);
    expect(board.nodes[0].y).toBe(24);
    board.unmount();
  });

  it("reads the grid size again on every move of one uninterrupted drag", async () => {
    // ONE press, two moves. The second move's pointer delta is 12 world units
    // either way; the 10-unit lattice lands it on 10, while a grid size
    // snapshotted at the press (24) would land it on 24.
    // MUT:board-snap-per-press-size — caching `gridSize` when the drag starts
    // (reading it in `onNodePointerDown` instead of at the landing point)
    // leaves every fresh-drag case above green and reds only this one.
    const gridSize = ref(24);
    const board = mountBoard({ snap: true, gridSize });
    press(board.shell, [10, 10]);
    move(board.shell, [23, 10]);
    expect(board.nodes[0].x).toBe(24);
    gridSize.value = 10;
    await nextTick();
    move(board.shell, [22, 10]);
    expect(board.nodes[0].x).toBe(10);
    release(board.shell, [22, 10]);
    board.unmount();
  });

  it("applies a changed grid size to a later drag", async () => {
    const gridSize = ref(24);
    const board = mountBoard({ snap: true, gridSize });
    drag(board.shell, [10, 10], [23, 23]);
    expect(board.nodes[0].x).toBe(24);
    gridSize.value = 10;
    await nextTick();
    // MUT:board-snap-live-size — a hard-coded 24 in the board keeps this
    // landing on 24 / 24 instead of the 30 / 20 a 10-unit lattice yields.
    drag(board.shell, [10, 10], [14, 10]);
    expect(board.nodes[0].x).toBe(30);
    expect(board.nodes[0].y).toBe(20);
    board.unmount();
  });
});
