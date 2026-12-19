import { defineComponent, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { drawAvatarInk } from "./avatarInk";
import "./HkInkText.scss";

/**
 * HkInkText - a short glyph (a step number, a counter) painted on a
 * supersampled canvas and centred on its own measured INK box.
 *
 * The avatar glyph (#2004) exists because CSS centres the LINE box while
 * engines resolving an asymmetric-metric font render the glyph low inside
 * a disc. The timeline step number (#HkTimeline data-el=num) is the same
 * disease on a second surface: 12px/600 digits in a 24px flex circle sat
 * ~0.66 css px low on font-stripped Chinese-ROM phones (12-19 device
 * report). This component is the GENERIC carrier of that fix: the
 * grammar owns font-size/weight/colour exactly as it did for the text
 * span (attrs fall through onto the root), the initial stays in a
 * visually-hidden span (textContent parity for hosts and AT), and the
 * canvas paints the measured ink centred on the PARENT box (the disc).
 *
 * REPAINT TRIGGERS: text prop, disc geometry (ResizeObserver),
 * theme/mode flips (root attribute observer), the host's own class/style,
 * the disc's class/style (status colours live on the step row, an
 * ANCESTOR of the host - HkTimeline flips data-status there), webfont
 * loads, dpr changes (mq rebuilt each paint).
 */
export default defineComponent({
  name: "HkInkText",
  props: {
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
      // Geometry from the PARENT (the disc this glyph sits in).
      const disc = el.parentElement ?? el;
      const rect = disc.getBoundingClientRect();
      // SILENT by design: a display:none disc has nothing to paint.
      if (rect.width < 2 || rect.height < 2) return;
      const cs = getComputedStyle(el);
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
      document.fonts?.ready.then(paint).catch(() => {});
      document.fonts?.addEventListener?.("loadingdone", paint);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => paint());
      if (ro && host.value) ro.observe(host.value);
      const themeObserver = new MutationObserver(() => paint());
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-mode", "class"],
      });
      const hostObserver = new MutationObserver(() => paint());
      if (host.value) hostObserver.observe(host.value, { attributes: true, attributeFilter: ["class", "style"] });
      // Status colours live on the step ROW (an ancestor): its class/style
      // flips must repaint too (HkTimeline flips data-status there).
      const discObserver = new MutationObserver(() => paint());
      if (host.value?.parentElement) discObserver.observe(host.value.parentElement, { attributes: true, attributeFilter: ["class", "style", "data-status"] });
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
        discObserver.disconnect();
      };
    });
    onBeforeUnmount(() => teardown?.());
    watch(() => props.text, () => paint());

    return () => (
      <span class="hk-ink-text" ref={host}>
        <span class="hk-ink-text-sr-only">{props.text}</span>
        <canvas class="hk-ink-text-canvas" aria-hidden="true" />
      </span>
    );
  },
});
