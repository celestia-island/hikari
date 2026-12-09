// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4),
// directed and reviewed by the lead agent — SySL-1.0 §2.3 disclosure.

import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick } from "vue";
import type { HkAdminHeaderUserMenuItemsSlot } from "../index";
import { HkAdminHeader } from "./HkAdminHeader";

/**
 * END-TO-END pin for `user-menu-items`: the REAL HkAdminHeader over the
 * REAL HkMenu. (HkAdminHeader.test.tsx stubs the menu, which proves the
 * header's splice wiring but not the DOM a host's users get.) The
 * contract sentence is pinned here as rendered: inside
 * `.hk-menu-level[role="menu"]` the host rows are the logout row's
 * immediate predecessors — no wrapper, no divider — and the
 * `user-menu-extra` tail follows logout.
 *
 * (Repo test convention: raw createApp + container queries, no
 * @vue/test-utils dependency.)
 */

const LOCALES = [
  { code: "en", label: "English" },
  { code: "zh-Hans", label: "简体中文" },
];

/** The order pinned on both form factors with the editor mounted:
 *  identity band → built-in rows → host rows → logout → the extra tail. */
const SPLICED_ORDER = [
  "band:head",
  "row:Avatar",
  "row:Language",
  "row:Account",
  "host:Change password",
  "host:Account center",
  "row:Log out",
  "band:foot[Host extra]",
];

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

/** A host row written the way a host writes one for this slot: a native
 *  button in the menu-row grammar, so it inherits the row geometry of the
 *  built-in rows it sits between. */
function hostRow(
  key: string,
  label: string,
  close: (() => void) | undefined,
): ReturnType<typeof h> {
  return h(
    "button",
    { type: "button", class: "hk-menu-row", "data-host": key, onClick: () => close?.() },
    [h("span", { class: "hk-menu-label" }, label)],
  );
}

/** Both host slots at once — the coexistence the order pin needs — and
 *  the avatar editor, so the full row set is on screen. */
const BOTH_SLOTS = (): Record<string, unknown> => ({
  "avatar-modal": () => h("div", { class: "host-avatar-modal" }, "editor"),
  "user-menu-items": ({ close }: HkAdminHeaderUserMenuItemsSlot) => [
    hostRow("change-password", "Change password", close),
    hostRow("account-center", "Account center", close),
  ],
  "user-menu-extra": () =>
    h("button", { type: "button", class: "hk-menu-row", "data-extra": "" }, [
      h("span", { class: "hk-menu-label" }, "Host extra"),
    ]),
});

/** Mount a signed-in header carrying the built-in rows (language, the
 *  frontend link, logout) plus the given slots. NO avatar editor unless a
 *  case asks for one: the identity-without-editor shape is this file's
 *  default because it is the shape the Avatar row leaves behind. */
function mountHeader(slots: Record<string, unknown> = {}, opts: { avatarEditor?: boolean } = {}) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({
    render: () =>
      h(
        HkAdminHeader,
        {
          username: "ada",
          userEmail: "ada@example.test",
          localeOptions: LOCALES,
          goToFrontendLabel: "Account",
          logoutLabel: "Log out",
        } as never,
        {
          ...(opts.avatarEditor
            ? { "avatar-modal": () => h("div", { class: "host-avatar-modal" }, "editor") }
            : {}),
          ...slots,
        } as never,
      ),
  });
  app.mount(container);
  mounts.push({ app, container });
  return container;
}

const avatarButton = (c: HTMLElement) =>
  c.querySelector('button[aria-haspopup]') as HTMLButtonElement | null;

const popouts = () => Array.from(document.querySelectorAll(".hk-select-popout")) as HTMLElement[];
const sheets = () => Array.from(document.querySelectorAll(".hk-select-sheet-panel")) as HTMLElement[];

/** The ROOT level of the open dropdown (desktop popout or mobile sheet). */
function rootLevel(): HTMLElement {
  const surface = popouts()[0] ?? sheets()[0];
  const level = surface?.querySelector('.hk-menu-level[role="menu"]');
  if (!(level instanceof HTMLElement)) throw new Error("the dropdown's root level must be mounted");
  return level;
}

/** One entry per child element of the level, in DOM order: `row:<label>`
 *  for a built-in row, `host:<text>` for a host row, `band:…` for the
 *  identity head and the extra's foot. */
function levelOrder(level: HTMLElement): string[] {
  return Array.from(level.children).map((el) => {
    if (el.classList.contains("hk-menu-slot")) {
      return el.classList.contains("hk-menu-slot--foot")
        ? `band:foot[${el.textContent?.trim()}]`
        : "band:head";
    }
    return el.hasAttribute("data-host") ? `host:${el.textContent?.trim()}` : `row:${el.textContent?.trim()}`;
  });
}

