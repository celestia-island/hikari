/**
 * exportSvg.ts — serialize a graph view to a standalone SVG document.
 *
 * A graph's world model is already plain data: `BoardNodeRect` boxes, edges
 * that address those boxes by id, and the board's own camera triple. This
 * module turns that model, a frame and a set of already-resolved theme values
 * into ONE SVG markup string that carries everything a viewer needs — no
 * stylesheet, no script, no external reference, no DOM, no clock.
 *
 * The sibling of this file is `components/trendGeometry.ts`, whose
 * `renderTrendChartSvg` pre-renders one chart the same way; it can lean on the
 * page's theme CSS because its string is always inlined into a themed page. An
 * EXPORTED graph leaves the page — a `.svg` file, a `data:` URL handed to
 * `<img>`, a clipboard payload — and nothing inside it can resolve
 * `var(--color-surface)` any more. Every color here is therefore a
 * presentation attribute and every value is passed IN (`GraphSvgTheme`); this
 * module never reads the document and never calls `getComputedStyle`, which is
 * also what lets it run in a worker, a test or a server-side renderer
 * unchanged.
 *
 * What a consumer may lean on:
 *
 *  - `graphSvgViewBox` is the inverse of `boardCamera.ts`'s own mapping
 *    (`screen = world·k + (x, y)`): the world rect a `viewport`-sized frame
 *    shows through `camera`. The root `<svg>` carries that rect as `viewBox`
 *    and the frame's pixel size as `width`/`height`, so the document is
 *    camera-faithful AND resolution-independent — rasterize it at 2× and the
 *    geometry is the same, which is what the PNG half of an export needs.
 *    Stroke widths stay in WORLD units, exactly as the board draws them (its
 *    edge layer lives inside the camera-transformed world element).
 *  - routes are `utils/boardEdges.ts`' own builders: `boardAnchor` on both
 *    ends, `boardFanOrdinals` for the 天女散花 fan spread, `boardViaPath`
 *    through the junction centers, `boardEdgeMidpoint` for a caption, and the
 *    board's default style `"orthogonal"`. The anchor/tangent pass mirrors
 *    HkBoard.tsx's own `edgePaths` computed; if that pass changes, this one
 *    has to be re-mirrored. The unit tests pin the DELEGATION to boardEdges'
 *    builders; the equality with the component is pinned model by model in
 *    `exportSvg.mirror.contract.test.ts`, which mounts the board.
 *  - a node is a `<rect>` plus a `<text>` caption, NOT a `<foreignObject>`.
 *    The board's node layer is HTML — one `div` per node, styled by
 *    `.hk-board-node-shell` — so a foreignObject replica would be a second
 *    copy of that CSS in a file that has no CSS to apply, and foreignObject is
 *    the one SVG element rasterizers are most likely to refuse.
 *  - one escape (`escapeSvgText`) covers text content and attribute values
 *    alike, the rule `trendGeometry.ts` states: the extra entities are valid
 *    in both positions, so there is no second code path to forget. Node and
 *    edge ids ride `data-node-id` / `data-edge-id` and NOT `id`: an SVG `id`
 *    lives in a document-wide namespace that `url(#…)` resolves against, and a
 *    model's key is only unique inside its own document.
 *  - deterministic: one number formatter (two decimals), no clock, no
 *    randomness, no per-instance sequence — two calls with the same model
 *    produce byte-identical strings.
 *  - well-formed by construction: every character a host supplies passes ONE
 *    escape that also enforces XML 1.0's `Char` production — a C0 control (a
 *    log line, a syslog payload) becomes U+FFFD, a TAB / LF / CR becomes a
 *    character reference so an id survives attribute-value normalisation.
 *    A document carrying such a character is not an SVG; it is a file a
 *    parser refuses, and a lone surrogate also breaks the `data:` channel.
 *  - a frame whose world extent rounds to zero in the `viewBox` is REFUSED
 *    rather than serialised: SVG 1.1 §7.7 disables rendering for a zero
 *    `viewBox` dimension, so the alternative would be a well-formed blank
 *    file.
 *
 * What is NOT here, on purpose:
 *
 *  - arrowheads, per-edge ink and dashes: appearance is the board's
 *    `BoardEdgeInput`, not part of a graph model, so the export never invents
 *    it. `edgeStrokeWidth` is the only edge appearance knob and it is a theme
 *    value like the rest.
 *  - caption clamping: the board clamps a shell with CSS `overflow`, which SVG
 *    text cannot do without a per-node `<clipPath>`. A clip needs an id, and a
 *    deterministic exporter cannot mint unique ids per export — two strings
 *    inlined into one page would collide and clip each other's boxes. A
 *    caption wider than its box therefore spills.
 *  - shadows, the grid, the minimap, hover/press states: chrome, not content.
 *  - `var()` resolution: pass resolved colors. A `var(--color-surface)` handed
 *    in is emitted verbatim and resolves to nothing outside the page.
 *  - a coordinate ceiling: like `graphDocument.ts`, an absurd-but-finite
 *    coordinate is a LAYOUT problem, not a refusal. The formatter's scaling
 *    only overflows at `Number.MAX_VALUE / 100` (the fallback below), and the
 *    exponent spelling is `String()`'s own choice for large doubles, not a
 *    rule of this module.
 *
 * Pure functions only — no Vue import, no DOM, no dependency.
 */

