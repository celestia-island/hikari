import HkDivider from "../components/HkDivider";
import HkEmergencyIcon from "../components/HkEmergencyIcon";
import HkEmptyState from "../components/HkEmptyState";
import HkSkeleton from "../components/HkSkeleton";
import HkSplash from "../components/HkSplash";
import { registerThemeDecorBuiltin, type ThemeDecorSlot } from "./themeDecor";

/**
 * Standard theme decor — the decor slots hikari fills ITSELF, as opposed to
 * the per-theme implementations a downstream app registers (chest's tray is
 * the reference implementation this replaces). Same shape as
 * `standardGroups.ts`: registration is NOT a side effect of importing this
 * module — `initTheme()` calls `registerStandardThemeDecor()` right after
 * `registerStandardThemeGroups()` and before its first `applyTheme()`, so a
 * consumer that never calls `initTheme()` (tests, SSR, a host with its own
 * theme engine) gets an untouched registry.
 *
 * The status.tray slot is deliberately UNREGISTERED here since the
 * chat-kit demotion wave: hikari's former brand tray moved to the
 * @celestia-island/default-theme package (the reference precompiled
 * theme), which registers it on the "*" wildcard — the same override
 * path any custom theme takes. A host that mounts nothing gets an
 * empty tray slot (the documented "no backdrop" pattern).
 *
 * These land on the BUILT-IN floor of the decor registry, below both an
 * exact theme id and the `"*"` wildcard: a theme (or a host) that registers
 * its own implementation for a slot replaces hikari's default without
 * having to unregister anything.
 *
 * Deliberate gap — `backdrop` is NOT registered here. A screen backdrop
 * resolves into the wallpaper/shader stack (geometry, blend mode, live
 * surface sampling), which ships as `HkWallpaperBackdrop`; registering it on
 * this floor would make it "a component the host cannot configure away",
 * because `registerThemeDecor` has no unregister and the floor sits below
 * both an exact theme id and the `"*"` wildcard. The HOST therefore owns the
 * registration:
 *
 *   registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop })
 *
 * Until a host does that, `getThemeDecor("backdrop", …)` is `undefined` and
 * `<HkThemeDecor slot="backdrop" />` renders nothing, which is the correct
 * "no backdrop configured" state — pinned by standardDecor.test.ts so the
 * gap is a decision on record, not an oversight.
 */
export const STANDARD_THEME_DECOR_SLOTS: readonly ThemeDecorSlot[] = [
  "placeholder.screen",
  "placeholder.section",
  "empty",
  "divider",
  "emergency.icon",
];

// Idempotence latch. Registration is keyed by (themeId, slot) — and the
// built-in floor by slot — so calling this twice would otherwise clobber a
// consumer's own replacement of a slot on every initTheme().
let registered = false;

/**
 * Register hikari's standard decor. Idempotent: the first call wins, later
 * calls are no-ops, so a host may call it explicitly without having to know
 * whether `initTheme()` already did.
 */
export function registerStandardThemeDecor(): void {
  if (registered) return;
  registered = true;
  registerThemeDecorBuiltin({ slot: "placeholder.screen", component: HkSplash });
  registerThemeDecorBuiltin({ slot: "placeholder.section", component: HkSkeleton });
  registerThemeDecorBuiltin({ slot: "empty", component: HkEmptyState });
  registerThemeDecorBuiltin({ slot: "divider", component: HkDivider });
  // The emergency band's glyph (user direction 2026-12-16): the lucide
  // triangle is hikari's floor, so a theme replaces the WARNING ICON —
  // not just its color — by registering this slot under its theme id.
  // The band forwards the active severity as a prop (HkEmergencyIcon).
  registerThemeDecorBuiltin({ slot: "emergency.icon", component: HkEmergencyIcon });
}
