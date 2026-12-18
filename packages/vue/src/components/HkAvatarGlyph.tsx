import { defineComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { drawAvatarInk } from "./avatarInk";
import "./HkAvatarGlyph.scss";

/**
 * HkAvatarGlyph - the avatar initial painted on a supersampled canvas.
 *
 * Replaces the text span inside a disc grammar's fallback slot: CSS can
 * centre only the LINE box, and engines resolving an asymmetric-metric
 * font (Noto Sans CJK on font-stripped Chinese ROMs) landed the initial
 * ~0.8 CSS px low - unfixable in CSS, because cap height is unreadable.
 * Canvas measureText exposes the glyph's ACTUAL ink box, so the initial
 * is centred on its own measured ink on every engine and every resolved
 * font (2026-12-18 user direction). The initial stays in the DOM as a
 * visually-hidden span: textContent parity for hosts and tests, AT text,
 * and an SSR-safe no-canvas fallback (the canvas paints on mount).
 *
 * The root carries the GRAMMAR's fallback class (hk-avatar-fallback /
 * s-user-avatar / hk-menu-identity-item__fallback) via normal attr
 * fallthrough, so the disc grammar keeps owning font, colour and size.
 */
export default defineComponent({
  name: "HkAvatarGlyph",
  props: {
    /** The initial to paint (already upper-cased by the caller). */
    text: { type: String, default: "" },
  },
  setup(props) {
    const host = ref<HTMLElement | null>(null);
    let teardown: (() => void) | null = null;

    const paint = () => {
      const el = host.value;
      if (!el) return;
      const canvas = el.querySelector("canvas");
      if (!canvas) return;
      const rect = el.getBoundingClientRect();
      // Hidden or not yet laid out (SSR hydration, display:none ancestors):
      // painting a zero-size buffer is both useless and wrong - bail.
      if (rect.width < 2 || rect.height < 2) return;
      const cs = getComputedStyle(el);
      // Supersample floor 2x: native device resolution on hi-dpi phones,
      // smooth downscale on dpr-1 desktops (2026-12-18 user direction).
      const ratio = Math.max(window.devicePixelRatio || 1, 2);
      drawAvatarInk(canvas as HTMLCanvasElement, {
        text: props.text ?? "",
        cssWidth: rect.width,
        cssHeight: rect.height,
        ratio,
        fontWeight: cs.fontWeight,
        fontStyle: cs.fontStyle,
        fontSize: cs.fontSize,
        fontFamily: cs.fontFamily,
        color: cs.color,
        letterSpacing: cs.letterSpacing,
      });
    };

    onMounted(() => {
      paint();
      // A device pixel-ratio change (window moved across monitors, zoom)
      // invalidates the backing store.
      const dprMq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      dprMq.addEventListener("change", paint);
      // A late-loading webfont changes the metrics AND the ink.
      document.fonts?.ready.then(paint).catch(() => {});
      document.fonts?.addEventListener?.("loadingdone", paint);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => paint());
      if (ro && host.value) ro.observe(host.value);
      teardown = () => {
        dprMq.removeEventListener("change", paint);
        document.fonts?.removeEventListener?.("loadingdone", paint);
        ro?.disconnect();
      };
    });
    onBeforeUnmount(() => teardown?.());
    watch(() => props.text, () => paint());

    return () => (
      <span class="hk-avatar-ink" ref={host}>
        <span class="hk-avatar-ink-sr-only">{props.text}</span>
        <canvas class="hk-avatar-ink-canvas" aria-hidden="true" />
      </span>
    );
  },
});