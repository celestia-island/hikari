import { defineComponent, h, type PropType, type VNode } from "vue";

import "./HkBrandMark.scss";

/**
 * HkBrandMark — one controlled renderer for third-party brand marks.
 *
 * The mark arrives as normalized SVG markup (provider-registry / a host
 * assets tree) or as an image URL. The component NEVER writes markup into
 * the DOM: the SVG is parsed with `DOMParser`, walked against an allowlist
 * (elements + attributes + paint values), namespaced, and rebuilt as a Vue
 * VNode tree. There is no `v-html` / `innerHTML` / `dangerouslySetInnerHTML`
 * on this path, so a vendor asset can never smuggle script, event handlers,
 * `style`, external references or SMIL mutation primitives into the app.
 *
 * A mark that fails validation falls back to the name initial, never to a
 * half-parsed drawing. Sizes are a closed set so every surface renders the
 * same box: xs 14 / sm 16 / md 20 / lg 24 / xl 32 CSS pixels.
 */

export type BrandMarkSize = "xs" | "sm" | "md" | "lg" | "xl" | "fill";

/** A mark source. `svg` wins over `src` when both are provided. */
export interface BrandMarkSource {
  /** Normalized SVG markup (viewBox required). */
  svg?: string;
  /** Image URL fallback for hosts that serve the asset as a file. */
  src?: string;
  /** Accessible name; also the letter-fallback initial. */
  name?: string;
}

const SIZE_PX: Record<Exclude<BrandMarkSize, "fill">, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

const SVG_NS = "http://www.w3.org/2000/svg";

/** Every element a normalized brand mark may contain. Anything else makes
 *  the whole mark fall back: a partially rendered logo is worse than a
 *  letter, and an unknown element is the signal that the asset bypassed
 *  the registry normalizer. */
const ALLOWED_TAGS = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "defs",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
]);

const ALLOWED_ATTRS = new Set([
  "viewBox",
  "preserveAspectRatio",
  "fill",
  "fill-rule",
  "fill-opacity",
  "clip-rule",
  "clip-path",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-opacity",
  "opacity",
  "transform",
  "d",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "points",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "id",
  "mask",
]);

/** Paint values a normalized mark may carry. `url(#id)` is handled
 *  separately because the id is rewritten below. */
