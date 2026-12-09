import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkUserGuide from "./HkUserGuide";
import type { HkUserGuideStep } from "./HkUserGuide";
import { setLocale } from "../i18n/context";
import jaBundle from "../i18n/locales/ja/components.json";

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

const STEPS: HkUserGuideStep[] = [
  { target: "#sidebar", title: "Your sidebar", description: "Every project lives here.", placement: "right" },
  { target: "#toolbar", title: "The toolbar", description: "Create, filter and search.", placement: "bottom" },
  { target: "#footer", title: "The footer", description: "Instance status.", placement: "top" },
];

describe("HkUserGuide", () => {
  it("renders nothing when hidden, and an empty tour is the same DOM", () => {
    // Both halves return the empty vnode: no overlay, no card.
    const hidden = mount(h(HkUserGuide, { steps: STEPS, visible: false }));
    expect(hidden.querySelector(".hk-user-guide-overlay")).toBeNull();
    expect(hidden.querySelector(".hk-user-guide-container")).toBeNull();
    const empty = mount(h(HkUserGuide, { steps: [] }));
    expect(empty.querySelector(".hk-user-guide-overlay")).toBeNull();
    expect(empty.querySelector(".hk-user-guide-container")).toBeNull();
  });

  it("renders the overlay plus the card with the placement class", () => {
    const c = mount(h(HkUserGuide, { steps: STEPS, current: 0 }));
    expect(c.querySelector(".hk-user-guide-overlay")).not.toBeNull();
    const card = c.querySelector(".hk-user-guide-container") as HTMLElement;
    expect(card).not.toBeNull();
    expect(card.className).toBe("hk-user-guide-container hk-user-guide-placement-right");
  });

  it("the host class is appended after the placement class", () => {
    const c = mount(h(HkUserGuide, { steps: STEPS, current: 1, class: "host-guide" }));
    const card = c.querySelector(".hk-user-guide-container") as HTMLElement;
    expect(card.className).toBe(
      "hk-user-guide-container hk-user-guide-placement-bottom host-guide",
    );
  });

  it("paints the current step's title and description", () => {
    const c = mount(h(HkUserGuide, { steps: STEPS, current: 1 }));
    expect((c.querySelector(".hk-user-guide-title") as HTMLElement).textContent).toBe(
      "The toolbar",
    );
    expect(
      (c.querySelector(".hk-user-guide-description") as HTMLElement).textContent,
    ).toBe("Create, filter and search.");
  });

  it("clamps the controlled index into the list", () => {
    const c = mount(h(HkUserGuide, { steps: STEPS, current: 5 }));
    // current: 5 renders the last step ("The footer"), with the Finish label
    // and no trailing chevron.
    expect((c.querySelector(".hk-user-guide-title") as HTMLElement).textContent).toBe(
      "The footer",
    );
    const nav = c.querySelectorAll(".hk-user-guide-navigation button");
    expect(nav).toHaveLength(2); // Back + Finish
    expect((nav[1] as HTMLElement).textContent).toBe("Finish");
    expect(c.querySelector(".hk-user-guide-progress-dot-active")).not.toBeNull();
    // The active dot is the last one.
    const dots = c.querySelectorAll(".hk-user-guide-progress-dot");
    expect(dots).toHaveLength(3);
    expect(dots[2]!.className).toContain("hk-user-guide-progress-dot-active");
  });

  it("a negative or NaN current lands on the first step instead of crashing", () => {
    // Rust's `current` is a `usize`: negative and NaN input is
    // unrepresentable there, and the Vue half maps it to 0 (the usize
    // default) rather than indexing `steps` into undefined.
    for (const bad of [-1, Number.NaN]) {
      const c = mount(h(HkUserGuide, { steps: STEPS, current: bad }));
      expect((c.querySelector(".hk-user-guide-title") as HTMLElement).textContent).toBe(
        "Your sidebar",
      );
      expect(
        (c.querySelector(".hk-user-guide-counter") as HTMLElement).textContent,
      ).toBe("1 / 3");
      // First step: Back is absent, Next is the only nav button.
      expect(c.querySelectorAll(".hk-user-guide-navigation button")).toHaveLength(1);
    }
  });

  it("show_progress adds the counter and the dots; off removes both", () => {
    const on = mount(h(HkUserGuide, { steps: STEPS, current: 0 }));
    expect((on.querySelector(".hk-user-guide-counter") as HTMLElement).textContent).toBe(
      "1 / 3",
    );
    expect(on.querySelectorAll(".hk-user-guide-progress-dot")).toHaveLength(3);
    const off = mount(h(HkUserGuide, { steps: STEPS, current: 0, showProgress: false }));
    expect(off.querySelector(".hk-user-guide-counter")).toBeNull();
    expect(off.querySelector(".hk-user-guide-progress")).toBeNull();
  });

  it("a one-step tour renders no dot row even with show_progress on", () => {
    const c = mount(h(HkUserGuide, { steps: [STEPS[0]!] }));
    expect(c.querySelector(".hk-user-guide-progress")).toBeNull();
  });

  it("skippable renders the Skip button; off removes it", () => {
    const on = mount(h(HkUserGuide, { steps: STEPS, current: 0 }));
    expect(on.querySelector(".hk-user-guide-skip-button")).not.toBeNull();
    const off = mount(h(HkUserGuide, { steps: STEPS, current: 0, skippable: false }));
    expect(off.querySelector(".hk-user-guide-skip-button")).toBeNull();
  });

  it("the Back button only exists past the first step", () => {
    const first = mount(h(HkUserGuide, { steps: STEPS, current: 0 }));
    expect(first.querySelector(".hk-user-guide-navigation button")).not.toBeNull();
    // First step: only the Next button in the navigation row.
    expect(
      first.querySelectorAll(".hk-user-guide-navigation button"),
    ).toHaveLength(1);
    const second = mount(h(HkUserGuide, { steps: STEPS, current: 1 }));
    expect(second.querySelectorAll(".hk-user-guide-navigation button")).toHaveLength(2);
  });

  it("the buttons only call back: next, finish, back and skip", async () => {
    let changed: number[] = [];
    let finished = 0;
    let skipped = 0;
    const mid = mount(
      h(HkUserGuide, {
        steps: STEPS,
        current: 1,
        onStepChange: (step: number) => changed.push(step),
        onSkip: () => {
          skipped += 1;
        },
      }),
    );
    const buttons = mid.querySelectorAll("button");
    // Skip, Back, Next
    (buttons[0] as HTMLButtonElement).click();
    (buttons[1] as HTMLButtonElement).click();
    (buttons[2] as HTMLButtonElement).click();
    await Promise.resolve();
    expect(changed).toEqual([0, 2]);
    expect(skipped).toBe(1);

    const last = mount(
      h(HkUserGuide, {
        steps: STEPS,
        current: 2,
        onFinish: () => {
          finished += 1;
        },
      }),
    );
    const lastButtons = last.querySelectorAll("button");
    // Skip + Finish (no Back on the last step? Back exists; Finish is last)
    (lastButtons[lastButtons.length - 1] as HTMLButtonElement).click();
    await Promise.resolve();
    expect(finished).toBe(1);
  });

  it("the three button labels come from the hikari::userGuide keys", async () => {
    // The labels must come from the locale bundle, not hard-coded literals:
    // under ja each key resolves to the bundle's value, which differs from
    // the English fallback a typo would silently render.
    await setLocale("ja");
    const c = mount(h(HkUserGuide, { steps: STEPS, current: 1 }));
    expect(jaBundle["hikari::userGuide.skip"]).toBeTruthy();
    expect(jaBundle["hikari::userGuide.next"]).toBeTruthy();
    expect(jaBundle["hikari::userGuide.finish"]).toBeTruthy();
    expect(
      (c.querySelector(".hk-user-guide-skip-button") as HTMLElement).textContent,
    ).toBe(jaBundle["hikari::userGuide.skip"]);
    const nav = c.querySelectorAll(".hk-user-guide-navigation button");
    expect((nav[0] as HTMLElement).textContent).toBe(""); // icon-only Back
    expect((nav[1] as HTMLElement).textContent).toBe(jaBundle["hikari::userGuide.next"]);
    const last = mount(h(HkUserGuide, { steps: STEPS, current: 2 }));
    const lastNav = last.querySelectorAll(".hk-user-guide-navigation button");
    expect((lastNav[lastNav.length - 1] as HTMLElement).textContent).toBe(
      jaBundle["hikari::userGuide.finish"],
    );
    // setLocale mutates module-global i18n state — restore the default.
    await setLocale("en");
  });
});
