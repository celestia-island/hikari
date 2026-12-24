import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App } from "vue";

import HkDiffViewer, { type DiffAnnotation, type DiffLineClick } from "./HkDiffViewer";
// The barrel must carry both types too: a consumer imports them from the package root.
import { type DiffAnnotation as BarrelDiffAnnotation, type DiffLineClick as BarrelDiffLineClick } from "../index";

/**
 * HkDiffViewer — the line-annotation gutter. A consumer marks lines with a
 * keyed record (`new:<line>` / `old:<line>`), the viewer draws a passive
 * badge beside that side's number and reports the activation as
 * `line-click`; it never learns what an annotation is. Without the prop the
 * rows are byte for byte what the viewer always rendered.
 */

const apps: App[] = [];
afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

function mount(props: Record<string, unknown>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const Root = defineComponent({
    setup() {
      return () => h(HkDiffViewer, props as never);
    },
  });
  const app = createApp(Root);
  app.mount(container);
  apps.push(app);
  return container;
}

/** The shared fixture: a 9-line leading gap, one mixed hunk, a 5-line trailing gap. */
const DIFF = [
  "--- a/a.toml",
  "+++ b/a.toml",
  "@@ -10,4 +10,5 @@",
  " ctx-a",
  "-old",
  "+new-1",
  "+new-2",
  " ctx-b",
  " ctx-c",
  "",
].join("\n");

const tick = () => new Promise((r) => setTimeout(r, 0));
const rows = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(".hk-diff-viewer__line")];
const badges = (root: HTMLElement) => [...root.querySelectorAll<HTMLButtonElement>(".hk-diff-viewer__anno")];

const EN_LABEL = {
  new: (line: number, count: number) => `Annotations on new-side line ${line}: ${count}`,
  old: (line: number, count: number) => `Annotations on old-side line ${line}: ${count}`,
};

