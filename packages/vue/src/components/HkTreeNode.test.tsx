import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";

import HkTreeNode from "./HkTreeNode";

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

const LEAF = { key: "leaf-1", label: "Leaf", children: null, disabled: false };
const PARENT = {
  key: "parent-1",
  label: "Parent",
  children: [{ key: "child-1", label: "Child", children: null, disabled: false }],
  disabled: false,
};

describe("HkTreeNode", () => {
  it("renders the li row with the treeitem role and the identity attributes", () => {
    const c = mount(h(HkTreeNode, { nodeKey: "k-1", label: "Root" }));
    const li = c.querySelector("li.hk-tree-node") as HTMLElement;
    expect(li).not.toBeNull();
    expect(li.getAttribute("role")).toBe("treeitem");
    expect(li.getAttribute("data-node-key")).toBe("k-1");
    expect(li.getAttribute("data-level")).toBe("0");
    expect(li.textContent).toContain("Root");
  });

  it("a leaf carries aria-expanded=false and no parent class; a parent carries both", () => {
    const leaf = mount(h(HkTreeNode, { nodeKey: "l", label: "L" }));
    const leafLi = leaf.querySelector("li") as HTMLElement;
    expect(leafLi.getAttribute("aria-expanded")).toBe("false");
    expect(leafLi.className).not.toContain("hk-tree-node-parent");

    const parent = mount(h(HkTreeNode, { nodeKey: "p", label: "P", nodeChildren: [LEAF] }));
    const parentLi = parent.querySelector("li") as HTMLElement;
    expect(parentLi.getAttribute("aria-expanded")).toBe("false");
    expect(parentLi.className).toContain("hk-tree-node-parent");
  });

  it("selected and disabled paint their classes and aria strings", () => {
    const c = mount(
      h(HkTreeNode, { nodeKey: "k", label: "K", selected: true, disabled: true }),
    );
    const li = c.querySelector("li") as HTMLElement;
    expect(li.className).toContain("hk-tree-node-selected");
    expect(li.className).toContain("hk-tree-node-disabled");
    expect(li.getAttribute("aria-selected")).toBe("true");
    expect(li.getAttribute("aria-disabled")).toBe("true");
  });

  it("children render only once opened, and expanded seeds the open state", () => {
    const closed = mount(h(HkTreeNode, { nodeKey: "p", label: "P", nodeChildren: [LEAF] }));
    expect(closed.querySelector("ul.hk-tree-node-children")).toBeNull();

    const open = mount(
      h(HkTreeNode, { nodeKey: "p", label: "P", nodeChildren: [LEAF], expanded: true }),
    );
    const ul = open.querySelector("ul.hk-tree-node-children") as HTMLElement;
    expect(ul).not.toBeNull();
    expect(ul.getAttribute("role")).toBe("group");
    expect(ul.querySelector("li")?.getAttribute("data-node-key")).toBe("leaf-1");
  });

  it("clicking the content row toggles a parent and reports click", async () => {
    let clicks = 0;
    const c = mount(
      h(HkTreeNode, {
        nodeKey: "p",
        label: "P",
        nodeChildren: [LEAF],
        onClick: () => {
          clicks += 1;
        },
      }),
    );
    const content = c.querySelector(".hk-tree-node-content") as HTMLElement;
    content.click();
    await nextTick();
    expect(c.querySelector("ul.hk-tree-node-children")).not.toBeNull();
    expect(clicks).toBe(1);
    // Second press folds it again.
    content.click();
    await nextTick();
    expect(c.querySelector("ul.hk-tree-node-children")).toBeNull();
    expect(clicks).toBe(2);
  });

  it("a disabled row neither toggles nor reports", () => {
    let clicks = 0;
    const c = mount(
      h(HkTreeNode, {
        nodeKey: "p",
        label: "P",
        nodeChildren: [LEAF],
        disabled: true,
        onClick: () => {
          clicks += 1;
        },
      }),
    );
    const content = c.querySelector(".hk-tree-node-content") as HTMLElement;
    expect(content.className).toContain("hi-tree-node-disabled");
    content.click();
    expect(c.querySelector("ul.hk-tree-node-children")).toBeNull();
    expect(clicks).toBe(0);
    // The disabled arrow is a placeholder span, not a chevron.
    expect(c.querySelector(".hk-tree-node-arrow")).toBeNull();
    expect(c.querySelector(".hk-tree-node-arrow-placeholder")).not.toBeNull();
  });

  it("the arrow toggles without reporting the content click", async () => {
    let clicks = 0;
    const c = mount(
      h(HkTreeNode, {
        nodeKey: "p",
        label: "P",
        nodeChildren: [LEAF],
        onClick: () => {
          clicks += 1;
        },
      }),
    );
    const arrow = c.querySelector(".hk-tree-node-arrow") as HTMLElement;
    arrow.click();
    await nextTick();
    expect(c.querySelector("ul.hk-tree-node-children")).not.toBeNull();
    expect(clicks).toBe(0);
  });

  it("the icon prop renders inside the icon span; no span without it", () => {
    const Icon = defineComponent(() => () => h("em", "I"));
    const withIcon = mount(
      h(HkTreeNode, { nodeKey: "k", label: "K", icon: Icon }),
      );
    expect(withIcon.querySelector(".hk-tree-node-icon em")).not.toBeNull();

    const plain = mount(h(HkTreeNode, { nodeKey: "k", label: "K" }));
    expect(plain.querySelector(".hk-tree-node-icon")).toBeNull();
  });

  it("the recursion drops icon, selected and the click report from child rows", () => {
    let clicks = 0;
    const Icon = defineComponent(() => () => h("em", "I"));
    const c = mount(
      h(HkTreeNode, {
        nodeKey: "p",
        label: "P",
        icon: Icon,
        selected: true,
        nodeChildren: [LEAF],
        expanded: true,
        onClick: () => {
          clicks += 1;
        },
      }),
    );
    const child = c.querySelector("ul li") as HTMLElement;
    expect(child.className).not.toContain("hk-tree-node-selected");
    expect(child.querySelector(".hk-tree-node-icon")).toBeNull();
    (child.querySelector(".hk-tree-node-content") as HTMLElement).click();
    expect(clicks).toBe(0);
  });

  it("indents the content row 24px per level and appends class to li and content", () => {
    const c = mount(
      h(HkTreeNode, { nodeKey: "k", label: "K", level: 2, class: "host-row" }),
    );
    const content = c.querySelector(".hk-tree-node-content") as HTMLElement;
    expect(content.style.paddingLeft).toBe("48px");
    const li = c.querySelector("li") as HTMLElement;
    expect(li.className).toContain("host-row");
    expect(content.className).toContain("host-row");
  });
});
