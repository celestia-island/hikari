import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkModal from "./HkModal";
/**
 * HkModal bodyFill contract tests:
 * - the frame wears data-body-fill exactly while the prop is set (the
 *   compiled-sheet rules keyed on that mark are pinned in
 *   HkModal.styles.test.ts)
 * - the default stays unmarked: a content-sized body is what every other
 *   window expects
 */
const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

async function mountModal(
  props: Record<string, unknown>,
  slots: Record<string, unknown> = {},
): Promise<HTMLElement | null> {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const open = ref(true);
  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkModal, {
          ...props,
          modelValue: open.value,
          "onUpdate:modelValue": (v: boolean) => { open.value = v; },
        }, slots);
    },
  });
  const app = createApp(Wrapper);
  app.mount(container);
  mounts.push({ app, container });
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  return document.querySelector(".hk-modal-content");
}

describe("HkModal bodyFill", () => {
  it("marks the frame while the prop is set", async () => {
    // MUT:body-fill-mark — dropping the attribute (or keying it on another
    // element) reddens this line and leaves every unstyled body scrolling.
    const frame = await mountModal({ bodyFill: true });
    expect(frame?.hasAttribute("data-body-fill")).toBe(true);
  });

  it("leaves the frame unmarked by default", async () => {
    const frame = await mountModal({});
    expect(frame).not.toBeNull();
    expect(frame?.hasAttribute("data-body-fill")).toBe(false);
  });

  it("keeps windowed rows at their own height under a filling body", async () => {
    // `bodyFill` + `windowed`: the row wrappers are flex items inside the
    // filling inner, and a shrinkable wrapper with its 1px minimum would
    // collapse the rows into each other instead of letting the body
    // scroll (review R1 S2). MUT:windowed-rows-flex-none (drop the
    // `flex: 0 0 auto` on the wrapper) reddens this line.
    const container = document.createElement("div");
    document.body.appendChild(container);
    const app = createApp(defineComponent({
      setup() {
        return () =>
          h(HkModal, { title: "Window", modelValue: true, bodyFill: true, windowed: true }, {
            default: () => [h("p", "one"), h("p", "two"), h("p", "three")],
          });
      },
    }));
    app.mount(container);
    mounts.push({ app, container });
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    const rows = [...document.querySelectorAll<HTMLElement>("[data-hk-windowed]")];
    expect(rows.length).toBe(3);
    for (const row of rows) expect(row.style.flex).toBe("0 0 auto");
  });
});
