import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkTree, { type TreeNode } from "./HkTree";

/**
 * Contract pins for the tree: expansion lives in a local Set seeded by
 * defaultExpandAll, the chevron toggles without selecting, the row
 * always selects (and only toggles when expandOnClick), and the tag
 * / status / size decorations ride data attributes. (Repo test
 * convention: raw createApp + container queries, no @vue/test-utils.)
 */

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

interface Emitted {
  selected: string[];
  toggled: string[];
}

const NODES: TreeNode[] = [
  {
    id: "root",
    label: "Root",
    children: [
      { id: "kid", label: "Kid" },
    ],
  },
  { id: "leaf", label: "Leaf" },
];

function mountTree(props: Record<string, unknown> = {}, track = false) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const emitted: Emitted = { selected: [], toggled: [] };
  const Handler = defineComponent({
    setup() {
      return () =>
        h(HkTree, {
          nodes: NODES,
          onSelect: (n: TreeNode) => {
            if (track) emitted.selected.push(n.id);
          },
          onToggle: (n: TreeNode) => {
            if (track) emitted.toggled.push(n.id);
          },
          ...props,
        } as never);
    },
  });
  const app = createApp(Handler);
  app.mount(container);
  mounts.push({ app, container });
  return { container, emitted };
}

function rows(c: HTMLElement) {
  return [...c.querySelectorAll<HTMLElement>(".hk-tree-row")];
}

function toggleOf(row: HTMLElement) {
  return row.querySelector<HTMLElement>(".hk-tree-toggle")!;
}

function click(el: HTMLElement) {
  el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkTree expansion", () => {
  it("starts collapsed and expands on the chevron", async () => {
    const { container, emitted } = mountTree({}, true);
    await nextTick();
    expect(container.querySelector(".hk-tree-children")).toBeNull();
    const chevron = toggleOf(rows(container)[0]!);
    expect(chevron.getAttribute("data-parent")).toBeDefined();
    expect(chevron.getAttribute("data-open")).toBeNull();

    click(chevron);
    await nextTick();
    expect(container.querySelector(".hk-tree-children")).toBeTruthy();
    expect(chevron.getAttribute("data-open")).toBeDefined();
    expect(emitted.toggled).toEqual(["root"]);
    expect(emitted.selected, "the chevron must not select").toEqual([]);
  });

  it("collapses again on the second chevron click", async () => {
    const { container } = mountTree({});
    await nextTick();
    const chevron = toggleOf(rows(container)[0]!);
    click(chevron);
    await nextTick();
    click(chevron);
    await nextTick();
    expect(container.querySelector(".hk-tree-children")).toBeNull();
  });

  it("renders a leaf marker that never toggles", async () => {
    const { container, emitted } = mountTree({}, true);
    await nextTick();
    const leafToggle = toggleOf(rows(container)[1]!);
    expect(leafToggle.getAttribute("data-parent")).toBeNull();
    expect(leafToggle.querySelector(".hk-tree-leaf")).toBeTruthy();
    click(leafToggle);
    await nextTick();
    expect(emitted.toggled, "a leaf has nothing to toggle").toEqual([]);
  });

  it("seeds every branch open with defaultExpandAll", async () => {
    const { container } = mountTree({ defaultExpandAll: true });
    await nextTick();
    expect(container.querySelector(".hk-tree-children")).toBeTruthy();
    expect(rows(container).length).toBe(3); // root + kid (expanded) + leaf
  });
});

describe("HkTree selection", () => {
  it("always selects on row click and keeps collapse off by default", async () => {
    const { container, emitted } = mountTree({}, true);
    await nextTick();
    click(rows(container)[0]!);
    await nextTick();
    expect(emitted.selected).toEqual(["root"]);
    expect(emitted.toggled, "expandOnClick defaults to false").toEqual([]);
    expect(container.querySelector(".hk-tree-children")).toBeNull();
  });

  it("selects and expands together with expandOnClick", async () => {
    const { container, emitted } = mountTree({ expandOnClick: true }, true);
    await nextTick();
    click(rows(container)[0]!);
    await nextTick();
    expect(emitted.selected).toEqual(["root"]);
    expect(emitted.toggled).toEqual(["root"]);
    expect(container.querySelector(".hk-tree-children")).toBeTruthy();
  });
});

describe("HkTree decoration", () => {
  it("reflects the size prop and indent geometry", async () => {
    const { container } = mountTree({ size: "md", defaultExpandAll: true });
    await nextTick();
    expect(container.querySelector(".hk-tree")?.getAttribute("data-size")).toBe("md");
    const childRow = rows(container)[1]!;
    expect(childRow.closest(".hk-tree-children")?.getAttribute("style")).toContain("--guide-left: 16px");
  });

  it("rides node.status on the row", async () => {
    const { container } = mountTree({
      nodes: [{ id: "s", label: "Alarmed", status: "alarm" }],
    });
    await nextTick();
    expect(rows(container)[0]!.getAttribute("data-status")).toBe("alarm");
  });

  it("renders the tag variants", async () => {
    const { container } = mountTree({
      nodes: [
        { id: "t", label: "Tagged", tag: true },
        { id: "tl", label: "Real", tagLabel: "TAG" },
      ],
    });
    await nextTick();
    const r = rows(container);
    expect(r[0]!.querySelector(".hk-tree-label-tag")?.textContent).toBe("Tagged");
    expect(r[1]!.querySelector(".hk-tree-label-tag")?.textContent).toBe("TAG");
    expect(r[1]!.querySelector(".hk-tree-label")?.textContent).toContain("Real");
  });

  it("lets the row slot take over rendering with depth scope", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const Handler = defineComponent({
      setup() {
        return () =>
          h(HkTree, { nodes: NODES, defaultExpandAll: true } as never, {
            row: ({ node, depth }: { node: TreeNode; depth: number }) =>
              h("span", "custom:" + node.id + "@" + depth),
          });
      },
    });
    const app = createApp(Handler);
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    const texts = rows(container).map((r) => r.textContent);
    expect(texts).toContain("custom:root@0");
    expect(texts).toContain("custom:kid@1");
    expect(texts).toContain("custom:leaf@0");
  });
});
