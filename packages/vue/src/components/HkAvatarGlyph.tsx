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
 * Canvas measureText exposes the glyph's ink box, so the initial
 * is centred on its own measured ink on every engine and every resolved
 * font (2026-12-18 user direction). The initial stays in the DOM as a
 * visually-hidden span: textContent parity for hosts and AT text,
 * and an SSR-safe no-canvas fallback (the canvas paints on mount).
 *
 * The root carries the GRAMMAR's fallback class (hk-avatar-fallback /
 * s-user-avatar / hk-menu-identity-item__fallback) via normal attr
 * fallthrough, so the disc grammar keeps owning font, colour and size.
 *
 * REPAINT TRIGGERS (rv2004-adv S0/S1-B/S2-2: the ink is BAKED into the
 * canvas bitmap, so every input that changes what should be drawn must
 * repaint): text prop, disc geometry (ResizeObserver), theme/mode flips
 * (MutationObserver on the root element - attribute writes fire no
 * resize/mq event), the host's own class/style, webfont loads, device
 * pixel-ratio changes (the matchMedia is REBUILT after each dpr flip -
 * a snapshot mq goes deaf to the next value), AND transitionend:
 * .hk-avatar carries `transition: all .2s ease`, so a theme flip also
 * starts a COLOR transition - the MutationObserver fires at the
 * transition START, capturing a mid-flight colour (which parses opaque
 * even when the end state is translucent - rv2004-adv S1-B). The
 * capture-phase transitionend listener repaints at the true end state.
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
    let dprMq: MediaQueryList | null = null;

    const paint = () => {
      const el = host.value;
      if (!el) return;
      const canvas = el.querySelector("canvas");
      if (!canvas) return;
      // Geometry comes from the DISC (the host's parent element), not the
      // host itself: grammars wrap the fallback in bordered/flexed boxes
      // whose content box is smaller than the visual disc, and the canvas
      // must centre on the disc the user sees (rv2004-adv S1-2). The glyph
      // host is absolutely positioned over that same box by the sheet.
      const disc = el.parentElement ?? el;
      const rect = disc.getBoundingClientRect();
      // Hidden or not yet laid out (SSR hydration, display:none ancestors):
      // painting a zero-size buffer is both useless and wrong - the bail is
      // SILENT by design (a display:none disc has nothing to paint; there
      // is no console noise from a library component - rv2004-adv S3-1).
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
      // rv2004-adv S3-3: rebuild the dpr media query around the CURRENT
      // ratio, or the listener goes deaf after the first flip.
      listenDpr(paint);
    };

    const listenDpr = (listener: () => void) => {
      dprMq?.removeEventListener("change", listener);
      dprMq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      dprMq.addEventListener("change", listener);
    };

    onMounted(() => {
      paint();
      listenDpr(paint);
      // A late-loading webfont changes the metrics AND the ink.
      document.fonts?.ready.then(paint).catch(() => {});
      document.fonts?.addEventListener?.("loadingdone", paint);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => paint());
      if (ro && host.value) ro.observe(host.value);
      // Theme flips set data-theme / data-mode ATTRIBUTES on the root -
      // attribute writes fire neither ResizeObserver nor media queries, but
      // the canvas colour is baked into the bitmap (rv2004-adv S0).
      const themeObserver = new MutationObserver(() => paint());
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-mode", "class"],
      });
      const hostObserver = new MutationObserver(() => paint());
      if (host.value) hostObserver.observe(host.value, { attributes: true, attributeFilter: ["class", "style"] });
      // rv2004-adv S1-B: the theme flip ALSO starts a 0.2s colour
      // transition on .hk-avatar; the MutationObserver fires at the
      // transition START and bakes a mid-flight colour (which then parses
        // opaque even when the end state is translucent). The capture-phase
      // transitionend repaint lands the TRUE end state.
      const onTransitionEnd = (e: TransitionEvent) => {
        if (e.propertyName !== "color") return;
        const t = e.target as Element | null;
        if (t && (t === host.value || t.contains(host.value))) paint();
      };
      document.addEventListener("transitionend", onTransitionEnd, true);
      teardown = () => {
        dprMq?.removeEventListener("change", paint);
        document.fonts?.removeEventListener?.("loadingdone", paint);
        document.removeEventListener("transitionend", onTransitionEnd, true);
        ro?.disconnect();
        themeObserver.disconnect();
        hostObserver.disconnect();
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
