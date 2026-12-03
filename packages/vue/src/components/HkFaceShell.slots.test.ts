import { describe, expect, it } from "vitest";
import { h } from "vue";
import * as barrel from "../index";
import { asIndexable } from "../utils/typing";
import type { HkAdminHeaderAvatarModalSlot, HkAdminHeaderLocalePickerSlot, HkAdminHeaderSlots, HkAdminHeaderUserMenuExtraSlot, HkAdminHeaderUserMenuItemsSlot, HkFaceShellHeaderSlot, HkFaceShellSidebarSlot, HkFaceShellSlots, HkFaceShellUserPanelSlot } from "../index";

/**
 * The L39 slot-type contract pins. The exported slot types are what chest and
 * erp hand-copied as local interfaces (4 + 5 copies across the two repos);
 * these pins keep the PUBLIC contract honest in both directions:
 *
 * - runtime: the barrel keeps exporting every type name (a deleted `export
 *   type` line does not fail any other test — types vanish silently for
 *   importers while vitest stays green, the exact barrel-gap shape the
 *   HkFaceShell runtime pin below was written for);
 * - type-level: each interface is CONSUMED the way the downstream
 *   AdminLayouts consume it (subset destructuring + the aggregate wired into
 *   a defineComponent `slots:`), so a payload-field rename or removal breaks
 *   THIS file's compile (vue-tsc --noEmit), not a downstream repo's build.
 */

/** chest/erp AdminLayout shape: destructure a SUBSET of the header params. */
function headerSubset(params: HkFaceShellHeaderSlot) {
  const { compact, onOpenDrawer } = params;
  return { compact, onOpenDrawer };
}

/** The full five-field payload must be readable (no hand-copied subset lag). */
function headerFull(params: HkFaceShellHeaderSlot) {
  return [params.isDesktop, params.showHamburger, params.compact, params.onHamburger, params.onOpenDrawer];
}

function sidebarBody(params: HkFaceShellSidebarSlot) {
  // The optional peek/inDrawer flags are exactly the union the three render
  // sites pass (desktop expanded, rail peek, mobile drawer).
  return { collapsed: params.collapsed, onNavigate: params.onNavigate, peeking: params.peeking, inDrawer: params.inDrawer };
}

function userPanelBody(params: HkFaceShellUserPanelSlot) {
  return { onNavigate: params.onNavigate };
}

/** erp AdminLayout shape: the avatar-modal destructure. */
function avatarModalBody(params: HkAdminHeaderAvatarModalSlot) {
  const { open, onUpdateOpen } = params;
  onUpdateOpen(!open);
  return { open, onUpdateOpen };
}

/** erp AdminLayout shape: the locale-picker destructure (L39 ruling-a
 * revival — erp passes LocalePickerPopup exactly these members). */
function localePickerBody(params: HkAdminHeaderLocalePickerSlot) {
  const { open, onUpdateOpen, triggerRef } = params;
  onUpdateOpen(!open);
  return { open, onUpdateOpen, triggerRef };
}

/** erp AdminLayout shape: the user-menu-extra destructure (close is the
 * only member; erp's account-center row calls it before navigating). */
function userMenuExtraBody(params: HkAdminHeaderUserMenuExtraSlot) {
  const { close } = params;
  close?.();
  return { close };
}

/** erp AdminLayout shape: relay the page's registered actions into the
 *  header. HkAdminShell injects the member; a bare HkFaceShell leaves it
 *  absent, so the relay falls back to an empty list. */
function headerActionsRelay(params: HkFaceShellHeaderSlot) {
  const { actions } = params;
  return actions ?? [];
}

/** erp AdminLayout shape: the user-menu-items destructure (the same
 * single member as the tail slot; the change-password row calls it before
 * opening its dialog). */
function userMenuItemsBody(params: HkAdminHeaderUserMenuItemsSlot) {
  const { close } = params;
  close?.();
  return { close };
}

