import {
  computed,
  defineComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type CSSProperties,
  type PropType,
} from "vue";

import { useI18n } from "../i18n/context";
import {
  vectorFieldFrame,
  vectorFieldPoints,
  vectorFieldStats,
  type VectorFieldShape,
} from "./vectorField";
import "./HkVectorField.scss";

/**
 * HkVectorField — the dimension distribution of ONE embedding vector,
 * painted on a canvas 2D disc/cube. Replaces the useless "向量 / 768 维"
 * text column of a knowledge-block table with a shape a reader can
 * actually compare across rows.
 *
 * Data path: the input is the REAL embedding vector (number[]). Nothing
 * here invents, jitters or randomizes a point: ./vectorField lays each
 * dimension onto a spherical Fibonacci site (sphere) or a 3D Halton
 * low-discrepancy site (cube) and projects the shape orthographically.
 * The numeric value rides on sign-coloured ink (positive = primary,
 * negative = accent, zero = muted; every colour is a theme token bridged
 * through --hk-vector-field-ink-* in SCSS) and on an 8-step size/brightness
 * ladder derived from |value| / max|value|. Non-finite entries are not
 * drawn and not counted.
 *
 * Empty / not-embedded vectors keep an honest empty outline and the
 * "Not embedded" caption — no fake field. All dimensions stay in one
 * canvas, so a table of dozens of rows × 768–3072 dimensions does not
 * create one DOM node per dimension.
 *
 * Repaint triggers (the field is BAKED into the canvas bitmap): vector /
 * shape / size props, plot resize (ResizeObserver), theme or host token
 * flips (MutationObserver on documentElement and on the host class /
 * style), device-pixel-ratio changes (rebuilt matchMedia), window resize
 * and capture-phase transitionend (a token transition ends on its real
 * colour only when it finishes).
 */

type InkChannels = [number, number, number];

const INK = {
  positive: "--hk-vector-field-ink-positive",
  negative: "--hk-vector-field-ink-negative",
  zero: "--hk-vector-field-ink-zero",
  frame: "--hk-vector-field-ink-frame",
} as const;

/** Size / alpha ladder steps for the normalized |value| magnitude. */
const BUCKET_COUNT = 8;
const MIN_ALPHA = 0.22;
const ALPHA_SPAN = 0.73;

/** Tiny template fill ({model}, {count}, {min}, …) — useI18n().t has no
 *  interpolation channel of its own. */
function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

/** Read a theme token bridge ("122 162 247" or "rgb(122 162 247)") into
 *  RGB channels. A missing / unparsable token returns null so that colour
 *  group is skipped rather than replaced by a hard-coded colour. */
