import { computed, ref, watch } from "vue";

import { scheduleCronAfter, type CronHandle } from "../runtime/cronBus";
import { scheduleInterval, type IntervalHandle } from "../runtime/intervalBus";
import { addCustomTheme as addCustomThemeToStorage, loadCustomThemes, removeCustomTheme as removeCustomThemeFromStorage, themePresets, tokensToCSSVars, THEME_VARS_MEMO_KEY, THEME_VARS_MEMO_VERSION, type CustomThemePreset, type ThemeId, type ThemeMode, type ThemePreset } from "./presets";
import { readStorageItem, removeStorageItem, writeStorageItem } from "./safeStorage";
import { groupTokensToCSSVars, resolveGroupTokens, setTokenGroupsReapply } from "./tokenGroups";
import { registerStandardThemeDecor } from "./standardDecor";
import { registerStandardThemeGroups } from "./standardGroups";
import { invalidateLuminanceCache } from "./useBackgroundLuminance";
import { THEME_BOOT_STYLE_ATTR } from "./themeBoot";
import { getGeolocation, getTimePeriod, hydrateSolarLocationState, timezoneFallback, type GeoLocation, type TimePeriod } from "./useSolarTime";

const DEFAULT_THEME = "default";
const STORAGE_THEME_KEY = "hikari-theme";
export const THEME_MODE_STORAGE_KEY = "hikari-theme-mode";
const STORAGE_MODE_KEY = THEME_MODE_STORAGE_KEY;

// Page-declared brand themes (optional): a site may declare
// window.__celestiaThemes (extra theme ids) and window.__celestiaDefaultTheme
// in its index.html before this module loads. Honor them when resolving the
// stored theme id so a brand id like "endfield" is not dropped as unknown.
// Both helpers are no-ops when the globals are absent, keeping every other
// consumer's behavior unchanged.
interface PageDeclaredThemeGlobals {
  __celestiaThemes?: Record<string, unknown>;
  __celestiaDefaultTheme?: string;
}

function pageDeclaredThemes(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  return (window as Window & PageDeclaredThemeGlobals).__celestiaThemes ?? {};
}

function pageDeclaredDefaultTheme(): string | null {
  if (typeof window === "undefined") return null;
  const declared = (window as Window & PageDeclaredThemeGlobals).__celestiaDefaultTheme;
  return typeof declared === "string" ? declared : null;
}

function resolveDefaultTheme(): ThemeId {
  const declared = pageDeclaredDefaultTheme();
  if (
    declared &&
    (declared in themePresets || declared in pageDeclaredThemes())
  ) {
    return declared as ThemeId;
  }
  return DEFAULT_THEME;
}

const currentMode = ref<ThemeMode>(
  (readStorageItem(STORAGE_MODE_KEY) as ThemeMode) || "system",
);
const customThemes = ref<CustomThemePreset[]>(loadCustomThemes());

function storedThemeId(): ThemeId {
  const stored = readStorageItem(STORAGE_THEME_KEY);
  if (stored) {
    const known = new Set<string>([
      ...Object.keys(themePresets),
      ...Object.keys(pageDeclaredThemes()),
      ...customThemes.value.map((c: CustomThemePreset) => c.id),
    ]);
    if (known.has(stored)) return stored as ThemeId;
    // Stale/invalid theme id (e.g. written by an older build): drop it so
    // applyTheme() never silently bails and leaves the page unthemed.
    removeStorageItem(STORAGE_THEME_KEY);
  }
  return resolveDefaultTheme();
}

const currentTheme = ref<ThemeId>(storedThemeId());

const currentPeriod = ref<TimePeriod>(
  // First paint uses the synchronous timezone-offset estimate; the theme
  // clock below refines it with a real geolocation fix once that lands.
  getTimePeriod(timezoneFallback().lat, timezoneFallback().lng),
);

/**
 * The theme clock. `system` mode resolves day/night from the sun, so it
 * needs (a) a real geolocation fix and (b) re-evaluation as time passes —
 * previously the period was computed once at module init from
 * DEFAULT_GEO_LOCATION and never refreshed, pinning auto mode to Shanghai's
 * daylight at load time.
 */
const themeGeo = ref<GeoLocation>(timezoneFallback());

/** How often the solar period is recomputed from the cached coordinates
 *  (dawn/dusk flips while the page stays open). Visibility-aware: the
 *  interval bus pauses while hidden and catches up once on return. */
const THEME_CLOCK_TICK_MS = 5 * 60 * 1000;

function updatePeriod() {
  currentPeriod.value = getTimePeriod(themeGeo.value.lat, themeGeo.value.lng);
}

let clockStarted = false;
let clockInterval: IntervalHandle | null = null;