import { type BoardCamera, type BoardRect, type BoardViewport } from "../utils/boardCamera";
import {
  boardAnchor,
  boardAnchorNormal,
  boardEdgeMidpoint,
  boardFanOrdinals,
  boardViaPath,
  type BoardAnchorMode,
  type BoardEdgeStyle,
  type BoardNodeRect,
  type BoardPoint,
  type BoardTangents,
} from "../utils/boardEdges";

/** The SVG namespace — the one attribute that makes a string a standalone
 *  document (a file, a `data:` URL) instead of markup that only works when it
 *  happens to be inlined into HTML. */
export const GRAPH_SVG_NAMESPACE = "http://www.w3.org/2000/svg";

/** The type stack a standalone SVG has to NAME: an exported file inherits no
 *  page font, so the generic system stack is the only default that renders
 *  anywhere; a host that wants its own type passes `fontFamily`. */
export const GRAPH_SVG_FONT_FAMILY = "system-ui, sans-serif";

/** Corner radius of a node box, world px — `.hk-board-node-shell`'s
 *  `border-radius: var(--radius-sm)`, and `--radius-sm` is `4px`
 *  (`styles/theme/scale.scss:44` — the sheet `styles/index.scss` actually
 *  `@use`s; `src/scale.scss` is the legacy twin). */
export const GRAPH_SVG_NODE_RADIUS = 4;

/** Node box border width, world px — the shell's `border: 1px solid`. */
export const GRAPH_SVG_NODE_STROKE_WIDTH = 1;

/** Node caption size, world px — the shell's `font-size: var(--text-2xs)`,
 *  and `--text-2xs` is `0.625rem` (`styles/theme/scale.scss:33`), i.e. 10px at
 *  the 16px root the scale assumes. */
export const GRAPH_SVG_NODE_FONT_SIZE = 10;

/** Edge stroke width, world px — the board's own edge default
 *  (`width: e.width ?? 1.5` in HkBoard.tsx's edge pass). */
export const GRAPH_SVG_EDGE_STROKE_WIDTH = 1.5;

/** Edge caption size, world px — `.hk-board-edge-label { font-size: 12px }`
 *  (HkBoard.scss:74). */
export const GRAPH_SVG_EDGE_FONT_SIZE = 12;

/** One indentation step of the emitted markup (readability only: whitespace
 *  BETWEEN elements is insignificant to a renderer). */
const INDENT = "  ";

/**
 * A node the export paints: the board's own `BoardNodeRect` plus the key
 * edges address it by.
 *
 * `hidden` is a junction (typically a zero-size rect): it routes edges and
 * paints nothing, which is how the layered layouts bake right-angle turns
 * into the graph. `kind` and `passthrough` are live-surface flags — they
 * decide which host slot paints a node and whether a press falls through — so
 * neither changes what a static export draws, and neither is in this input.
 */
