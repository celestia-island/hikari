import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, h } from "vue";

import { HkAuthCard } from "./HkAuthCard";
import { fakeAs } from "../test-utils/fakes";

/** Injectable ResizeObserver: captures the callback so tests can fire
 *  content changes deterministically (happy-dom's own RO never fires —
 *  there is no layout engine). Same harness as useSizeMorph.test.ts. */
class FakeResizeObserver implements ResizeObserver {
  static instances: FakeResizeObserver[] = [];
  callback: () => void;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: (...args: never[]) => void) {
    this.callback = callback;
    FakeResizeObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.observed.push(el);
  }
  unobserve(): void {}
  disconnect(): void {
    this.disconnected = true;
  }
}

const originalRO = globalThis.ResizeObserver;

/** The prototype that actually defines `offsetHeight` in this DOM
 *  implementation, so the stub below is portable across environments. */
function offsetHeightOwner(): object {
  let proto = Object.getPrototypeOf(document.createElement("div")) as object | null;
  while (proto) {
    if (Object.getOwnPropertyDescriptor(proto, "offsetHeight")) return proto;
    proto = Object.getPrototypeOf(proto);
  }
  return HTMLElement.prototype;
}

const originalOffsetHeight = Object.getOwnPropertyDescriptor(
  offsetHeightOwner(),
  "offsetHeight",
);

/** Natural height every element reports for `offsetHeight` in tests. */
let naturalHeight = 0;

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(node: ReturnType<typeof h>) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => node });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

function cardOf(c: HTMLElement) {
  return c.querySelector<HTMLElement>(".s-auth-card")!;
}

function wrapperOf(c: HTMLElement) {
  return c.querySelector<HTMLElement>(".s-auth-card-height")!;
}

function fireTransitionEnd(el: HTMLElement, propertyName: string) {
  const event = new Event("transitionend", { bubbles: true });
  Object.defineProperty(event, "propertyName", { value: propertyName });
  el.dispatchEvent(event);
}

beforeEach(() => {
  FakeResizeObserver.instances = [];
  naturalHeight = 140;
  globalThis.ResizeObserver = FakeResizeObserver;
  Object.defineProperty(offsetHeightOwner(), "offsetHeight", {
    configurable: true,
    get: () => naturalHeight,
  });
});

afterEach(() => {
  globalThis.ResizeObserver = originalRO;
  if (originalOffsetHeight) {
    Object.defineProperty(offsetHeightOwner(), "offsetHeight", originalOffsetHeight);
  } else {
    delete (offsetHeightOwner() as { offsetHeight?: number }).offsetHeight;
  }
  vi.restoreAllMocks();
  vi.useRealTimers();
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

describe("HkAuthCard", () => {
  it("renders title, subtitle and every slot inside the unchanged card shell", () => {
    const c = mount(
      h(HkAuthCard, { title: "Sign in", subtitle: "Welcome back" }, {
        default: () => h("input", { name: "probe-field" }),
        footer: () => h("div", { class: "probe-footer" }, "footer"),
      }),
    );
    // The measuring wrapper is present and the card is still `.s-auth-card`.
    const wrapper = wrapperOf(c);
    const card = cardOf(c);
    expect(wrapper).toBeTruthy();
    expect(card).toBeTruthy();
    expect(c.querySelector(".s-auth-title")?.textContent).toBe("Sign in");
    expect(c.querySelector(".s-auth-subtitle")?.textContent).toBe("Welcome back");
    expect(card.querySelector(".s-auth-form input[name='probe-field']")).toBeTruthy();
    expect(card.querySelector(".s-auth-footer .probe-footer")).toBeTruthy();
    // The retired methods block stays gone (2026-11-26 grammar: method
    // choice lives in the flow's segment group, never under a form).
    // MUT:authcard-methods-slot-return (re-adding the methods slot
    // renders the band again and this goes red).
    expect(card.querySelector(".s-auth-methods")).toBeNull();
    // The wrapper is transparent to descendant styling: the header, form
    // and footer blocks all remain children of `.s-auth-card`.
    expect(wrapper.querySelector(".s-auth-card")).toBe(card);
  });

  it("seeds the wrapper height from the card on mount without animating", () => {
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);
    expect(wrapper.style.height).toBe("140px");
    // Seeding must not animate: the measuring class is absent on first paint.
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
    // The observer watches the card element itself, not the wrapper.
    expect(FakeResizeObserver.instances).toHaveLength(1);
    expect(FakeResizeObserver.instances[0]!.observed).toEqual([cardOf(c)]);
  });

  it("animates growth through the measuring class and releases it on the backstop timer", () => {
    vi.useFakeTimers();
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);
    expect(wrapper.style.height).toBe("140px");

    naturalHeight = 240;
    FakeResizeObserver.instances[0]!.callback();
    expect(wrapper.style.height).toBe("240px");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);

    vi.advanceTimersByTime(449);
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
  });

  it("releases the measuring class when the height transition finishes", () => {
    naturalHeight = 100;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);

    naturalHeight = 180;
    FakeResizeObserver.instances[0]!.callback();
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);

    // An unrelated property finishing its transition must not release.
    fireTransitionEnd(wrapper, "color");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);

    fireTransitionEnd(wrapper, "height");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
  });

  it("ignores height transitionsend events bubbling up from descendant content", () => {
    naturalHeight = 100;
    const c = mount(
      h(HkAuthCard, { title: "T" }, { default: () => h("div", { class: "probe-anim" }) }),
    );
    const wrapper = wrapperOf(c);
    const child = c.querySelector<HTMLElement>(".probe-anim")!;

    naturalHeight = 180;
    FakeResizeObserver.instances[0]!.callback();
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);

    // A descendant slot element's own height transition bubbling up must
    // NOT release the clip — it did not open this measuring window.
    fireTransitionEnd(child, "height");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(true);

    // Only the wrapper's own height transition may end it.
    fireTransitionEnd(wrapper, "height");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
  });

  it("snaps unclipped under prefers-reduced-motion without arming the backstop", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockReturnValue(fakeAs<MediaQueryList>({ matches: true }));
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);

    naturalHeight = 240;
    FakeResizeObserver.instances[0]!.callback();
    // Height still tracks the content…
    expect(wrapper.style.height).toBe("240px");
    // …but with the transition disabled there is nothing to animate, so
    // no measuring window opens: no clip, no pending backstop timer.
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("ignores observer firings that move the height by less than a pixel", () => {
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);

    naturalHeight = 140.6;
    FakeResizeObserver.instances[0]!.callback();
    expect(wrapper.style.height).toBe("140px");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
  });

  it("with smoothHeight=false renders the wrapper but installs no measuring", () => {
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T", smoothHeight: false }));
    const wrapper = wrapperOf(c);
    // The wrapper still exists (stable DOM shape for consumers) but is
    // completely unmanaged: no explicit height and no observer.
    expect(wrapper).toBeTruthy();
    expect(wrapper.style.height).toBe("");
    expect(FakeResizeObserver.instances).toHaveLength(0);
  });

  it("degrades to an unmanaged wrapper when ResizeObserver is unavailable", () => {
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = undefined;
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const wrapper = wrapperOf(c);
    expect(wrapper).toBeTruthy();
    expect(wrapper.style.height).toBe("");
    expect(wrapper.classList.contains("s-auth-card--measuring")).toBe(false);
  });

  it("disconnects the observer and clears the backstop on unmount", () => {
    vi.useFakeTimers();
    naturalHeight = 140;
    const c = mount(h(HkAuthCard, { title: "T" }));
    const ro = FakeResizeObserver.instances[0]!;

    naturalHeight = 200;
    ro.callback();
    expect(wrapperOf(c).classList.contains("s-auth-card--measuring")).toBe(true);

    // Pop the entry so the shared afterEach does not unmount it twice.
    const entry = mounts.pop()!;
    entry.app.unmount();
    expect(ro.disconnected).toBe(true);
    // The pending backstop timer was cleared on unmount: nothing is left
    // scheduled (a leaked timer here would also fire releaseClip on a
    // dead element).
    expect(vi.getTimerCount()).toBe(0);
  });
});

