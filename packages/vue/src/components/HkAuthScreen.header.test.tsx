import { afterEach, describe, expect, it } from "vitest";
import { createApp, Fragment, h } from "vue";
import HkAuthScreen from "./HkAuthScreen";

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
  // House style (HkAuthHandoff.test.tsx): every mount is torn down, so a
  // failing case cannot leave a live app in document.body for the next one.
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkAuthScreen header slot", () => {
  it("renders the header element when the slot has content", () => {
    const c = mount(h(HkAuthScreen, null, { header: () => h("b", "brand") }));
    expect(c.querySelector(".hk-auth-screen-header")).not.toBeNull();
    expect(c.querySelector(".hk-auth-screen-header b")?.textContent).toBe("brand");
  });

  it("MUT:empty-header-wrapper — a slot returning RAW NULL leaves NO header element", () => {
    // erp's UserShell passes a header slot whose anonymous posture returns
    // `null` (#410) — and vue normalizes that raw null into a length-1
    // `[Comment]` placeholder, which is why the length-only guard survived
    // it (R3 measured `header: () => null` rendering as `<!---->`).
    const c = mount(h(HkAuthScreen, null, { header: () => null }));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("a slot returning an empty ARRAY also leaves no header element", () => {
    const c = mount(h(HkAuthScreen, null, { header: () => [] }));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("a slot returning undefined leaves no header element", () => {
    const c = mount(h(HkAuthScreen, null, { header: () => undefined }));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("no header slot at all leaves no header element either", () => {
    const c = mount(h(HkAuthScreen, null, {}));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("R12's leak family — non-empty arrays of empty content — leave no header element", () => {
    // R12's probes: `[false]`, `[null]`, `[""]` and an empty nested
    // fragment all normalize to length-1 comment placeholders. A
    // length-only guard sees one vnode and renders `<header><!---->`
    // instead of nothing.
    for (const render of [() => [false], () => [null], () => [""], () => h(Fragment, null, [])]) {
      const c = mount(h(HkAuthScreen, null, { header: render }));
      expect(c.querySelector(".hk-auth-screen-header"), String(render)).toBeNull();
    }
  });

  it("a CONTENT-bearing fragment still renders through the filter", () => {
    // The counterpart to the probe above: the filter must not swallow
    // fragments that actually hold vnodes or text.
    const c = mount(h(HkAuthScreen, null, { header: () => h(Fragment, null, [h("b", "kept")]) }));
    expect(c.querySelector(".hk-auth-screen-header b")?.textContent).toBe("kept");
  });

  it("a TEXT-ONLY slot still renders the header element", () => {
    // MUT:header-filter-too-wide — filtering `Text` vnodes as well as the
    // comment placeholder would silently swallow a plain-text header
    // (R10's M6 survived without this pin).
    const c = mount(h(HkAuthScreen, null, { header: () => "plain text" }));
    expect(c.querySelector(".hk-auth-screen-header")).not.toBeNull();
    expect(c.querySelector(".hk-auth-screen-header")?.textContent).toContain("plain text");
  });

  it("a MULTI-vnode slot renders every child", () => {
    // MUT:header-truncated — a `.slice(0, 1)` after the filter would drop
    // the rest silently (R10's M9 survived without this pin).
    const c = mount(
      h(HkAuthScreen, null, { header: () => [h("b", "one"), h("i", "two")] }),
    );
    const header = c.querySelector(".hk-auth-screen-header");
    expect(header?.querySelector("b")?.textContent).toBe("one");
    expect(header?.querySelector("i")?.textContent).toBe("two");
  });

  it("MUT:header-normalization-boundary — a RAW NULL inside a fragment renders no header element and does not crash", () => {
    // Removing normalizeLikeVue from the recursion crashes the whole screen
    // on `null.type` (R13's S0) — this pin is what makes that mutation red.
    const c = mount(
      h(HkAuthScreen, null, {
        header: () => h(Fragment, null, [null, h("b", "kept")]),
      }),
    );
    expect(c.querySelector(".hk-auth-screen-header")).not.toBeNull();
    expect(c.querySelector(".hk-auth-screen-header b")?.textContent).toBe("kept");
  });

  it("MUT:header-fragment-keep — an empty fragment does not survive the filter as content", () => {
    // MUT-I (children != null keeps `[]`) would render an empty wrapper
    // for this shape (R14 measured it surviving).
    const c = mount(h(HkAuthScreen, null, { header: () => h(Fragment, null, []) }));
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("MUT:header-boolean-drop — a VERBATIM false inside a fragment still renders nothing", () => {
    // MUT-J (dropping the boolean branch) leaks `false` as content — but
    // only for a VERBATIM false inside a fragment: fragment children skip
    // vue's boundary normalization. A top-level [false] is normalized to a
    // comment by vue itself and never reaches the boolean branch (R15
    // measured this exact pin shape as a false guard).
    const c = mount(
      h(HkAuthScreen, null, { header: () => h(Fragment, null, [false]) }),
    );
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("MUT:header-fragment-scalar — a scalar fragment children is dropped, not leaked", () => {
    // MUT-I (`!!children` -> `children != null`) is only reachable for a
    // SCALAR `children` — R15 measured this shape as the difference:
    // absent under the real filter, leaked as text under the mutation.
    // (Real JSX cannot produce scalar children.)
    const c = mount(
      h(HkAuthScreen, null, {
        header: () => h(Fragment, null, "" as unknown as string[]),
      }),
    );
    expect(c.querySelector(".hk-auth-screen-header")).toBeNull();
  });

  it("MUT:header-scalar-text — an empty-string child is dropped but non-blank text renders", () => {
    const empty = mount(h(HkAuthScreen, null, { header: () => [""] }));
    expect(empty.querySelector(".hk-auth-screen-header")).toBeNull();
    const filled = mount(h(HkAuthScreen, null, { header: () => ["kept"] }));
    expect(filled.querySelector(".hk-auth-screen-header")).not.toBeNull();
    expect(filled.querySelector(".hk-auth-screen-header")?.textContent).toBe("kept");
  });
});