async function click(el: Element | null) {
  el?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

afterEach(async () => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
  // Unmounting restores the panel's back-guard history asynchronously;
  // de-mark the entry in place so the restore is a no-op.
  window.history.replaceState(null, "");
  await new Promise((resolve) => setTimeout(resolve, 0));
  // happy-dom never fires transitionend, so a leaving panel lingers on
  // <body> — strip it or the next test's queries see this test's panel.
  document.body
    .querySelectorAll(".hk-select-popout, .hk-select-sheet-panel, .hk-select-sheet-scrim")
    .forEach((el) => el.remove());
  window.innerWidth = 1024;
});

describe("HkAdminHeader user-menu-items (real menu, end to end)", () => {
  it("seats the host rows as the logout row's immediate predecessors", async () => {
    // MUT:M1 MUT:M2 MUT:M4 MUT:M11: DOM order = Tab order = visual order —
    // every row is a native button, the host rows sit between the frontend
    // row and logout, and the extra tail follows logout.
    const c = mountHeader(BOTH_SLOTS());
    await click(avatarButton(c));
    const level = rootLevel();
    expect(levelOrder(level)).toEqual(SPLICED_ORDER);

    // BARE splice: the logout row's previous sibling IS the last host row —
    // no wrapper, no divider between them.
    const logout = level.querySelector(".hk-menu-row[data-danger]")!;
    expect(logout.previousElementSibling).toBe(level.querySelector('[data-host="account-center"]'));
    expect(level.querySelector("hr, .hk-menu-divider")).toBeNull();
    // The level's only bands are the identity head and the extra's foot;
    // each of the six rows between them is a native button in the shared
    // menu-row grammar (DOM order = Tab order; a host row written in that
    // grammar inherits the built-in rows' geometry).
    const bands = Array.from(level.querySelectorAll(":scope > .hk-menu-slot")).map((el) => el.className);
    expect(bands).toEqual(["hk-menu-slot hk-menu-slot--head", "hk-menu-slot hk-menu-slot--foot"]);
    const between = Array.from(level.children).slice(1, -1);
    expect(between.map((el) => `${el.tagName}.${el.className}`)).toEqual(
      Array(6).fill("BUTTON.hk-menu-row"),
    );

    // MUT:M3: close() from the payload dismisses the REAL dropdown — the
    // trigger collapses and the popout leaves.
    (level.querySelector('[data-host="change-password"]') as HTMLButtonElement).click();
    await nextTick();
    expect(avatarButton(c)!.getAttribute("aria-expanded")).toBe("false");
  });

  it("keeps the same order in the mobile root sheet", async () => {
    // MUT:M1 MUT:M4 MUT:M7 MUT:M11: the same flips as the desktop pin.
    window.innerWidth = 390;
    const c = mountHeader(BOTH_SLOTS());
    await click(avatarButton(c));
    expect(popouts()).toHaveLength(0);
    expect(levelOrder(rootLevel())).toEqual(SPLICED_ORDER);
  });

  it("lists no Avatar row while the host mounts no avatar editor", async () => {
    // The row is listed only when the host mounts an avatar editor:
    // without one (this file's default mount) the root level is the
    // identity band, then the rows the header was given — language, the
    // frontend link, logout — with no Avatar row.
    // MUT:avatar-row-without-editor-e2e — drop the `avatar-modal` guard in
    // the header and an Avatar row joins this list.
    const c = mountHeader();
    await click(avatarButton(c));
    expect(levelOrder(rootLevel())).toEqual(["band:head", "row:Language", "row:Account", "row:Log out"]);
    // …and the host's own rows still ride the menu without an editor.
    const withHostRows = mountHeader({ "user-menu-items": () => hostRow("account", "Account", undefined) });
    await click(avatarButton(withHostRows));
    expect(levelOrder(rootLevel())).toEqual(["band:head", "row:Language", "row:Account", "host:Account", "row:Log out"]);
    expect(rootLevel().querySelector("svg.lucide-camera"), "no editor, no glyph").toBeNull();
  });

  it("renders the built-in rows alone when the editor is mounted and neither host slot is supplied", async () => {
    // NEGATIVE CONTROL for the with-editor shape: identity band, the four
    // built-in rows (the Avatar row among them), nothing else — no
    // `user-menu-items` / `user-menu-extra` node and no band beyond the
    // head. The no-editor shape is the previous case.
    // MUT:M6 MUT:M12: a wrapper on the menu's no-slot path, or a stray node
    // forwarded by a header without the slot, lands in this list.
    const c = mountHeader({}, { avatarEditor: true });
    await click(avatarButton(c));
    const level = rootLevel();
    expect(levelOrder(level)).toEqual([
      "band:head",
      "row:Avatar",
      "row:Language",
      "row:Account",
      "row:Log out",
    ]);
    expect(level.querySelector("[data-host], [data-extra]")).toBeNull();
    expect(level.querySelectorAll(":scope > .hk-menu-slot")).toHaveLength(1);
    // The row carries the editor's glyph. MUT:avatar-row-icon-dropped —
    // remove `icon: Camera` from the header's row and this pin reddens.
    expect(level.querySelector(".hk-menu-item-icon svg.lucide-camera"), "the Avatar row's glyph").toBeTruthy();
  });
});