// SCSS spacing contract (house pattern, cf. HkButton icon-only SCSS
// contract): the vertical rhythm of the card's blocks is asserted on the
// sheet text (comment-gate-ok: sheet-text pins, no runtime behaviour in
// this describe). Block comments are stripped first so a commented-out
// declaration cannot satisfy the guard.
describe("HkAuthCard SCSS spacing contract", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const scss = readFileSync(join(here, "../styles/admin-tokens.scss"), "utf-8")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  it("keeps the methods block retired from the sheet (2026-11-26 grammar)", () => {
    // The alternative-methods block is GONE: no rule may style
    // `.s-auth-methods` again (method choice lives in the flow's segment
    // group, never under a form).
    // MUT:authcard-methods-rule-return (re-adding the rule brings the
    // banned block's spacing back and this goes red).
    expect(scss).not.toMatch(/\.s-auth-methods\s*{/);
    expect(scss).not.toMatch(/\.s-auth-form:has\(\+ \.s-auth-methods\)/);
  });

  it("guards a direct-child button against the container's column flex", () => {
    // MUT:auth-form-btn-column — deleting the guard rule reddens this.
    // 2026-12-03 ayane report: a registration card placed the HkButton
    // directly under .s-auth-form; the container's flex-column stacked
    // the loading ring above the label. The button keeps its OWN row.
    const rule = /\.s-auth-form > \.hk-btn \{([^}]*)\}/.exec(scss)?.[1] ?? "";
    expect(rule).toContain("display: inline-flex");
    expect(rule).not.toContain("flex-direction: column");
  });

  it("keeps the form's collapsed bottom padding feeding the footer band (sibling pin)", () => {
    // The form→footer distance is composed (8px form padding-bottom via
    // :has + the footer's own margin); losing the collapse would swap in
    // the form's default 32px bottom padding instead.
    const rule = scss.match(/\.s-auth-form:has\(\+ \.s-auth-footer\)\s*{[^}]*}/)?.[0] ?? "";
    expect(rule, ":has(+ …) sibling collapse rule must exist").toBeTruthy();
    expect(rule).toContain("padding-bottom: var(--space-8, 0.5rem)");

    // The DOM half — the card's footer IS a direct sibling of the form, so
    // this is the arm that fires for every card-shaped surface (HkLoginFlow's
    // swapped body needs the DESCENDANT arm; see HkLoginFlow.test.tsx).
    // MUT:authcard-footer-shape-drift (nesting the footer inside the form,
    // or emitting it before it, flips both assertions below).
    const c = mount(
      h(HkAuthCard, { title: "T" }, {
        default: () => h("input", { class: "probe-field" }),
        footer: () => h("div", { class: "probe-footer" }, "row"),
      }),
    );
    const form = c.querySelector(".s-auth-form");
    const footer = c.querySelector(".s-auth-footer");
    expect(form).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(footer!.previousElementSibling).toBe(form);
    expect(form!.contains(footer)).toBe(false);
  });
});