function startThemeClock() {
  if (clockStarted) return;
  clockStarted = true;
  // Fire-and-forget: a failed fix keeps the timezone estimate silently.
  void getGeolocation()
    .then((geo) => {
      themeGeo.value = geo;
      updatePeriod();
      if (currentMode.value === "system") applyTheme();
    })
    .catch(() => {});
  clockInterval = scheduleInterval(() => {
    const before = currentPeriod.value;
    updatePeriod();
    // Re-apply only on an actual day↔night flip while in system mode —
    // manual modes ignore the period entirely.
    if (currentMode.value === "system" && currentPeriod.value !== before) {
      applyTheme();
    }
  }, THEME_CLOCK_TICK_MS);
}

/** Refresh sequence token — LAST WRITE WINS. Every refresh applies whatever
 *  it resolved, and the ip strategy can stay in flight for seconds (the
 *  browser-permission probe, then the configured IP lookup sources).
 *  Without the guard, a slow refresh started BEFORE a strategy switch
 *  would land AFTER it and overwrite the clock with the stale basis.
 *  Each call bumps the token and applies only while it is still the
 *  newest; the returned promise keeps its own resolution either way. */
let refreshSeq = 0;

/** Re-run the geolocation resolution (and re-apply in system mode). For
 *  hosts that registered a geolocation provider after initTheme(), or that
 *  want a manual refresh (network reconnect, wake-from-sleep). */
export function refreshThemeClock(): Promise<GeoLocation> {
  const seq = ++refreshSeq;
  return getGeolocation().then((geo) => {
    if (seq !== refreshSeq) return geo;
    themeGeo.value = geo;
    updatePeriod();
    if (currentMode.value === "system") applyTheme();
    return geo;
  });
}

/** Stop the theme clock. Host teardown / tests; initTheme() restarts it. */
export function stopThemeClock() {
  clockInterval?.disconnect();
  clockInterval = null;
  clockStarted = false;
}

let initialized = false;

function resolveEffectiveMode(mode: ThemeMode): "dark" | "light" {
  if (mode === "system") {
    return currentPeriod.value === "day" ? "light" : "dark";
  }
  return mode;
}

const THEME_TRANSITION_DURATION = 300;
let transitionTimer: CronHandle | null = null;

/**
 * Theme vars live in ONE managed stylesheet block (`html:root` overrides)
 * instead of a hundred inline declarations on `<html style="...">`.
 *  - Inline style attributes bloat the DOM, show up as giant devtools
 *    noise on the root element, defeat caching of the token set and make
 *    every style recalc parse the whole attribute again.
 *  - A stylesheet block is a single atomic replacement (one recalc for
 *    the whole theme apply) and inspectable/serializable.
 *  - Only the DELTAS are written: hikari's static stylesheet already
 *    seeds :root with the full default token set (including pure
 *    derivations like `--hi-color-primary: rgb(var(--color-primary))`),
 *    so a token whose value already resolves identically needs no
 *    override at all — a default-ish theme injects a handful of vars
 *    instead of ~80.
 *
 * The selector is `html:root`, not plain `:root`, on purpose: the static
 * seed is `:root`-level, and lazy route chunks re-emit it (every component
 * sheet `@use`s tokens.scss) into `<link>`s appended to `<head>` AFTER
 * this block — a same-specificity `:root` there would silently beat the
 * runtime palette and un-theme every late-loaded route (2026-09-18,
 * dev.cw login: the HkOtpInput chunk flattened the brand palette back to
 * the static seed). `html:root` (0,1,1) outranks every `:root`-level
 * declaration (0,1,0) regardless of document order, while staying below
 * inline styles and equal to `html[data-theme]` decor rules (order
 * decides between those two, so a later decor can still override).
 */
const THEME_VARS_STYLE_ATTR = "data-hikari-theme-vars";
const THEME_VARS_SELECTOR = "html:root";

