import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";
import { createApp, defineComponent, h, nextTick, ref } from "vue";

import HkConfirmDialog from "./HkConfirmDialog";

const apps: ReturnType<typeof createApp>[] = [];
const containers: HTMLElement[] = [];

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  for (const el of containers.splice(0)) el.remove();
  document.body.innerHTML = "";
});

async function flush() {
  await nextTick();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

/** Mount an open confirm dialog and record every event it emits. */
function mountDialog(extra: Record<string, unknown> = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  containers.push(container);

  const open = ref(true);
  const events: string[] = [];
  const Host = defineComponent({
    setup() {
      return () =>
        h(HkConfirmDialog, {
          open: open.value,
          title: "Enable emergency lockdown?",
          message: "Every agent tool call is blocked.",
          confirmLabel: "Confirm",
          cancelLabel: "Cancel",
          onConfirm: () => events.push("confirm"),
          onCancel: () => events.push("cancel"),
          "onUpdate:open": (v: boolean) => events.push(`open:${v}`),
          ...extra,
        });
    },
  });
  const app = createApp(Host);
  apps.push(app);
  app.mount(container);
  return { open, events };
}

function actionButtons(): HTMLButtonElement[] {
  return [
    ...document.body.querySelectorAll<HTMLButtonElement>(
      ".hk-confirm-dialog-actions button",
    ),
  ];
}

describe("HkConfirmDialog", () => {
  it("puts the primary action before the dismiss action", async () => {
    mountDialog();
    await flush();

    const buttons = actionButtons();
    expect(buttons.map((b) => b.textContent)).toEqual(["Confirm", "Cancel"]);
    // The first button is the primary one (danger by default), the second the
    // secondary dismiss — desktop message-box ordering.
    expect(buttons[0]!.classList.contains("hk-btn-danger")).toBe(true);
    expect(buttons[1]!.classList.contains("hk-btn-secondary")).toBe(true);
  });

  it("resolves through confirm + update:open on the primary action", async () => {
    const { events } = mountDialog();
    await flush();

    actionButtons()[0]!.click();
    await flush();

    expect(events).toEqual(["confirm", "open:false"]);
  });

  it("resolves through cancel + update:open on the dismiss action", async () => {
    const { events } = mountDialog();
    await flush();

    actionButtons()[1]!.click();
    await flush();

    expect(events).toEqual(["cancel", "open:false"]);
  });

  /** `open` is caller-owned, so relaying the modal's close request as
   *  `update:open` alone left the window on screen and the caller's promise
   *  pending: the operator hit ✕, nothing happened, and an awaiting
   *  `useConfirm()` caller waited until unmount (user report 2026-09-11). */
  it("dismisses as a cancel when the title-bar close button is used", async () => {
    const { events } = mountDialog();
    await flush();

    const close = document.body.querySelector<HTMLButtonElement>(".hk-modal-close");
    expect(close, "title-bar close button renders").toBeTruthy();
    close!.click();
    await flush();

    expect(events).toContain("cancel");
    expect(events).toContain("open:false");
    expect(events).not.toContain("confirm");
  });

  it("dismisses as a cancel when the overlay is clicked", async () => {
    const { events } = mountDialog();
    await flush();

    const overlay = document.body.querySelector<HTMLElement>(".hk-modal-overlay");
    expect(overlay, "overlay renders").toBeTruthy();
    overlay!.click();
    await flush();

    expect(events).toContain("cancel");
    expect(events).toContain("open:false");
  });

  it("dismisses as a cancel on Escape", async () => {
    const { events } = mountDialog();
    await flush();

    const surface = document.body.querySelector<HTMLElement>(".hk-modal-content");
    expect(surface, "dialog surface renders").toBeTruthy();
    surface!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );
    await flush();

    expect(events).toContain("cancel");
    expect(events).toContain("open:false");
    expect(events).not.toContain("confirm");
  });

  // SCSS sizing contract (house pattern, cf. HkAuthCard's spacing pins):
  // the two action buttons are sized by their OWN labels, never stretched to
  // equal shares of the row. A fixed share pressed a long confirm label
  // (「重新生成凭据」 in the edge wizard) against the button's edges while a
  // short dismiss kept its padding — and a longer CANCEL label inverted the
  // same asymmetry.
  describe("SCSS action sizing", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    // BOTH comment forms are stripped. This repo's sheets lean on line
    // comments (see the header of this very sheet), so a block-only stripper
    // left a COMMENTED-OUT RULE in the scan: a SINGLE-LINE
    // `// .hk-confirm-dialog-btn { … }` was read as a real later rule and
    // could fail a pin for a rule that never renders (measured). The
    // per-declaration reads are already safe
    // against a commented-out declaration (their `(?:^|;)` anchor rejects a
    // `//` prefix) — the second pass is load-bearing for `rulesFor`, which is
    // why it stays.
    const scss = readFileSync(join(here, "HkConfirmDialog.scss"), "utf-8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/.*$/gm, "$1");

    /** Every rule body for one selector, in source order — NOT just the
     *  first. CSS resolves same-specificity collisions by source order, so a
     *  later duplicate rule wins the cascade while a first-rule-only read
     *  still sees the good declaration (measured: an appended duplicate
     *  passed). */
    const rulesFor = (selector: string): string[] =>
      [
        ...scss.matchAll(
          new RegExp(
            selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}",
            "g",
          ),
        ),
      ].map((m) => m[1] ?? "");

    /** One property's values inside a rule body (comments already stripped). */
    const declarations = (body: string, property: string): string[] =>
      [
        ...body.matchAll(
          new RegExp("(?:^|;)\\s*" + property + "\\s*:\\s*([^;]+)", "g"),
        ),
      ].map((m) => (m[1] ?? "").trim().toLowerCase());

    /** The declaration that RENDERS — the LAST declaration of that property
     *  across every rule for the selector (a media block that re-states a
     *  later rule wins too, which is exactly the cascade rule being pinned).
     *  Scanning all bodies — not only the last one — is deliberate: the
     *  sheet carries an @media block for the 44px touch target that declares
     *  no flex properties at all, so a last-body-only read would find none. */
    const finalDeclaration = (selector: string, property: string): string => {
      const values = rulesFor(selector).flatMap((body) => declarations(body, property));
      return values.length > 0 ? values[values.length - 1]! : "";
    };

    it("sizes each button by its own label rather than an equal flex share", () => {
      // The shorthand is what the sheet writes; the longhands are the
      // equivalent spelling a later edit could swap in, so both are read.
      const shorthand = finalDeclaration(".hk-confirm-dialog-btn", "flex");
      const grow = finalDeclaration(".hk-confirm-dialog-btn", "flex-grow");
      const shrink = finalDeclaration(".hk-confirm-dialog-btn", "flex-shrink");
      const basis = finalDeclaration(".hk-confirm-dialog-btn", "flex-basis");
      // MUT:confirm-btn-equal-share — restoring flex: 1 1 0 reddens this; a
      // longhand twin AFTER the shorthand is caught by the longhand test below.
      if (shorthand) {
        expect(shorthand.replace(/\s+/g, " ")).toBe("0 1 auto");
      } else {
        expect([grow, shrink, basis].join(" ")).toBe("0 1 auto");
      }
    });

    it("declares no LATER rule that re-takes the equal share", () => {
      // The cascade's last word is what renders; a second rule re-declaring
      // the old share is exactly how the measured mutation slipped through.
      // MUT:confirm-btn-duplicate-rule — appending a later
      // `.hk-confirm-dialog-btn { flex: 1 1 0; }` reddens this.
      for (const body of rulesFor(".hk-confirm-dialog-btn")) {
        const shorthand = declarations(body, "flex").join(" ");
        expect(shorthand).not.toMatch(/1\s+1\s+0/);
      }
    });

    it("lets no longhand override the shorthand's share", () => {
      // A longhand AFTER the shorthand wins the cascade over it (CSS resolves
      // `flex: 0 1 auto; flex-grow: 1;` as grow=1). The shorthand-only read
      // above cannot see that, so every longhand is read on its own and must
      // spell the same content-sized share: grow 0, shrink 1, basis auto.
      // MUT:confirm-btn-longhand-share — appending `flex-grow: 1;` (or
      // `flex-basis: 0`) to the rule reddens this.
      const grow = finalDeclaration(".hk-confirm-dialog-btn", "flex-grow");
      const shrink = finalDeclaration(".hk-confirm-dialog-btn", "flex-shrink");
      const basis = finalDeclaration(".hk-confirm-dialog-btn", "flex-basis");
      if (grow) expect(grow).toBe("0");
      if (shrink) expect(shrink).toBe("1");
      if (basis) expect(basis).toBe("auto");
    });

    it("keeps the shrink ceiling that keeps the label inside the band", () => {
      expect(finalDeclaration(".hk-confirm-dialog-btn", "min-width")).toBe("0");
      expect(finalDeclaration(".hk-confirm-dialog-btn", "max-width")).toBe("100%");
    });

    it("keeps the pair right-aligned in the footer band and wraps on narrow sheets", () => {
      // The house footer convention: a wrapped pair still reads from the
      // inline end, never stretched edge-to-edge.
      expect(finalDeclaration(".hk-confirm-dialog-actions", "justify-content")).toBe("flex-end");
      expect(finalDeclaration(".hk-confirm-dialog-actions", "flex-wrap")).toBe("wrap");
      expect(finalDeclaration(".hk-confirm-dialog-actions", "justify-content")).not.toBe("stretch");
    });
  });

  it("cannot be dismissed while the confirmation is loading", async () => {
    const { events } = mountDialog({ loading: true });
    await flush();

    expect(document.body.querySelector(".hk-modal-close")).toBeNull();
    // Both actions refuse input too, so a half-submitted confirmation cannot
    // be answered twice.
    const buttons = actionButtons();
    expect(buttons.map((b) => b.disabled)).toEqual([true, true]);
    buttons.forEach((b) => b.click());
    const overlay = document.body.querySelector<HTMLElement>(".hk-modal-overlay");
    overlay?.click();
    await flush();

    expect(events).toEqual([]);
  });
});