const PAINT = /^(?:currentColor|none|transparent|#[0-9a-fA-F]{3,8}|rgba?\([0-9.,%\s/]+\)|hsla?\([0-9.,%\s/]+\))$/;
const URL_PAINT = /^url\(#([^)\s]+)\)$/;
const ID = /^[A-Za-z_][A-Za-z0-9_.:-]*$/;
const PATH_DATA = /^[MmZzLlHhVvCcSsQqTtAa0-9eE,+.\-\s]+$/;
const TRANSFORM = /^[A-Za-z0-9(),.+\-\s]+$/;
const NUMERIC = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?%?$/;
const VIEW_BOX = /^-?\d+(?:\.\d+)?(?:\s*,?\s*-?\d+(?:\.\d+)?){3}$/;

interface SvgNode {
  tag: string;
  attrs: Record<string, string>;
  children: SvgNode[];
}

const MAX_SVG_BYTES = 64 * 1024;
const MAX_DEPTH = 32;
const MAX_NODES = 512;
const parseCache = new Map<string, SvgNode | null>();

/** FNV-1a, base36: short, dependency-free, and enough to namespace ids
 *  per distinct asset. Identical markup shares one namespace (the same
 *  gradient definition is identical), different assets never collide. */
function hashText(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function paintAllowed(value: string): boolean {
  return PAINT.test(value) || URL_PAINT.test(value);
}

function attrValueAllowed(name: string, value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  switch (name) {
    case "id":
      return ID.test(trimmed);
    case "d":
    case "points":
      return PATH_DATA.test(trimmed);
    case "transform":
    case "gradientTransform":
      return TRANSFORM.test(trimmed) && !trimmed.includes("url");
    case "fill":
    case "stroke":
    case "stop-color":
      return paintAllowed(trimmed);
    case "fill-rule":
    case "clip-rule":
      return trimmed === "nonzero" || trimmed === "evenodd";
    case "clip-path":
    case "mask":
      return trimmed === "none" || URL_PAINT.test(trimmed);
    case "stroke-linecap":
      return ["butt", "round", "square"].includes(trimmed);
    case "stroke-linejoin":
      return ["miter", "round", "bevel"].includes(trimmed);
    case "gradientUnits":
      return trimmed === "userSpaceOnUse" || trimmed === "objectBoundingBox";
    case "viewBox":
      return VIEW_BOX.test(trimmed);
    case "preserveAspectRatio":
      return /^[A-Za-z\s]+$/.test(trimmed);
    case "offset":
      return /^(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(trimmed);
    default:
      return NUMERIC.test(trimmed);
  }
}

function readNode(node: Element, depth: number, budget: { nodes: number }): SvgNode | null {
  if (depth > MAX_DEPTH) return null;
  budget.nodes += 1;
  if (budget.nodes > MAX_NODES) return null;
  if (!ALLOWED_TAGS.has(node.localName)) return null;
  const attrs: Record<string, string> = {};
  for (const attr of Array.from(node.attributes)) {
    if (!ALLOWED_ATTRS.has(attr.name)) continue;
    if (!attrValueAllowed(attr.name, attr.value)) return null;
    attrs[attr.name] = attr.value.trim();
  }
  const children: SvgNode[] = [];
  for (const child of Array.from(node.children)) {
    const parsed = readNode(child, depth + 1, budget);
    if (!parsed) return null;
    children.push(parsed);
  }
  return { tag: node.localName, attrs, children };
}

function rewriteUrl(value: string, ids: Map<string, string>): string | null {
  const match = URL_PAINT.exec(value);
  if (!match) return value;
  const target = ids.get(match[1]!);
  return target ? `url(#${target})` : null;
}

function rewriteIds(node: SvgNode, ids: Map<string, string>): boolean {
  const next: Record<string, string> = {};
  for (const [name, value] of Object.entries(node.attrs)) {
    if (name === "id") {
      const target = ids.get(value);
      if (!target) return false;
      next[name] = target;
      continue;
    }
    if (name === "fill" || name === "stroke" || name === "stop-color" || name === "clip-path" || name === "mask") {
      const rewritten = rewriteUrl(value, ids);
      if (rewritten === null) return false;
      next[name] = rewritten;
      continue;
    }
    next[name] = value;
  }
  node.attrs = next;
  return node.children.every((child) => rewriteIds(child, ids));
}

/** Parse + sanitize one normalized SVG. Returns `null` on any violation so
 *  the caller can fall back instead of drawing partial artwork. */
export function parseBrandSvg(svg: string): SvgNode | null {
  if (typeof DOMParser === "undefined") return null;
  if (!svg || svg.length > MAX_SVG_BYTES) return null;
  const cached = parseCache.get(svg);
  if (cached !== undefined) return cached;
  let parsed: SvgNode | null = null;
  try {
    const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
    const root = doc.documentElement;
    if (!root || root.localName !== "svg" || doc.querySelector("parsererror")) {
      parsed = null;
    } else {
      const tree = readNode(root, 0, { nodes: 0 });
      if (!tree) {
        parsed = null;
      } else {
        const prefix = `hkb${hashText(svg)}-`;
        const ids = new Map<string, string>();
        const collect = (node: SvgNode): void => {
          const id = node.attrs.id;
          if (id) ids.set(id, `${prefix}${id}`);
          node.children.forEach(collect);
        };
        collect(tree);
        parsed = rewriteIds(tree, ids) ? tree : null;
      }
    }
  } catch {
    parsed = null;
  }
  if (parseCache.size > 256) parseCache.clear();
  parseCache.set(svg, parsed);
  return parsed;
}

function renderNode(node: SvgNode): VNode {
  return h(
    node.tag,
    { ...node.attrs },
    node.children.length ? node.children.map(renderNode) : undefined,
  );
}

export default defineComponent({
  name: "HkBrandMark",
  props: {
    /** Normalized SVG markup (wins over `src`). */
    svg: { type: String, default: "" },
    /** Image URL alternative; the renderer stays an inert <img>. */
    src: { type: String, default: "" },
    /** Accessible name; its first character is the fallback initial. */
    name: { type: String, default: "" },
    size: {
      type: String as PropType<BrandMarkSize>,
      default: "sm",
    },
    /** Inside a labelled tile the title already names the mark. */
    decorative: { type: Boolean, default: false },
  },
  setup(props) {
    return () => {
      const pixel = props.size === "fill" ? null : (SIZE_PX[props.size] ?? SIZE_PX.sm);
      const label = props.name.trim();
      const hidden = props.decorative || !label;
      const tree = props.svg ? parseBrandSvg(props.svg) : null;
      let content: VNode;
      if (tree) {
        content = h(
          "svg",
          {
            ...tree.attrs,
            class: "hk-brand-mark-svg",
            xmlns: SVG_NS,
            width: "100%",
            height: "100%",
            "aria-hidden": "true",
            focusable: "false",
          },
          tree.children.length ? tree.children.map(renderNode) : undefined,
        );
      } else if (props.src) {
        content = h("img", {
          class: "hk-brand-mark-img",
          src: props.src,
          alt: hidden ? "" : label,
          loading: "lazy",
          decoding: "async",
        });
      } else {
        content = h(
          "span",
          { class: "hk-brand-mark-fallback", "aria-hidden": "true" },
          label ? label.charAt(0).toUpperCase() : "?",
        );
      }
      return h(
        "span",
        {
          class: ["hk-brand-mark", `hk-brand-mark-${props.size}`],
          style: pixel === null ? undefined : { width: `${pixel}px`, height: `${pixel}px` },
          role: hidden ? undefined : "img",
          "aria-label": hidden ? undefined : label,
          "aria-hidden": hidden ? "true" : undefined,
        },
        [content],
      );
    };
  },
});
