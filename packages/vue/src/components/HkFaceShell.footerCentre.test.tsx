// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App, type Ref } from "vue";

import { HkFaceShell, type HkFaceShellFooterSlot } from "./HkFaceShell";
import { provideActionBar, useActionBar } from "../composables/useActionBar";

/**
 * The footer-centre delivery channel (2026-12-03 ruling): a page-level
 * SUBJECT switcher (a dropdown over the page's own subjects) belongs in the
 * shell footer's centre band, not in a list above the content that re-renders
 * what is below it. The page registers it through
 * `useActionBar().setFooterCenter`; the shell hands it to the footer slot as
 * `centre` — ABSENT when nothing registered, so a face with no switcher
 * mounts no empty wrapper.
 */

const mounts: Array<{ app: App; container: HTMLElement }> = [];

/** The page-level switcher a view registers (the shape under test). */
const Switcher = defineComponent({
  name: "SubjectSwitcher",
  setup() {
    useActionBar().setFooterCenter(() => [
      h("button", { class: "subject-trigger", "aria-label": "Group" }, "Administrators"),
    ]);
    return () => h("div", { class: "page-body" }, "page");
  },
});

/** A host face that owns the bar and renders the shell; the footer slot
 *  reports whether the payload carried a `centre` renderer. */
function harness(options: { show?: Ref<boolean> } = {}) {
  const show = options.show ?? ref(true);
  return defineComponent({
    name: "ShellHarness",
    setup() {
      provideActionBar();
      return () =>
        h(
          HkFaceShell,
          { sidebarWidth: "120px" },
          {
            content: () =>
              show.value ? h(Switcher) : h("div", { class: "page-body" }, "page"),
            footer: (payload: HkFaceShellFooterSlot) => [
              h("span", { class: "footer-left-marker" }, "left"),
              payload.centre
                ? h("div", { class: "footer-centre" }, payload.centre())
                : h("div", { class: "footer-centre-empty" }),
              h("span", { class: "footer-right-marker" }, "right"),
            ],
          },
        );
    },
  });
}

async function flush(): Promise<void> {
  // Two passes: the registering scope's dispose (ref = null) and the
  // shell's repaint are separate effects, and the order Vue schedules them
  // depends on what else is mounted — one tick is a flaky budget.
  await nextTick();
  await nextTick();
}

function mountShell(options: { show?: Ref<boolean> } = {}): HTMLElement {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const View = harness(options);
  const app = createApp({ render: () => h(View) });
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

describe("HkFaceShell footer centre", () => {
  it("hands the footer slot a `centre` renderer when a view registered one", async () => {
    // MUT:footer-centre-not-delivered
    const container = mountShell();
    await flush();
    const centre = container.querySelector(".footer-centre");
    expect(centre).not.toBeNull();
    expect(centre?.querySelector(".subject-trigger")?.textContent).toBe("Administrators");
    // The rest of the band keeps flowing around it.
    expect(container.querySelector(".footer-left-marker")).not.toBeNull();
    expect(container.querySelector(".footer-right-marker")).not.toBeNull();
  });

  it("leaves `centre` ABSENT (no empty wrapper) when nothing registered", async () => {
    // A zero-registration face must not gain a dead centre box: the payload
    // field is absent, mirroring the header's `center` contract.
    // MUT:footer-centre-always-present
    const container = mountShell({ show: ref(false) });
    await flush();
    expect(container.querySelector(".footer-centre-empty")).not.toBeNull();
    expect(container.querySelector(".footer-centre")).toBeNull();
  });

  it("picks up a switcher that registers AFTER the first render (the channel is a live dependency)", async () => {
    // The shell reads `has()` inside its own render, so a registration that
    // arrives later must repaint the footer. Without that read the payload
    // would be frozen at the first (absent) answer — the missing-dependency
    // shape MUT:footer-centre-read-once models.
    // MUT:footer-centre-read-once
    const show = ref(false);
    const container = mountShell({ show });
    await flush();
    expect(container.querySelector(".footer-centre")).toBeNull();
    show.value = true;
    await flush();
    expect(container.querySelector(".footer-centre .subject-trigger")).not.toBeNull();
  });

  it("clears the switcher when the registering view unmounts", async () => {
    // The registration dies with its scope, exactly like the header's
    // slots — a leftover switcher would steer a page that is gone.
    // MUT:footer-centre-dispose-dropped
    const show = ref(true);
    const container = mountShell({ show });
    await flush();
    expect(container.querySelector(".footer-centre .subject-trigger")).not.toBeNull();
    // The switcher's effect scope ends here: the shell (still mounted) must
    // see the bar go empty instead of rendering a stale trigger.
    show.value = false;
    await flush();
    expect(container.querySelector(".footer-centre")).toBeNull();
    expect(container.querySelector(".footer-centre-empty")).not.toBeNull();
  });
});