function parseInk(raw: string): InkChannels | null {
  const value = raw.trim();
  if (!value) return null;
  const match =
    value.match(/^rgba?\(\s*([0-9.]+)[\s,]+([0-9.]+)[\s,]+([0-9.]+)/i) ??
    value.match(/^([0-9.]+)[\s,]+([0-9.]+)[\s,]+([0-9.]+)(?:[\s,/].*)?$/);
  if (!match) return null;
  const channels = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (channels.some((channel) => !Number.isFinite(channel))) return null;
  return [channels[0], channels[1], channels[2]];
}

export default defineComponent({
  name: "HkVectorField",
  props: {
    /** The real embedding vector: any dimension count (768, 1024, 1536,
     *  3072, …). null / [] means "not embedded" and renders the honest
     *  empty state; NaN / ±Infinity entries are skipped and not counted. */
    vector: {
      type: Array as PropType<readonly number[] | null>,
      default: null,
    },
    /** Model label beside the count, e.g. "DeepSeek Embedding" / "千问
     * 向量化模型". Rendered through the hikari::vectorField.caption
     *  template as "{model} · {count} dims"; null shows only the count. */
    model: { type: String as PropType<string | null>, default: null },
    /** Distribution shape: spherical Fibonacci sites in a sphere, or
     *  Halton sites in a cube (both drawn in the same orthographic view). */
    shape: { type: String as PropType<VectorFieldShape>, default: "sphere" },
    /** CSS-pixel upper bound for the square plot; width: 100% +
     *  max-width lets narrow (mobile) containers shrink it. */
    size: { type: Number, default: 64 },
    /** Accessible name override; defaults to the value summary. */
    ariaLabel: { type: String as PropType<string | null>, default: null },
    /** Whether the model + dimension caption renders under the plot. */
    showCaption: { type: Boolean, default: true },
    /** Number formatter for the value summary (min, max, mean, norm). */
    formatValue: {
      type: Function as PropType<(value: number) => string>,
      default: (value: number) => value.toFixed(3),
    },
  },
  setup(props) {
    const { t } = useI18n();
    const host = ref<HTMLDivElement | null>(null);
    const plot = ref<HTMLDivElement | null>(null);
    const canvas = ref<HTMLCanvasElement | null>(null);

    const stats = computed(() => vectorFieldStats(props.vector));
    const points = computed(() => vectorFieldPoints(props.vector, props.shape));
    const isEmpty = computed(() => stats.value.dimensions === 0);

    const emptyText = computed(() => t("hikari::vectorField.empty"));

    const caption = computed(() => {
      if (isEmpty.value) return emptyText.value;
      const count = stats.value.dimensions;
      const model = (props.model ?? "").trim();
      if (model) {
        return fillTemplate(t("hikari::vectorField.caption"), { model, count });
      }
      return fillTemplate(t("hikari::vectorField.dimensions"), { count });
    });

    const summary = computed(() => {
      if (isEmpty.value) return emptyText.value;
      const current = stats.value;
      const count = current.dimensions;
      if (current.finite === 0) {
        return fillTemplate(t("hikari::vectorField.summaryNoFinite"), { count });
      }
      if (current.allZero) {
        return fillTemplate(t("hikari::vectorField.summaryAllZero"), { count });
      }
      const format = (value: number): string => {
        try {
          return props.formatValue(value);
        } catch {
          return String(value);
        }
      };
      return fillTemplate(t("hikari::vectorField.summary"), {
        count,
        min: format(current.min),
        max: format(current.max),
        mean: format(current.mean),
        norm: format(current.norm),
      });
    });

    const ariaName = computed(() => props.ariaLabel ?? summary.value);
    const rootStyle = computed<CSSProperties>(() => ({
      "--hk-vector-field-size": `${Math.max(0, props.size)}px`,
    }) as CSSProperties);

    let teardown: (() => void) | null = null;
    let dprMq: MediaQueryList | null = null;

    const listenDpr = (listener: () => void) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
      dprMq?.removeEventListener("change", listener);
      dprMq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprMq.addEventListener("change", listener);
    };

    const paint = () => {
      const plotEl = plot.value;
      if (!plotEl) return;
      const rect = plotEl.getBoundingClientRect();
      const cssSize = Math.min(rect.width, rect.height);
      // Hidden or not yet laid out (SSR hydration, display:none): a silent
      // bail — there is nothing to paint and no library console noise.
      if (cssSize < 2) return;
      const canvasEl = canvas.value;
      if (!canvasEl) return;
      const ctx = canvasEl.getContext("2d");
      if (!ctx) return;
      const ratio = Math.max(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, 1);
      const pixels = Math.max(1, Math.round(cssSize * ratio));
      if (canvasEl.width !== pixels) canvasEl.width = pixels;
      if (canvasEl.height !== pixels) canvasEl.height = pixels;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, cssSize, cssSize);

      const cs = getComputedStyle(plotEl);
      const readInk = (name: string): InkChannels | null => parseInk(cs.getPropertyValue(name));

      const frame = vectorFieldFrame(props.shape);
      const margin = Math.max(1, cssSize * 0.04);
      const radius = cssSize / 2 - margin;
      const centerX = cssSize / 2;
      const centerY = cssSize / 2;
      const frameInk = readInk(INK.frame);
      if (frameInk && radius > 0) {
        ctx.strokeStyle = `rgba(${frameInk[0]}, ${frameInk[1]}, ${frameInk[2]}, 0.55)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (frame.circle) {
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        } else {
          for (const [x1, y1, x2, y2] of frame.edges) {
            ctx.moveTo(centerX + x1 * radius, centerY - y1 * radius);
            ctx.lineTo(centerX + x2 * radius, centerY - y2 * radius);
          }
        }
        ctx.stroke();
      }

      const minRadius = Math.max(0.4, cssSize * 0.008);
      const maxRadius = Math.max(0.9, cssSize * 0.022);
      const buckets: [number, number][][][] = Array.from({ length: 3 }, () =>
        Array.from({ length: BUCKET_COUNT }, () => [] as [number, number][]),
      );
      for (const point of points.value) {
        if (!point.finite) continue;
        const bucket = Math.round(point.magnitude * (BUCKET_COUNT - 1));
        buckets[point.sign + 1][bucket].push([
          centerX + point.x * radius,
          centerY - point.y * radius,
        ]);
      }
      const inks: Array<InkChannels | null> = [
        readInk(INK.negative),
        readInk(INK.zero),
        readInk(INK.positive),
      ];
      // Weakest marks first so strong marks stay readable on top.
      for (const signIndex of [1, 0, 2]) {
        const ink = inks[signIndex];
        if (!ink) continue;
        const marksByBucket = buckets[signIndex];
        for (let bucket = 0; bucket < BUCKET_COUNT; bucket += 1) {
          const marks = marksByBucket[bucket];
          if (marks.length === 0) continue;
          const step = bucket / (BUCKET_COUNT - 1);
          const alpha = MIN_ALPHA + ALPHA_SPAN * step;
          const dotRadius = minRadius + (maxRadius - minRadius) * step;
          ctx.fillStyle = `rgba(${ink[0]}, ${ink[1]}, ${ink[2]}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          for (const [x, y] of marks) {
            ctx.moveTo(x + dotRadius, y);
            ctx.arc(x, y, dotRadius, 0, Math.PI * 2);
          }
          ctx.fill();
        }
      }
      listenDpr(paint);
    };

    onMounted(() => {
      paint();
      listenDpr(paint);
      const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => paint());
      if (ro && plot.value) ro.observe(plot.value);
      const themeObserver =
        typeof MutationObserver === "undefined" ? null : new MutationObserver(() => paint());
      themeObserver?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "data-mode", "class", "style"],
      });
      const hostObserver =
        typeof MutationObserver === "undefined" ? null : new MutationObserver(() => paint());
      if (hostObserver && host.value) {
        hostObserver.observe(host.value, { attributes: true, attributeFilter: ["class", "style"] });
      }
      const onTransitionEnd = (event: TransitionEvent) => {
        const target = event.target as Node | null;
        if (target && host.value && (target === host.value || host.value.contains(target))) paint();
      };
      document.addEventListener("transitionend", onTransitionEnd, true);
      const onResize = () => paint();
      window.addEventListener("resize", onResize);
      teardown = () => {
        dprMq?.removeEventListener("change", paint);
        document.removeEventListener("transitionend", onTransitionEnd, true);
        window.removeEventListener("resize", onResize);
        ro?.disconnect();
        themeObserver?.disconnect();
        hostObserver?.disconnect();
      };
    });
    onBeforeUnmount(() => {
      teardown?.();
      teardown = null;
      dprMq = null;
    });
    watch(() => [props.vector, props.shape, props.size], () => paint(), { flush: "post" });

    return () => (
      <div
        class="hk-vector-field"
        ref={host}
        data-shape={props.shape}
        data-empty={isEmpty.value ? "true" : undefined}
        style={rootStyle.value}
      >
        <div
          class="hk-vector-field-plot"
          ref={plot}
          role="img"
          aria-label={ariaName.value}
        >
          {!isEmpty.value ? (
            <canvas class="hk-vector-field-canvas" ref={canvas} aria-hidden="true" />
          ) : null}
        </div>
        {props.showCaption ? (
          <p
            class="hk-vector-field-caption"
            aria-hidden={isEmpty.value ? "true" : undefined}
          >
            {caption.value}
          </p>
        ) : null}
      </div>
    );
  },
});