export interface GraphSvgNode extends BoardNodeRect {
  /** Document-unique id; edges address nodes by it. */
  id: string;
  /** Caption centered in the box; absent (or empty) paints no text. */
  label?: string;
  /** Invisible junction node — routes edges, paints nothing. */
  hidden?: boolean;
}

/**
 * An edge: topology, routing and caption — no appearance (see the header).
 * Both ends and every `via` id have to be declared in `nodes`; an edge that
 * addresses a node the model does not declare is refused rather than dropped.
 */
export interface GraphSvgEdge {
  /** Document-unique id; the fan ordinals are keyed by it. */
  id: string;
  /** Source node id. */
  from: string;
  /** Target node id. */
  to: string;
  /** Junction node ids the route passes through (their centers). */
  via?: string[];
  /** Route style; absent means the board's own default, `"orthogonal"`. */
  style?: BoardEdgeStyle;
  /** Where on the source border the route leaves; default `"center"`. */
  anchorFrom?: BoardAnchorMode;
  /** Where on the target border the route arrives; default `"center"`. */
  anchorTo?: BoardAnchorMode;
  /** Caption painted at the route's midpoint. */
  label?: string;
}

/**
 * The values an exported document cannot inherit: the five colors are
 * REQUIRED and have to be RESOLVED colors (a `var()` reference would be
 * emitted verbatim and resolve to nothing in a file with no stylesheet).
 *
 * The geometry knobs are optional and default to the board's own CSS numbers
 * (the `GRAPH_SVG_*` constants above), so a host that passes only colors gets
 * the surface it came from. All of them are world px, like the model.
 */
export interface GraphSvgTheme {
  /** Node box fill. */
  nodeFill: string;
  /** Node box border. */
  nodeStroke: string;
  /** Node caption ink. */
  nodeInk: string;
  /** Edge stroke ink. */
  edgeStroke: string;
  /** Edge caption ink. */
  edgeInk: string;
  /** Frame fill painted under everything; absent leaves the frame
   *  transparent, which is what a rasterized PNG usually wants. */
  background?: string;
  /** Caption type stack; default `GRAPH_SVG_FONT_FAMILY`. */
  fontFamily?: string;
  /** Node box corner radius; default `GRAPH_SVG_NODE_RADIUS`. */
  nodeRadius?: number;
  /** Node box border width; default `GRAPH_SVG_NODE_STROKE_WIDTH`. */
  nodeStrokeWidth?: number;
  /** Node caption size; default `GRAPH_SVG_NODE_FONT_SIZE`. */
  nodeFontSize?: number;
  /** Edge stroke width; default `GRAPH_SVG_EDGE_STROKE_WIDTH`. */
  edgeStrokeWidth?: number;
  /** Edge caption size; default `GRAPH_SVG_EDGE_FONT_SIZE`. */
  edgeFontSize?: number;
}

/**
 * Everything an export needs: the model, the frame it is taken through, and
 * the values it cannot inherit.
 *
 * `camera` + `viewport` are the board's own pair (`BoardCamera` /
 * `BoardViewport`), so a host that just read them off the surface needs no
 * conversion — and an export taken through the live camera is the view the
 * person is looking at.
 */
export interface GraphSvgInput {
  /** Visible boxes and junctions, in paint order. */
  nodes: readonly GraphSvgNode[];
  /** Routes, painted under the nodes in model order. */
  edges: readonly GraphSvgEdge[];
  /** The camera the export is taken through. */
  camera: BoardCamera;
  /** The frame it fills, in screen px (the board's own `BoardViewport`). */
  viewport: BoardViewport;
  /** Resolved values this document cannot inherit from a page. */
  theme: GraphSvgTheme;
}

