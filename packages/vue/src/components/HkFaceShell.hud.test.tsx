// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App, type Component, type Ref } from "vue";

import { HkFaceShell, type HkFaceShellHeaderSlot } from "./HkFaceShell";
import { provideActionBar, useActionBar, useActionBarHud } from "../composables/useActionBar";

/**
 * The hud (left-wing readout) channel, in the shape a FACE uses it: the host
 * provides the bar, the face reads it through `useActionBarHud()` and renders
 * the band INSIDE its own render — the same delivery `HkFaceShell`'s footer
 * centre uses (`HkFaceShell.footerCentre.test.tsx`), so the two channels are
 * pinned against one another.
 *
 * The band here stands in the header slot because the family ships no header
 * with a readout band yet (the admin header has none): what these cases pin is
 * the channel a face consumes a readout through.
 *
 * comment-gate-ok: fixture rationale — no behaviour claim (the claims are the
 * `MUT:`-anchored cases below).
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

/** The readout a mounted surface registers (the shape under test). */
const Readout = defineComponent({
  name: "FpsReadout",
  setup() {
    useActionBar().setHud(() => [h("span", { class: "fps-tag" }, "62 FPS")]);
    return () => h("div", { class: "page-body" }, "page");
  },
});

/**
 * A host face that renders the shell around the pages. It reads the bar its
 * PARENT provided (provide and inject cannot meet inside one setup — the
 * HkAdminShell / HkFaceShell split the family actually ships) and mounts the
 * readout band only when `has()` says one is there.
 *
 * The binding is deliberately a FUNCTION the render body CALLS
 * (`hudHas()`), not a value resolved at setup: a face must re-ask on every
 * pass, and MUT:hud-read-once (caching the first answer) then reds the
 * late-registration case instead of being swallowed by a setup-time read.
 */
function harness(options: { show?: Ref<boolean> } = {}) {
  const show = options.show ?? ref(true);
  return defineComponent({
    name: "HudShellHarness",
    setup() {
      const hud = useActionBarHud();
      return {
        hudHas: () => hud?.has() ?? false,
        hudRender: () => hud?.render() ?? [],
      };
    },
    render() {
      const self = this;
      return h(
        HkFaceShell,
        { sidebarWidth: "120px" },
        {
          // The readout band rides the END of the left wing: `has()` is read
          // inside this render, on every pass.
          header: (_params: HkFaceShellHeaderSlot) => [
            h("span", { class: "header-left-marker" }, "left"),
            self.hudHas()
              ? h("div", { class: "header-hud" }, self.hudRender())
              : h("div", { class: "header-hud-empty" }),
          ],
          content: () =>
            show.value ? h(Readout) : h("div", { class: "page-body" }, "page"),
        },
      );
    },
  });
}

async function flush(): Promise<void> {
  // Two passes: the registering scope's dispose (ref = null) and the face's
  // repaint are separate effects, and the order Vue schedules them depends
  // on what else is mounted — one tick is a flaky budget (the footer-centre
  // suite hit exactly this).
  await nextTick();
  await nextTick();
}

/** The face's PARENT: whoever owns the bar (the admin shell's seat). */
function withBar(inner: () => Component) {
  return defineComponent({
    name: "BarHost",
    setup() {
      provideActionBar();
      return () => h(inner());
    },
  });
}

function mountShell(options: { show?: Ref<boolean> } = {}): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const View = harness(options);
  const app = createApp({ render: () => h(withBar(() => h(View))) });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  document.body.innerHTML = "";
});

describe("HkFaceShell hud channel", () => {
  it("delivers a view's readout to the face's left-wing band", async () => {
    // MUT:hud-not-delivered
    const container = mountShell();
    await flush();
    const band = container.querySelector(".header-hud");
    expect(band).not.toBeNull();
    expect(band?.querySelector(".fps-tag")?.textContent).toBe("62 FPS");
    // The rest of the left wing keeps flowing around it.
    expect(container.querySelector(".header-left-marker")).not.toBeNull();
    // And it sits AFTER the wing's own chrome, not before it.
    const header = container.querySelector(".header-hud")?.parentElement;
    const order = Array.from(header?.children ?? []).map((c) => c.className);
    expect(order.indexOf("header-hud")).toBeGreaterThan(order.indexOf("header-left-marker"));
  });

  it("leaves the band ABSENT (no empty wrapper) when nothing registered", async () => {
    // A face with no readout must not gain a dead band at the end of its
    // left wing: `has()` answers false and the face renders nothing there.
    // MUT:hud-always-present
    const container = mountShell({ show: ref(false) });
    await flush();
    expect(container.querySelector(".header-hud-empty")).not.toBeNull();
    expect(container.querySelector(".header-hud")).toBeNull();
  });

  it("picks up a readout that registers AFTER the first render (the channel is a live dependency)", async () => {
    // The shell's footer-centre case, applied to the hud: `has()` is read
    // inside the face's render, so a registration arriving later must
    // repaint the band. Caching the first (absent) answer freezes the band
    // out of the tree forever — MUT:hud-read-once models that.
    // MUT:hud-read-once
    const show = ref(false);
    const container = mountShell({ show });
    // Settle the FIRST render completely before anything registers, so the
    // band's absent answer is a committed observation, not a transient.
    await flush();
    expect(container.querySelector(".header-hud")).toBeNull();
    show.value = true;
    await flush();
    expect(container.querySelector(".header-hud .fps-tag")).not.toBeNull();
  });

  it("clears the readout when the registering view unmounts", async () => {
    // The registration dies with its scope, exactly like the footer
    // switcher — a leftover FPS tag would report a scene that is gone.
    // MUT:hud-dispose-dropped
    const show = ref(true);
    const container = mountShell({ show });
    await flush();
    expect(container.querySelector(".header-hud .fps-tag")).not.toBeNull();
    show.value = false;
    await flush();
    expect(container.querySelector(".header-hud")).toBeNull();
    expect(container.querySelector(".header-hud-empty")).not.toBeNull();
  });

  it("keeps a bare shell's face band out of the tree when NO bar is provided above", async () => {
    // The channel reports itself ABSENT without a provider, so a face that
    // reads it keeps its band out instead of mounting an empty one — the
    // shell carries no action-bar provider of its own.
    // MUT:hud-channel-without-provider
    const container = document.createElement("div");
    document.body.appendChild(container);
    const Bare = defineComponent({
      name: "BareFace",
      setup() {
        // No bar is provided above this face — the channel is `undefined`.
        const hud = useActionBarHud();
        return () =>
          h(HkFaceShell, { sidebarWidth: "120px" }, {
            header: (_params: HkFaceShellHeaderSlot) => [
              hud ? h("div", { class: "header-hud-channel" }) : h("div", { class: "header-hud-absent" }),
            ],
            content: () => h("div", { class: "page-body" }, "page"),
          });
      },
    });
    const app = createApp({ render: () => h(Bare) });
    app.mount(container);
    mounts.push({ app, container });
    await flush();
    expect(container.querySelector(".header-hud-absent")).not.toBeNull();
    expect(container.querySelector(".header-hud-channel")).toBeNull();
  });
});