describe("HkDiffViewer line annotations", () => {
  it("draws a badge beside the annotated side's number, the count as its label", async () => {
    const annotations: Record<string, DiffAnnotation> = {
      "new:11": { count: 3 },
      "old:11": { count: 1 },
      "old:10": { count: 1, tone: "attention" },
      "new:10": { count: 2 },
    };
    const root = mount({ diff: DIFF, totalLines: 19, annotations });
    await nextTick();
    expect(badges(root)).toHaveLength(4);
    const [, deletion, addition] = rows(root);
    // The addition carries new 11: the digit shows, the label names the
    // count and the side, the tone defaults to info, the row says which side.
    const addBadge = addition.querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!;
    expect(addBadge.textContent).toBe("3");
    expect(addBadge.getAttribute("aria-label")).toBe(EN_LABEL.new(11, 3));
    expect(addBadge.dataset.side).toBe("new");
    expect(addBadge.dataset.tone).toBe("info");
    expect(addition.getAttribute("data-annotated")).toBe("new");
    // The deletion carries old 11: a count of 1 is a dot — no digit in the
    // body, the label still says one.
    const delBadge = deletion.querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!;
    expect(delBadge.textContent).toBe("");
    expect(delBadge.getAttribute("aria-label")).toBe(EN_LABEL.old(11, 1));
    expect(deletion.getAttribute("data-annotated")).toBe("old");
    // Both sides of ctx-a are marked: one badge inside each number cell.
    const [context] = rows(root);
    expect(context.getAttribute("data-annotated")).toBe("both");
    const cells = context.querySelectorAll(".hk-diff-viewer__no");
    const oldBadge = cells[0].querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!;
    const newBadge = cells[1].querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!;
    expect(oldBadge.dataset.side).toBe("old");
    expect(oldBadge.dataset.tone).toBe("attention");
    expect(oldBadge.textContent).toBe("");
    expect(newBadge.dataset.side).toBe("new");
    expect(newBadge.textContent).toBe("2");
    expect(newBadge.getAttribute("aria-label")).toBe(EN_LABEL.new(10, 2));
    // The numbers still render in front of their badges.
    expect(cells[0].textContent?.startsWith("10")).toBe(true);
    expect(cells[1].textContent?.startsWith("10")).toBe(true);
    // Unannotated rows carry neither attribute nor badge.
    const [, , , secondAddition] = rows(root);
    expect(secondAddition.hasAttribute("data-annotated")).toBe(false);
    expect(secondAddition.querySelector(".hk-diff-viewer__anno")).toBeNull();
  });

  it("draws nothing for a line the current diff does not render, or for a side without a number", async () => {
    // 99 is past the end of the file; 5 and 17 exist but sit inside the
    // collapsed leading (1..9) and trailing (15..19) gaps.
    const root = mount({
      diff: DIFF,
      totalLines: 19,
      annotations: { "new:99": { count: 2 }, "old:99": { count: 1 }, "new:5": { count: 1 }, "old:17": { count: 1 } },
    });
    await nextTick();
    expect(badges(root)).toHaveLength(0);
    expect(root.querySelector("[data-annotated]")).toBeNull();
    // `old:12` only lands on ctx-b (old 12 / new 13): the additions have no
    // old number, so the same key cannot touch them.
    const other = mount({ diff: DIFF, totalLines: 19, annotations: { "old:12": { count: 1 } } });
    await nextTick();
    expect(badges(other)).toHaveLength(1);
    const marked = other.querySelector(".hk-diff-viewer__anno")!.closest(".hk-diff-viewer__line")!;
    expect(marked.getAttribute("data-kind")).toBe("context");
    expect(marked.getAttribute("data-annotated")).toBe("old");
    expect(marked.textContent).toContain("ctx-b");
  });

  it("hides a folded hunk's badges and draws them again on expand", async () => {
    const root = mount({ diff: DIFF, totalLines: 19, annotations: { "new:12": { count: 1 } } });
    await nextTick();
    expect(badges(root)).toHaveLength(1);
    (root.querySelector(".hk-diff-viewer__hunk-head") as HTMLButtonElement).click();
    await nextTick();
    expect(rows(root)).toHaveLength(0);
    expect(badges(root)).toHaveLength(0);
    (root.querySelector(".hk-diff-viewer__hunk-head") as HTMLButtonElement).click();
    await nextTick();
    expect(badges(root)).toHaveLength(1);
    expect(badges(root)[0].getAttribute("aria-label")).toBe(EN_LABEL.new(12, 1));
  });

  it("reveals an annotated context line's badge when its gap expands", async () => {
    const loadContext = vi.fn(async (start: number, count: number) =>
      Array.from({ length: count }, (_, i) => `line-${start + i}`),
    );
    const root = mount({
      diff: DIFF,
      totalLines: 19,
      loadContext,
      contextChunk: 3,
      annotations: { "new:17": { count: 2 } },
    });
    await nextTick();
    // Line 17 is inside the trailing gap (15..19): nothing to draw yet.
    expect(badges(root)).toHaveLength(0);
    const trailing = root.querySelectorAll(".hk-diff-viewer__gap")[1] as HTMLButtonElement;
    trailing.click();
    await tick();
    await nextTick();
    expect(loadContext).toHaveBeenCalledWith(15, 3);
    expect(badges(root)).toHaveLength(1);
    const badge = badges(root)[0];
    const row = badge.closest<HTMLElement>(".hk-diff-viewer__line")!;
    expect(row.getAttribute("data-kind")).toBe("context");
    expect(row.getAttribute("data-annotated")).toBe("new");
    expect(row.textContent).toContain("line-17");
    expect(row.querySelectorAll(".hk-diff-viewer__no")[1].textContent?.startsWith("17")).toBe(true);
    expect(badge.dataset.side).toBe("new");
    expect(badge.textContent).toBe("2");
  });

  it("emits line-click once per badge activation and never for the row itself", async () => {
    const clicks: DiffLineClick[] = [];
    const root = mount({
      diff: DIFF,
      totalLines: 19,
      annotations: { "new:11": { count: 1 }, "old:11": { count: 2 } },
      onLineClick: (payload: DiffLineClick) => clicks.push(payload),
    });
    await nextTick();
    const [, deletion, addition] = rows(root);
    addition.querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!.click();
    await nextTick();
    expect(clicks).toEqual([{ side: "new", line: 11 }]);
    deletion.querySelector<HTMLButtonElement>(".hk-diff-viewer__anno")!.click();
    await nextTick();
    expect(clicks).toEqual([{ side: "new", line: 11 }, { side: "old", line: 11 }]);
    // The code, the gutter text and the row are not activations.
    (addition.querySelector(".hk-diff-viewer__code") as HTMLElement).click();
    (addition.querySelector(".hk-diff-viewer__no") as HTMLElement).click();
    addition.click();
    await nextTick();
    expect(clicks).toHaveLength(2);
  });

  it("is a native button: the tag, the type and the label make it a keyboard stop", async () => {
    const root = mount({ diff: DIFF, totalLines: 19, annotations: { "old:11": { count: 4, tone: "attention" } } });
    await nextTick();
    const badge = badges(root)[0];
    expect(badge.tagName).toBe("BUTTON");
    expect(badge.getAttribute("type")).toBe("button");
    expect(badge.hasAttribute("disabled")).toBe(false);
    expect(badge.getAttribute("aria-label")).toBe(EN_LABEL.old(11, 4));
    expect(badge.dataset.tone).toBe("attention");
    // It lives in the gutter cell, never in the code.
    expect(badge.closest(".hk-diff-viewer__no")).not.toBeNull();
    expect(badge.closest(".hk-diff-viewer__code")).toBeNull();
  });

  it("renders exactly the un-annotated rows by default (annotations: null)", async () => {
    const root = mount({ diff: DIFF, totalLines: 19 });
    await nextTick();
    expect(root.querySelector(".hk-diff-viewer__anno")).toBeNull();
    expect(root.querySelector("[data-annotated]")).toBeNull();
    expect(rows(root)).toHaveLength(6);
    // The master row shape, byte for byte: no wrapper, no placeholder, no
    // extra attribute on any row.
    const [context, deletion] = rows(root);
    expect(context.outerHTML).toBe(
      '<div class="hk-diff-viewer__line" data-kind="context"><span class="hk-diff-viewer__no">10</span><span class="hk-diff-viewer__no">10</span><span class="hk-diff-viewer__sign"></span><span class="hk-diff-viewer__code">ctx-a</span></div>',
    );
    expect(deletion.outerHTML).toBe(
      '<div class="hk-diff-viewer__line" data-kind="del"><span class="hk-diff-viewer__no">11</span><span class="hk-diff-viewer__no"></span><span class="hk-diff-viewer__sign">−</span><span class="hk-diff-viewer__code">old</span></div>',
    );
  });

  it("follows later changes of the annotations prop", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const annotations = ref<Record<string, DiffAnnotation> | null>(null);
    const Root = defineComponent({
      setup() {
        return () => h(HkDiffViewer, { diff: DIFF, totalLines: 19, annotations: annotations.value } as never);
      },
    });
    const app = createApp(Root);
    app.mount(container);
    apps.push(app);
    await nextTick();
    expect(badges(container)).toHaveLength(0);
    annotations.value = { "new:13": { count: 1 } };
    await nextTick();
    expect(badges(container)).toHaveLength(1);
    expect(badges(container)[0].getAttribute("aria-label")).toBe(EN_LABEL.new(13, 1));
    annotations.value = null;
    await nextTick();
    expect(badges(container)).toHaveLength(0);
    expect(container.querySelector("[data-annotated]")).toBeNull();
  });

  it("exports the annotation types from the package barrel", () => {
    // MUT: M-EXPORT — removing either type from packages/vue/src/index.ts
    // reds this at type-check (vue-tsc), not at runtime.
    const annotation: BarrelDiffAnnotation = { count: 1, tone: "attention" };
    const click: BarrelDiffLineClick = { side: "new", line: 7 };
    const direct: DiffAnnotation = annotation;
    const directClick: DiffLineClick = click;
    expect([direct, directClick]).toEqual([annotation, click]);
  });
});