/** A finite number, or a refusal naming the field. */
function requireFinite(value: number, what: string): void {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${what} must be a finite number, got ${String(value)}`);
  }
}

/** A finite extent at or above zero (a zero-size box is the board's own
 *  degenerate junction, so zero is legal), or a refusal naming the field. */
function requireExtent(value: number, what: string): number {
  requireFinite(value, what);
  if (value < 0) {
    throw new TypeError(`${what} must be at or above 0, got ${String(value)}`);
  }
  return value;
}

/**
 * The world rect a `viewport`-sized frame shows through `camera`: the inverse
 * of `screen = world·k + (x, y)` applied to the frame's corners, i.e.
 * `world = (screen - (x, y)) / k`.
 *
 * Refuses a frame it cannot invert — a non-finite triple, a zoom of zero or
 * below (no inverse), a frame with no extent — because the answer is the
 * document's whole coordinate system.
 */
export function graphSvgViewBox(camera: BoardCamera, viewport: BoardViewport): BoardRect {
  const who = "graphSvgViewBox";
  requireFinite(camera.x, `${who}: camera.x`);
  requireFinite(camera.y, `${who}: camera.y`);
  requireFinite(camera.k, `${who}: camera.k`);
  if (!(camera.k > 0)) {
    throw new TypeError(`${who}: camera.k must be greater than 0, got ${String(camera.k)}`);
  }
  requireFinite(viewport.w, `${who}: viewport.w`);
  requireFinite(viewport.h, `${who}: viewport.h`);
  if (!(viewport.w > 0) || !(viewport.h > 0)) {
    throw new TypeError(
      `${who}: viewport.w and viewport.h must be greater than 0, got ${String(viewport.w)} x ${String(viewport.h)}`,
    );
  }
  const k = camera.k;
  // `0 - x` rather than `-x`: a zero pan has to come back as +0, not -0, or
  // a caller comparing the rect to a literal 0 sees a difference it cannot
  // explain.
  const rect: BoardRect = {
    x: (0 - camera.x) / k,
    y: (0 - camera.y) / k,
    w: viewport.w / k,
    h: viewport.h / k,
  };
  // A subnormal zoom (k down to 5e-324) is positive and finite, yet the
  // quotients overflow: the frame is legal and the inverse is not. Every
  // component is re-checked rather than trusting the input guards.
  requireFinite(rect.x, `${who}: the inverse frame left`);
  requireFinite(rect.y, `${who}: the inverse frame top`);
  requireFinite(rect.w, `${who}: the inverse frame width`);
  requireFinite(rect.h, `${who}: the inverse frame height`);
  return rect;
}

/**
 * The rect an id addresses, or a refusal. An edge that names an undeclared
 * node cannot be drawn, and DROPPING it would turn a broken model into a
 * plausible-looking file. (The BOARD skips such an edge: a live surface
 * redraws as soon as its model changes, while a file is a snapshot nobody
 * re-checks — so the export refuses instead.)
 */
function declaredNode(
  rects: ReadonlyMap<string, BoardNodeRect>,
  id: string,
  what: string,
): BoardNodeRect {
  const rect = rects.get(id);
  if (rect === undefined) {
    throw new TypeError(`${what} names a node the model does not declare: ${JSON.stringify(id)}`);
  }
  return rect;
}

/**
 * Unit vector from `p` toward `q` (the +x axis when the two coincide) — the
 * helper HkBoard.tsx keeps private for its own edge pass. NOT
 * `boardAxisTangent`: that one snaps to the dominant travel axis and is the
 * fallback a route without border normals uses, a different rule.
 */
function unitToward(p: BoardPoint, q: BoardPoint): BoardPoint {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy);
  return len > 1e-9 ? { x: dx / len, y: dy / len } : { x: 1, y: 0 };
}

/** One resolved route: the `d` the document paints, its caption and where the
 *  caption sits. */
interface GraphSvgRoute {
  path: string;
  label: string | undefined;
  labelAt: BoardPoint;
}

/**
 * Resolve one edge into a path string — the same pass HkBoard.tsx runs over
 * its own edges: anchors on both borders (fan-spread when the source feeds
 * several routes), the junction centers as via points, border-normal
 * tangents so a bezier leaves and arrives along the border it touches, and
 * the board's default style.
 */
function resolveRoute(
  edge: GraphSvgEdge,
  what: string,
  rects: ReadonlyMap<string, BoardNodeRect>,
  fan: ReadonlyMap<string, { index: number; count: number }>,
): GraphSvgRoute {
  const from = declaredNode(rects, edge.from, `${what}.from`);
  const to = declaredNode(rects, edge.to, `${what}.to`);
  const viaCenters: BoardPoint[] = (edge.via ?? []).map((id, index) => {
    const rect = declaredNode(rects, id, `${what}.via[${index}]`);
    return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
  });
  const fromCenter: BoardPoint = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  const toCenter: BoardPoint = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
  const ordinal = fan.get(edge.id) ?? { index: 0, count: 1 };
  const a = boardAnchor(from, edge.anchorFrom ?? "center", toCenter, ordinal.index, ordinal.count);
  const b = boardAnchor(to, edge.anchorTo ?? "center", fromCenter, ordinal.index, ordinal.count);
  // A bezier must leave and arrive along the border normal of the anchor it
  // sits on (that end tangent is what an `orient="auto"` arrowhead rotates
  // to). Only the rect owner knows which border that is; a junction has none
  // and falls back to the leg's travel axis.
  const leave = unitToward(a, viaCenters[0] ?? b);
  const arrive = unitToward(viaCenters[viaCenters.length - 1] ?? a, b);
  const arriveOut = boardAnchorNormal(to, b, { x: 0 - arrive.x, y: 0 - arrive.y });
  const tangents: BoardTangents = {
    from: boardAnchorNormal(from, a, leave) ?? undefined,
    to: arriveOut === null ? undefined : { x: 0 - arriveOut.x, y: 0 - arriveOut.y },
  };
  const style: BoardEdgeStyle = edge.style ?? "orthogonal";
  const route: GraphSvgRoute = {
    path: boardViaPath(a, viaCenters, b, style, tangents),
    label: edge.label === undefined || edge.label === "" ? undefined : edge.label,
    labelAt: boardEdgeMidpoint(a, viaCenters, b, style, tangents),
  };
  // `boardViaPath` writes numbers this module never formats: its own rounding
  // multiplies by ten, and a pair of finite anchors a double-range apart
  // (x = ±1e308) overflows that step. Refuse rather than ship `NaN` in a `d`.
  if (/NaN|Infinity/.test(route.path)) {
    throw new TypeError(
      `${what}.path is not a finite route (the edge geometry overflows the double range): ${route.path}`,
    );
  }
  return route;
}

/**
 * The export: model + frame + theme → one SVG markup string.
 *
 * The string is a whole document body with no XML prolog and no DOCTYPE, so
 * the same bytes work as a `.svg` file, as a `data:image/svg+xml,` payload
 * and inline in an HTML page. Layers are painted in the board's own order:
 * edges, then the (non-hidden) node boxes, then the edge captions — so a
 * route's end disappears under the box it lands on instead of drawing a stub
 * across it, and a caption never loses a hiding contest with a box (the defect
 * class `HkBoard.tsx:356-358` records: its chips live ABOVE the node layer).
 *
 * Refuses (a `TypeError`, not a refusal value) five classes, all PROPERTIES OF
 * THE ARGUMENT — a string return has no channel to report them in, the same
 * split `graphDocument.ts` makes for its own argument (data gets a problem,
 * code gets a `TypeError`):
 *
 *  1. a frame `graphSvgViewBox` cannot invert (zoom at or below zero, no
 *     extent);
 *  2. a frame that would serialise with a zero dimension (width, height or
 *     either `viewBox` extent rounding to `0`);
 *  3. a node extent below zero;
 *  4. an edge naming a node the model does not declare;
 *  5. DERIVED geometry that overflows the double range — a route's `d`, or a
 *     node caption's computed centre. The same model can therefore export
 *     fine without a label and refuse with one: the centre is
 *     `x + w / 2` in doubles, and a node wide enough to push that past
 *     `Number.MAX_VALUE` has a caption position and no drawable one.
 */
export function exportGraphSvg(input: GraphSvgInput): string {
  const who = "exportGraphSvg";
  const box = graphSvgViewBox(input.camera, input.viewport);
  const theme = input.theme;
  const fontFamily = theme.fontFamily ?? GRAPH_SVG_FONT_FAMILY;
  const nodeRadius = formatNumber(
    requireExtent(theme.nodeRadius ?? GRAPH_SVG_NODE_RADIUS, `${who}: theme.nodeRadius`),
    `${who}: theme.nodeRadius`,
  );
  const nodeStrokeWidth = formatNumber(
    requireExtent(theme.nodeStrokeWidth ?? GRAPH_SVG_NODE_STROKE_WIDTH, `${who}: theme.nodeStrokeWidth`),
    `${who}: theme.nodeStrokeWidth`,
  );
  const nodeFontSize = formatNumber(
    requireExtent(theme.nodeFontSize ?? GRAPH_SVG_NODE_FONT_SIZE, `${who}: theme.nodeFontSize`),
    `${who}: theme.nodeFontSize`,
  );
  const edgeStrokeWidth = formatNumber(
    requireExtent(theme.edgeStrokeWidth ?? GRAPH_SVG_EDGE_STROKE_WIDTH, `${who}: theme.edgeStrokeWidth`),
    `${who}: theme.edgeStrokeWidth`,
  );
  const edgeFontSize = formatNumber(
    requireExtent(theme.edgeFontSize ?? GRAPH_SVG_EDGE_FONT_SIZE, `${who}: theme.edgeFontSize`),
    `${who}: theme.edgeFontSize`,
  );
  const nodeFill = escapeSvgText(theme.nodeFill);
  const nodeStroke = escapeSvgText(theme.nodeStroke);
  const nodeInk = escapeSvgText(theme.nodeInk);
  const edgeStroke = escapeSvgText(theme.edgeStroke);
  const edgeInk = escapeSvgText(theme.edgeInk);
  const fontStack = escapeSvgText(fontFamily);

  // The box index is built from the WHOLE model (junctions included): a
  // hidden node still anchors the routes that pass through it.
  const rects = new Map<string, BoardNodeRect>();
  for (let index = 0; index < input.nodes.length; index += 1) {
    const node = input.nodes[index];
    const at = `${who}: nodes[${index}]`;
    requireFinite(node.x, `${at}.x`);
    requireFinite(node.y, `${at}.y`);
    requireExtent(node.w, `${at}.w`);
    requireExtent(node.h, `${at}.h`);
    rects.set(node.id, node);
  }
  const fan = boardFanOrdinals(input.edges);

  const boxX = formatNumber(box.x, `${who}: frame left`);
  const boxY = formatNumber(box.y, `${who}: frame top`);
  const boxW = formatNumber(box.w, `${who}: frame width`);
  const boxH = formatNumber(box.h, `${who}: frame height`);
  // A frame whose width, height or `viewBox` extent rounds away is not
  // drawable: SVG 1.1 §7.7 disables rendering for a zero `viewBox` dimension,
  // and a root `width` / `height` of 0 paints nothing either. Two shapes, both
  // pinned as test arms: the zoomed-out side (800 x 600 at k = 250000 is a
  // 0.0032 x 0.0024 world frame, both viewBox dimensions 0 — 0.005 itself
  // rounds UP to 0.01, so the boundary sits just past k = 1.2e5), and the
  // sub-pixel frame (0.004 x 600 at k = 0.2 prints `width="0"` while its
  // viewBox still has extent). `graphSvgViewBox` refuses a frame it cannot
  // INVERT; this is the same rule one step later, for a frame that inverts
  // fine but serialises to nothing.
  const frameW = formatNumber(input.viewport.w, `${who}: viewport.w`);
  const frameH = formatNumber(input.viewport.h, `${who}: viewport.h`);
  if (frameW === "0" || frameH === "0" || boxW === "0" || boxH === "0") {
    throw new TypeError(
      `${who}: the frame would serialise to ${frameW} x ${frameH} px with a viewBox of ${boxW} x ${boxH}, and a zero dimension disables rendering (SVG 1.1 §7.7) — pass a larger viewport or a smaller zoom`,
    );
  }
  const lines: string[] = [
    `<svg xmlns="${GRAPH_SVG_NAMESPACE}" width="${frameW}" height="${frameH}" viewBox="${boxX} ${boxY} ${boxW} ${boxH}">`,
  ];
  if (theme.background !== undefined) {
    lines.push(
      `${INDENT}<rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" fill="${escapeSvgText(theme.background)}"/>`,
    );
  }
  // Edge captions are collected here and emitted AFTER the node pass: the board
  // puts its caption chips above the node layer (HkBoard.tsx:356-358), and a
  // caption that loses a hiding contest with a box is the defect class that
  // comment records.
  const captionLines: string[] = [];
  for (let index = 0; index < input.edges.length; index += 1) {
    const edge = input.edges[index];
    const route = resolveRoute(edge, `${who}: edges[${index}]`, rects, fan);
    lines.push(`${INDENT}<g data-edge-id="${escapeSvgText(edge.id)}">`);
    lines.push(
      `${INDENT}${INDENT}<path d="${escapeSvgText(route.path)}" fill="none" stroke="${edgeStroke}" stroke-width="${edgeStrokeWidth}" stroke-linecap="round"/>`,
    );
    lines.push(`${INDENT}</g>`);
    if (route.label !== undefined) {
      captionLines.push(
        `${INDENT}${caption(route.label, route.labelAt, edgeInk, fontStack, edgeFontSize, `${who}: edges[${index}] caption`, edge.id)}`,
      );
    }
  }
  for (let index = 0; index < input.nodes.length; index += 1) {
    const node = input.nodes[index];
    if (node.hidden === true) continue;
    const at = `${who}: nodes[${index}]`;
    const center: BoardPoint = { x: node.x + node.w / 2, y: node.y + node.h / 2 };
    lines.push(`${INDENT}<g data-node-id="${escapeSvgText(node.id)}">`);
    lines.push(
      `${INDENT}${INDENT}<rect x="${formatNumber(node.x, `${at}.x`)}" y="${formatNumber(node.y, `${at}.y`)}" width="${formatNumber(node.w, `${at}.w`)}" height="${formatNumber(node.h, `${at}.h`)}" rx="${nodeRadius}" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="${nodeStrokeWidth}"/>`,
    );
    if (node.label !== undefined && node.label !== "") {
      lines.push(`${INDENT}${INDENT}${caption(node.label, center, nodeInk, fontStack, nodeFontSize, `${at} caption`)}`);
    }
    lines.push(`${INDENT}</g>`);
  }
  for (const line of captionLines) {
    lines.push(line);
  }
  lines.push("</svg>");
  return lines.join("\n");
}

