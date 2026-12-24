import { defineComponent, onBeforeUnmount, onMounted, ref } from "vue";
import { useI18n } from "../i18n/context";
import {
  CHROME_BAND_DRAG_REGION,
  claimWindowChrome,
} from "../runtime/windowChrome";

import "./HkTitleBar.scss";

/**
 * HkTitleBar — hybrid-shell window caption bar.
 *
 * A pure visual + event component: it renders the bar (app icon, title,
 * subtitle, draggable surface, right-side caption buttons) and EMITS
 * `minimize` / `toggle-maximize` / `close` / custom-button clicks. It
 * never touches a shell API itself — the host (Tauri, Electron, …) wires
 * those events to its own window controls, keeping hikari dependency-free.
 *
 * Dragging is pure CSS (`app-region: drag` on the bar, `no-drag` on the
 * interactive children) — supported by Tauri (WebView2/WKWebView/WebKitGTK)
 * and Electron alike; no JS drag logic needed.
 *
 * Tauri's injected drag handler keys off the `data-tauri-drag-region`
 * ATTRIBUTE (the CSS property above only covers WKWebView), and its bare
 * value matches the exact event target only — so the bar carries hikari's
 * `CHROME_BAND_DRAG_REGION` ("deep"): the WHOLE bar surface, not just the
 * pixels the root paints, drags and double-click-maximizes, while the
 * interactive children keep blocking for themselves (the handler skips
 * clickables and honors explicit `"false"`; see runtime/windowChrome).
 *
 * Text selection is disabled across the bar (captions are chrome, not
 * content).
 *
 * Buttons are selective: `showMinimize` / `showMaximize` / `showClose`
 * (defaults true/true/true) and `customActions` render extra icon buttons
 * to the LEFT of minimize, each emitting `action` with its id.
 *
 * The maximized state is data-driven: the host passes `maximized` and the
 * component swaps the maximize/restore glyph and squares the close button's
 * window corner radius (a maximized frame has no rounded corner to follow)
 * — no shell probing inside.
 *
 * The caption tooltips (minimize / maximize / restore / close) resolve
 * through the preset i18n keys (`hikari::titleBar.*`): the bar is window
 * chrome, so it follows the host's `setLocale` instead of receiving copy
 * through props — with the English strings as the t() fallback for hosts
 * that never set a locale.
 *
 * The window mask (2026-12-24, styles/admin-tokens.scss): while a window
 * is open the bar blurs under its own plate and stops taking clicks — but
 * keeps dragging: the plate is the bar's ::before box, so hits resolve to
 * the bar and its deep drag region still matches. ONLY the three caption
 * buttons are SPARED (each carries `.hk-chrome-band-free`): a window must
 * always stay closable. The actions slot and `customActions` are host
 * PAGE actions and stay under the plate like everything else on the band.
 */
export default defineComponent({
  name: "HkTitleBar",
  props: {
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    /** App icon rendered left of the title (img src or inline node). */
    icon: { type: String, default: "" },
    maximized: { type: Boolean, default: false },
    showMinimize: { type: Boolean, default: true },
    showMaximize: { type: Boolean, default: true },
    showClose: { type: Boolean, default: true },
    /** Extra icon buttons rendered left of minimize. */
    customActions: {
      type: Array as () => { id: string; label: string; icon?: unknown }[],
      default: () => [],
    },
  },
  emits: {
    minimize: () => true,
    "toggle-maximize": () => true,
    close: () => true,
    /** A custom action button was clicked (id from `customActions`). */
    action: (_id: string) => true,
  },
  setup(props, { emit, slots }) {
    const { t } = useI18n();
    // The bar IS the app's window chrome, so mounting it means the boot chrome
    // (boot-chrome.js, drawn before the bundle exists) must hand the window
    // over: dispatch `hk:chrome-claim` once per mount, never revoked. See
    // runtime/windowChrome for the contract; hydration/SSR never reaches here.
    let claimed = false;
    onMounted(() => {
      if (claimed) return;
      claimed = true;
      claimWindowChrome("HkTitleBar");
    });
    return () => (
      <div
        class="hk-titlebar"
        data-drag-region
        data-maximized={props.maximized || undefined}
        data-tauri-drag-region={CHROME_BAND_DRAG_REGION}
      >
        {slots.left?.() ?? (
          <span class="hk-titlebar-title">
            {props.icon && <img class="hk-titlebar-icon" src={props.icon} alt="" />}
            <span class="hk-titlebar-title-text">{props.title}</span>
            {props.subtitle && (
              <span class="hk-titlebar-subtitle">{props.subtitle}</span>
            )}
          </span>
        )}
        <span class="hk-titlebar-spacer" />
        <div class="hk-titlebar-actions">
          {slots.actions?.()}
          {props.customActions.map((a) => (
            <button
              key={a.id}
              type="button"
              class="hk-titlebar-btn"
              title={a.label}
              aria-label={a.label}
          // Caption-row trigger: the tooltip MAY pin over the strip —
          // the explicit band-overlap exemption (runtime/tooltipBridge).
          data-hk-tooltip-band-overlap="true"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                emit("action", a.id);
              }}
            >
              {a.icon}
            </button>
          ))}
          {props.showMinimize && (
            <button
              type="button"
              class="hk-titlebar-btn hk-chrome-band-free"
              title={t("hikari::titleBar.minimize", "Minimize")}
              aria-label={t("hikari::titleBar.minimize", "Minimize")}
          // Caption-row trigger: the tooltip MAY pin over the strip —
          // the explicit band-overlap exemption (runtime/tooltipBridge).
          data-hk-tooltip-band-overlap="true"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                emit("minimize");
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M5 12h14" /></svg>
            </button>
          )}
          {props.showMaximize && (
            <button
              type="button"
              class="hk-titlebar-btn hk-chrome-band-free"
              title={props.maximized ? t("hikari::titleBar.restore", "Restore") : t("hikari::titleBar.maximize", "Maximize")}
              aria-label={props.maximized ? t("hikari::titleBar.restore", "Restore") : t("hikari::titleBar.maximize", "Maximize")}
          // Caption-row trigger: the tooltip MAY pin over the strip —
          // the explicit band-overlap exemption (runtime/tooltipBridge).
          data-hk-tooltip-band-overlap="true"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                emit("toggle-maximize");
              }}
            >
              {props.maximized ? (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="8" width="13" height="13" rx="2" /><path d="M8 8V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-3" /></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="4" y="4" width="16" height="16" rx="2" /></svg>
              )}
            </button>
          )}
          {props.showClose && (
            <button
              type="button"
              class="hk-titlebar-btn hk-titlebar-btn-close hk-chrome-band-free"
              title={t("hikari::titleBar.close", "Close")}
              aria-label={t("hikari::titleBar.close", "Close")}
          // Caption-row trigger: the tooltip MAY pin over the strip —
          // the explicit band-overlap exemption (runtime/tooltipBridge).
          data-hk-tooltip-band-overlap="true"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                emit("close");
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          )}
        </div>
      </div>
    );
  },
});