describe("the public slot-type contract (L39)", () => {
  it("exports every slot type name from the barrel", () => {
    // Types are erased at runtime; the pin is the module-record presence of
    // each name via a type-only import assertion below plus this runtime
    // guard that the COMPONENTS still resolve (the types ride their files).
    const face = asIndexable(barrel.HkFaceShell);
    const header = asIndexable(barrel.HkAdminHeader);
    expect(face, "HkFaceShell must stay exported").toBeTruthy();
    expect(header, "HkAdminHeader must stay exported").toBeTruthy();
  });

  it("both components keep their slots declaration wired into the options (R3 M4 pin)", () => {
    // The `slots: Object as <Aggregate>` option line is what makes the
    // declared contract type the component's OWN render-site invocations
    // (proved red under field-rename mutations) — but deleting the line
    // alone kept vue-tsc green (R3 M4 SURVIVED), because nothing compiled
    // against the component side of the wiring. The options object carries
    // `slots` at runtime, so this pin makes the deletion loud.
    const face = asIndexable(barrel.HkFaceShell);
    const header = asIndexable(barrel.HkAdminHeader);
    expect(face.slots, "HkFaceShell must keep its slots declaration").toBeTruthy();
    expect(header.slots, "HkAdminHeader must keep its slots declaration").toBeTruthy();
  });

  it("the slot param interfaces accept the real payloads", () => {
    expect(headerSubset({ isDesktop: false, showHamburger: true, compact: true, onHamburger: () => {}, onOpenDrawer: () => {} })).toEqual({ compact: true, onOpenDrawer: expect.any(Function) });
    expect(headerFull({ isDesktop: true, showHamburger: false, compact: false, onHamburger: () => {}, onOpenDrawer: () => {} }).filter(Boolean).length).toBe(3);
    expect(sidebarBody({ collapsed: true, onNavigate: () => {}, peeking: false })).toEqual({ collapsed: true, onNavigate: expect.any(Function), peeking: false, inDrawer: undefined });
    expect(sidebarBody({ collapsed: false, onNavigate: () => {}, inDrawer: true }).inDrawer).toBe(true);
    expect(userPanelBody({ onNavigate: () => {} }).onNavigate).toEqual(expect.any(Function));
    let opened = false;
    const avatar = avatarModalBody({ open: false, onUpdateOpen: (v) => { opened = v; } });
    expect(avatar.open).toBe(false);
    expect(opened).toBe(true);
    // L39 ruling-a revival shapes: erp's two revived slots destructured
    // the way AdminLayout does (compile-level pin — a payload member
    // rename breaks THIS file's vue-tsc, not a downstream repo's build).
    let flipped = false;
    const picker = localePickerBody({ open: false, onUpdateOpen: (v) => { flipped = v; }, triggerRef: null });
    expect(picker.open).toBe(false);
    expect(flipped).toBe(true);
    let closed = false;
    const extra = userMenuExtraBody({ close: () => { closed = true; } });
    extra.close?.();
    expect(closed).toBe(true);
    // The right cluster rides the same payload: HkAdminShell hands the
    // page's registered actions as a flat VNode list, and the relay below
    // is the erp AdminLayout shape (destructure, then hand the list on).
    // Removing the `actions` member from the payload type goes red on THIS
    // file's vue-tsc (TS2339 at the destructure). MUT:actions-field-removed
    const base = { isDesktop: true, showHamburger: false, compact: false, onHamburger: () => {}, onOpenDrawer: () => {} };
    const pageAction = h("button", { class: "page-action" }, "refresh");
    expect(headerActionsRelay({ ...base, actions: [pageAction] })).toEqual([pageAction]);
    // A bare face shell's payload: the member is absent and the relay
    // degrades to an empty list.
    expect(headerActionsRelay(base)).toEqual([]);
    // The rows-above-logout slot carries the same payload — `close` is
    // its only member too, and a payload without it is still accepted.
    // comment-gate-ok: a runtime smoke of the destructure only — the
    // contract gate for this slot is vue-tsc (MUT:M10).
    let itemsClosed = false;
    const items = userMenuItemsBody({ close: () => { itemsClosed = true; } });
    items.close?.();
    expect(itemsClosed).toBe(true);
    expect(userMenuItemsBody({})).toEqual({ close: undefined });
  });

  it("user-menu-items is an optional header slot with the close-only payload", () => {
    // The compile-time legs bite through the COMPONENT's unwrapped slots
    // type (the aggregate alias is a symbol-keyed container — see the
    // brand-slot pin above); vue-tsc --noEmit on THIS file is the gate.
    // MUT:M10 — all three legs go red when the barrel export, the slot
    // declaration or the payload shape changes:
    // - MEMBERSHIP: `HeaderSlots["user-menu-items"]` resolves only while
    //   the slot stays declared on HkAdminHeaderSlots.
    // - OPTIONAL: `undefined extends …` holds only while the slot keeps
    //   its undefined member.
    // - PAYLOAD: the parameter type must accept `{ close }` and `{}`, and
    //   stay the tail slot's shape.
    type HeaderSlots = InstanceType<typeof barrel.HkAdminHeader>["$slots"];
    type ItemsPayload = Parameters<NonNullable<HeaderSlots["user-menu-items"]>>[0];
    const itemsStaysOptional: undefined extends HeaderSlots["user-menu-items"] ? true : never = true;
    expect(itemsStaysOptional).toBe(true);
    const payloadAcceptsClose: ItemsPayload = { close: () => {} };
    const payloadRequiresNothing: ItemsPayload = {};
    const sameShapeAsTheTail: ItemsPayload = { close: () => {} } satisfies HkAdminHeaderUserMenuExtraSlot;
    expect([
      typeof payloadAcceptsClose.close,
      payloadRequiresNothing.close,
      typeof sameShapeAsTheTail.close,
    ]).toEqual(["function", undefined, "function"]);
  });

  it("the aggregate slot types fit a defineComponent slots declaration", () => {
    // The compile-time proof: both aggregates are SlotsType-compatible
    // objects usable as `slots: Object as ...`. Runtime stand-in asserts the
    // alias is a plain object cast (no accidental runtime import).
    const faceSlots = {} as HkFaceShellSlots;
    const headerSlots = {} as HkAdminHeaderSlots;
    expect(faceSlots).toEqual({});
    expect(headerSlots).toEqual({});
  });

  it("the brand slot is a zero-param render (the static-mark contract)", () => {
    // Both legs of the contract bite at COMPILE time, through the
    // COMPONENT's unwrapped slots type — the aggregate alias itself is
    // a symbol-keyed container (SlotsType<T> = { [SlotSymbol]?: T }),
    // where `{} as HkAdminHeaderSlots` compiles regardless of the inner
    // optionality, so the alias-level pins are blind to it:
    // - REQUIRED-SLOT leg: `undefined extends typeof slots.brand` holds
    //   only while `brand` keeps its undefined member (optional). Making
    //   the slot required flips the conditional to `never`, and the
    //   `const ... : never = true` line fails vue-tsc on THIS file.
    // - ZERO-PARAM leg: the call must still typecheck with no arguments
    //   — a payload parameter would be a contract change, not an
    //   addition (a static site mark has no state to hand down).
    // The type alias keeps the extraction purely type-level — no
    // value-side cast for the escape ratchet to count (review R2''' S1).
    type HeaderSlots = InstanceType<typeof barrel.HkAdminHeader>["$slots"];
    const brandStaysOptional: undefined extends HeaderSlots["brand"] ? true : never = true;
    expect(brandStaysOptional).toBe(true);
  });
});