/**
 * One centered caption element. `dominant-baseline="central"` puts the
 * font's em box center on `at.y`, which is the vertical centering the board
 * gets from flexbox — and it is a presentation attribute every SVG renderer
 * honours, unlike the CSS alignment a foreignObject would have needed.
 */
function caption(
  text: string,
  at: BoardPoint,
  ink: string,
  fontStack: string,
  fontSize: string,
  what: string,
  edgeId?: string,
): string {
  // An edge caption sits outside its edge group (it is painted above the boxes),
  // so it carries its own `data-edge-id` instead.
  const id = edgeId === undefined ? "" : ` data-edge-id="${escapeSvgText(edgeId)}"`;
  return `<text${id} x="${formatNumber(at.x, `${what} x`)}" y="${formatNumber(at.y, `${what} y`)}" fill="${ink}" font-family="${fontStack}" font-size="${fontSize}" text-anchor="middle" dominant-baseline="central">${escapeSvgText(text)}</text>`;
}

/**
 * One number formatter for every number THIS MODULE writes, so no forgotten
 * field can emit `NaN` or `Infinity` into the file, and two decimals are
 * enough precision for a px-scale export.
 *
 * Path data is the exception, and it is a real one: `route.path` comes out of
 * `utils/boardEdges.ts` already rounded (its own 0.1 rung) and is written into
 * `d` verbatim. That builder can still overflow the double range for finite
 * anchors — its rounding multiplies by ten — so the finished string is checked
 * for the two non-finite spellings before it enters the attribute (see
 * `resolveRoute`). Anything else would be a number the board itself draws.
 *
 * A negative zero needs no rule of its own: the rounded value may be `-0`,
 * and `String(-0)` is already `"0"`, so the attribute never reads `-0`.
 */
