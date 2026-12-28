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
});