function normalizeVarValue(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Keep only the vars whose value differs from the static cascade. */
export function pickThemeVarDeltas(
  vars: Record<string, string>,
  baseline: Record<string, string>,
): Record<string, string> {
  const deltas: Record<string, string> = {};
  for (const [key, value] of Object.entries(vars)) {
    const normalized = normalizeVarValue(value);
    if (normalizeVarValue(baseline[key] ?? "") !== normalized) {
      deltas[key] = normalized;
    }
  }
  return deltas;
}

/** Memoize a CUSTOM theme's computed vars so the pre-paint boot asset can
 *  replay them on the next load (hikari#1546 point 2). The STOCK preset is
 *  skipped: it already ships as the static sheet, and rewriting it would
 *  duplicate ~50 vars into localStorage for no gain.
 *
 *  Failure is silent on purpose — a full/unavailable localStorage must
 *  never break theming; it only costs the next load its exact first paint. */
function rememberVarsForFirstPaint(preset: ThemePreset): void {
  if (preset.id in themePresets) return;
  try {
    const raw = readStorageItem(THEME_VARS_MEMO_KEY);
    const memo: Record<string, unknown> =
      raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    if (memo.v !== THEME_VARS_MEMO_VERSION) {
      for (const key of Object.keys(memo)) delete memo[key];
      memo.v = THEME_VARS_MEMO_VERSION;
    }
    // BOTH modes, every time: the boot asset resolves the mode from the
    // clock, which can differ from the mode the user is looking at right
    // now. Memoizing only the active one would leave the other mode
    // unpainted (or, worse, tempt the boot into cross-mode fallback).
    const perTheme: Record<string, Record<string, string>> = {};
    for (const mode of ["dark", "light"] as const) {
      const tokens = mode === "dark" ? preset.dark : preset.light;
      perTheme[mode] = tokensToCSSVars(
        tokens,
        groupTokensToCSSVars(resolveGroupTokens(mode, preset.groups?.[mode])),
      );
    }
    memo[preset.id] = perTheme;
    writeStorageItem(THEME_VARS_MEMO_KEY, JSON.stringify(memo));
  } catch {
    // Storage unavailable or the payload is not ours — drop the memo.
  }
}

function themeVarsStyleElement(): HTMLStyleElement {
  let styleEl = document.head.querySelector<HTMLStyleElement>(
    `style[${THEME_VARS_STYLE_ATTR}]`,
  );
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.setAttribute(THEME_VARS_STYLE_ATTR, "");
    document.head.appendChild(styleEl);
  }
  return styleEl;
}

/** Retire the pre-paint block once the runtime owns the vars (hikari#1546
 *  point 2, review round 1): it exists ONLY to cover the first paint, and
 *  leaving it live poisons `injectThemeVars`' baseline measurement — a memo
 *  key that the new vars map no longer carries would never be overridden,
 *  so a stale first-paint value would survive every later theme switch. */
function retireBootVars(): void {
  document.head
    .querySelector(`style[${THEME_BOOT_STYLE_ATTR}]`)
    ?.remove();
}

function injectThemeVars(el: HTMLElement, vars: Record<string, string>): void {
  retireBootVars();
  const styleEl = themeVarsStyleElement();
  // Measure the cascade WITHOUT our own previous overrides: disable the
  // managed block, read every candidate, re-enable. One recalc serves
  // all reads, and applyTheme is a rare switch-time action.
  const baseline: Record<string, string> = {};
  try {
    styleEl.disabled = true;
    const computed = getComputedStyle(el);
    for (const key of Object.keys(vars)) {
      baseline[key] = computed.getPropertyValue(key);
    }
  } finally {
    styleEl.disabled = false;
  }

  const deltas = pickThemeVarDeltas(vars, baseline);
  styleEl.textContent = Object.keys(deltas).length > 0
    ? `${THEME_VARS_SELECTOR}{${Object.entries(deltas).map(([key, value]) => `${key}:${value}`).join(";")}}`
    : "";
}

function applyTheme() {
  const el = document.documentElement;
  const all = getAllThemePresets();
  const preset = all[currentTheme.value];
  if (!preset) return;

  el.classList.add("s-theme-transitioning");

  const effectiveMode = resolveEffectiveMode(currentMode.value);
  const tokens = effectiveMode === "dark" ? preset.dark : preset.light;
  // Extension token groups always emit their cssvars: preset/custom-theme
  // overrides win, registry defaults are the final fallback, so consumers
  // can rely on `--<group>-<slot>` existing once the group is registered.
  const groupVars = groupTokensToCSSVars(
    resolveGroupTokens(effectiveMode, preset.groups?.[effectiveMode]),
  );
  const vars = tokensToCSSVars(tokens, groupVars);

  rememberVarsForFirstPaint(preset);

  invalidateLuminanceCache();

  injectThemeVars(el, vars);

  el.setAttribute("data-theme", currentTheme.value);
  el.setAttribute("data-mode", effectiveMode);

  transitionTimer?.disconnect();
  transitionTimer = scheduleCronAfter(() => {
    el.classList.remove("s-theme-transitioning");
    transitionTimer = null;
  }, THEME_TRANSITION_DURATION);
}

// Late token-group registrations re-apply the current theme so their
// cssvars land immediately (microtask-coalesced) instead of waiting for
// the next theme/mode switch. The registry lives in tokenGroups.ts and
// must not import this module (that would be a cycle), so it calls back
// through this injected hook. Hikari wires it once on module load;
// applications never call setTokenGroupsReapply themselves.
setTokenGroupsReapply(() => applyTheme());