function formatNumber(value: number, what: string): string {
  requireFinite(value, what);
  const scaled = value * 100;
  // The scaling overflows only past `Number.MAX_VALUE / 100`
  // (1.7976931348623156e306), i.e. `value * 100` becomes `Infinity`; there the
  // value keeps its own form instead of printing `Infinity` into an attribute.
  // The EXPONENT spelling is not this branch's doing: `String()` picks it on
  // its own for large doubles (measured: 1e21 prints as 999999999999999900000,
  // 1e22 as `1e+22`). No coordinate ceiling is imposed here — an absurd but
  // finite coordinate is a layout problem, not a refusal.
  const rounded = Number.isFinite(scaled) ? Math.round(scaled) / 100 : value;
  return `${rounded}`;
}

/**
 * One escape for every value that enters the markup: XML's five special
 * characters, the two characters an attribute value normalises away, and the
 * code points XML 1.0's `Char` production cannot represent at all.
 *
 * Text content and attribute values share this ONE path — the rule
 * `trendGeometry.ts` states (the extra entities are valid in both positions,
 * so there is no second function to forget). It is also the only place
 * well-formedness can be lost: every character a host supplies (a node id, a
 * caption, a theme color, a font stack) arrives here, and nothing else in the
 * document is anything but digits and markup this module writes itself.
 *
 * Three rules, and why each one is here:
 *
 *  - the five XML specials become entities;
 *  - a TAB, LF or CR becomes a CHARACTER REFERENCE instead of a literal: an
 *    attribute value's literal TAB / LF / CR is normalised to a space by the
 *    parser (and every literal CR in the document is folded to LF), so a
 *    literal one would silently rewrite the `data-node-id` / `data-edge-id` a
 *    host reads back;
 *  - anything outside XML 1.0's `Char` production becomes U+FFFD: the C0
 *    controls a log line or a syslog message carries (0x00-0x08, 0x0B, 0x0C,
 *    0x0E-0x1F), U+FFFE, U+FFFF, and a lone surrogate half. A document
 *    carrying one of those is not an SVG any parser will accept, and a lone
 *    surrogate additionally breaks the `data:` channel this file promises:
 *    `encodeURIComponent` raises `URIError` on it. That is the channel this
 *    escape restores. A base64 payload needs its own UTF-8 step for ANY
 *    non-Latin-1 text (U+FFFD included), so `btoa` is not this rule's job.
 *
 * Note for whoever adds a test here: this environment's `DOMParser`
 * (happy-dom) accepts a C0 control in a text node and still hands back a
 * parsed document, so "parse it and expect no error" is NOT a gate. The gate
 * is the code-point whitelist scan in `exportSvg.test.ts`.
 */