/** Drop a removed theme's memo so deleted ids cannot replay forever. */
function forgetVarsForFirstPaint(themeId: ThemeId): void {
  try {
    const raw = readStorageItem(THEME_VARS_MEMO_KEY);
    if (!raw) return;
    const memo = JSON.parse(raw) as Record<string, unknown>;
    if (!(themeId in memo)) return;
    delete memo[themeId];
    writeStorageItem(THEME_VARS_MEMO_KEY, JSON.stringify(memo));
  } catch {
    // Unavailable or foreign payload — nothing to prune.
  }
}

function getAllThemePresets(): Record<string, ThemePreset> {
  const result: Record<string, ThemePreset> = { ...themePresets };
  for (const ct of customThemes.value) {
    result[ct.id] = ct;
  }
  return result;
}

export function initTheme() {
  if (initialized) return;
  initialized = true;
  // Solar-location state hydrates HERE, never at module import — the theme
  // module graph must stay storage-silent at import (wallpaperSsr contract).
  hydrateSolarLocationState();
  // hikari's own groups (shape/radius) land BEFORE the first applyTheme so
  // their cssvars ride the very first emission. Registration is keyed by
  // group id, so a host that wants its own `shape` has three viable orders:
  //   1. register it AFTER initTheme() — this call has already run;
  //   2. never call initTheme() — nothing registers the standard group;
  //   3. call registerStandardThemeGroups() FIRST yourself, then register
  //      your own `shape`: the idempotence latch makes THIS call a no-op,
  //      so a replacement landed before initTheme() still survives.
  // Only a bare replacement registered before this point, with no explicit
  // registerStandardThemeGroups() call, is overwritten here.
  registerStandardThemeGroups();
  // hikari's own decor defaults (the status tray, the placeholder/empty
  // components) land on the decor registry's built-in floor BEFORE the
  // first applyTheme, so the first themed render already resolves them.
  // Same idempotence contract as the groups above: a host that registered
  // its own replacement first survives, because this call is then a no-op.
  registerStandardThemeDecor();
  const storedMode = readStorageItem(STORAGE_MODE_KEY) as ThemeMode | null;
  if (storedMode === "dark" || storedMode === "light") {
    currentMode.value = storedMode;
  }
  applyTheme();
  startThemeClock();
}

export function useTheme() {
  const effectiveMode = computed(() => resolveEffectiveMode(currentMode.value));

  const allThemeList = computed(() => {
    const custom = customThemes.value.map((ct: CustomThemePreset) => ({
      id: ct.id,
      name: ct.name,
      isCustom: true,
    }));
    // A custom overriding a builtin id SHADOWS it — the same rule
    // getAllThemePresets applies at apply time — so the picker shows ONE
    // row per id (a duplicate key row would be unselectable dead chrome),
    // flagged custom so the delete affordance doubles as "restore the
    // factory preset".
    const customIds = new Set(custom.map((c) => c.id));
    const builtIn = (Object.keys(themePresets) as string[])
      .filter((id) => !customIds.has(id))
      .map((id) => ({
        id,
        name: themePresets[id as keyof typeof themePresets].name,
        isCustom: false,
      }));
    return [...builtIn, ...custom];
  });

  function setTheme(id: ThemeId) {
    currentTheme.value = id;
    writeStorageItem(STORAGE_THEME_KEY, id);
    applyTheme();
  }

  function setMode(mode: ThemeMode) {
    currentMode.value = mode;
    writeStorageItem(STORAGE_MODE_KEY, mode);
    applyTheme();
  }

  function toggleMode() {
    setMode(effectiveMode.value === "dark" ? "light" : "dark");
  }

  function addCustomTheme(theme: CustomThemePreset) {
    addCustomThemeToStorage(theme);
    customThemes.value = loadCustomThemes();
  }

  function removeCustomTheme(id: string) {
    removeCustomThemeFromStorage(id);
    forgetVarsForFirstPaint(id);
    customThemes.value = loadCustomThemes();
    if (currentTheme.value === id) {
      // A deleted custom whose id still resolves as a builtin preset falls
      // back to the FACTORY preset (an in-place preset override restoring
      // its shipped look); a truly custom id would no longer resolve, so
      // the selection resets to the default theme.
      if (themePresets[id as keyof typeof themePresets]) {
        setTheme(id);
      } else {
        setTheme(resolveDefaultTheme());
      }
    }
  }

  return {
    currentTheme,
    currentMode,
    effectiveMode,
    /** The theme clock's resolved coordinates (timezone estimate until a
     *  real fix lands). Read-only; refreshThemeClock() updates it. */
    geo: computed(() => themeGeo.value),
    /** The current solar period driving system mode. */
    period: computed(() => currentPeriod.value),
    setTheme,
    setMode,
    toggleMode,
    presets: themePresets,
    allThemeList,
    customThemes,
    addCustomTheme,
    removeCustomTheme,
  };
}