function escapeSvgText(value: string): string {
  let escaped = "";
  for (const character of value) {
    switch (character) {
      case "&":
        escaped += "&amp;";
        break;
      case "<":
        escaped += "&lt;";
        break;
      case ">":
        escaped += "&gt;";
        break;
      case '"':
        escaped += "&quot;";
        break;
      case "'":
        escaped += "&apos;";
        break;
      default: {
        const point = character.codePointAt(0) ?? 0;
        if (point === 0x09 || point === 0x0a || point === 0x0d) {
          escaped += `&#${point};`;
        } else {
          escaped += isXmlChar(point) ? character : "\uFFFD";
        }
      }
    }
  }
  return escaped;
}

/**
 * XML 1.0's `Char` production, written out: `#x9 | #xA | #xD | [#x20-#xD7FF]
 * | [#xE000-#xFFFD] | [#x10000-#x10FFFF]`. The GAPS are the point — they are
 * exactly the code points no XML document may carry.
 */
function isXmlChar(point: number): boolean {
  return (
    point === 0x09 ||
    point === 0x0a ||
    point === 0x0d ||
    (point >= 0x20 && point <= 0xd7ff) ||
    (point >= 0xe000 && point <= 0xfffd) ||
    (point >= 0x10000 && point <= 0x10ffff)
  );
}
