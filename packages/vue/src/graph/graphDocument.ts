/**
 * graphDocument.ts — the versioned document envelope for graph-like surfaces.
 *
 * A graph document is the plain-data sibling of the board family. It says the
 * same things the board already says — node rects are `BoardNodeRect`, edge
 * routing is `BoardEdgeStyle`, edge attachment is `BoardAnchorMode`, and the
 * saved view is the board's own camera triple — plus the one field a stored
 * graph needs and a live one does not: `version`.
 *
 * What this module is NOT: it stores nothing. No `localStorage`, no IndexedDB,
 * no `fetch`, no file system, no `JSON.stringify`. A document lives in the
 * host's own store (the workspace rule puts site/product data in the owning
 * service's database); hikari owns the SHAPE and the version rule, the same
 * split `boardCamera.ts` makes for camera math (state stays in the board).
 *
 * The reader is one pure function, `migrateGraphDocument`, and these are the
 * properties a consumer may lean on:
 *
 *  - `unknown` in, a `GraphDocument` or a named `GraphDocumentProblem` out:
 *    bad DATA produces a refusal, not an exception;
 *  - an already-current document runs no migration step, and the answer is a
 *    fresh value-equal copy of the ENVELOPE — not the caller's own object, so
 *    rewriting the envelope it handed in cannot corrupt the document. A
 *    payload inside `data` is the deliberate exception: it is the host's own
 *    data and travels by reference (see `GraphNode`);
 *  - version handling is explicit and fail-closed: an absent version, a
 *    version that is not a non-negative integer, and a version with no
 *    registered path to `GRAPH_DOCUMENT_VERSION` are three distinct refusals,
 *    and a version this module does not model is refused rather than read as
 *    if it were the current one;
 *  - migrations are a registered chain, not a special case: a next version
 *    lands as ONE appended `GraphDocumentMigration` in
 *    `GRAPH_DOCUMENT_MIGRATIONS` (plus its own interface), and a caller may
 *    APPEND its own steps as the second argument — the shipped registry is
 *    walked first, so a caller's chain cannot drop a shipped step;
 *  - a step is handed a shallow COPY of the envelope it migrates, so a step
 *    that writes to its argument cannot reach the value the caller still owns.
 *
 * What throws, and what refuses: an ARGUMENT that is not a list of steps (a
 * non-array chain) is code wearing a data shape and raises a `TypeError`, as
 * does an envelope whose property ACCESS throws — a getter with a side effect,
 * a revoked `Proxy`. The reader refuses data with a problem; it does not
 * pretend to survive hostile code.
 *
 * Pure functions only — no Vue import, no DOM, no clock, no randomness.
 */

import {
  type BoardAnchorMode,
  type BoardEdgeStyle,
  type BoardNodeRect,
} from "../utils/boardEdges";
import { type BoardCamera } from "../utils/boardCamera";

/** The envelope version this module writes and reads. */
export const GRAPH_DOCUMENT_VERSION = 1;

/**
 * Every `BoardEdgeStyle` as a runtime list: the union erases at runtime, and a
 * document naming a style the board cannot draw has to be refused rather than
 * painted as a default straight line. Exported because a host building an
 * editor needs the same list; it is pinned against the union on both sides (an
 * extra member fails `satisfies` here, a missing one fails the exhaustiveness
 * assertion in the test file).
 */
export const GRAPH_EDGE_STYLES = [
  "straight",
  "bezier",
  "orthogonal",
  "spine",
] as const satisfies readonly BoardEdgeStyle[];

/**
 * Every `BoardAnchorMode` as a runtime list — same reason and same two-sided
 * pin as `GRAPH_EDGE_STYLES`.
 */
export const GRAPH_ANCHOR_MODES = [
  "center",
  "nearest",
  "top",
  "bottom",
  "left",
  "right",
  "top-left",
  "fan",
] as const satisfies readonly BoardAnchorMode[];

/**
 * Where the camera was looking when the document was saved: the board's own
 * camera triple, verbatim (see `boardCamera.ts`), so a restored document feeds
 * `boardClampPan` / `boardTweenCam` straight back with no conversion and no
 * second camera vocabulary.
 *
 * The envelope calls it `viewport`, but it is NOT `BoardViewport` (the live
 * element's `w`/`h`): how many pixels the host happens to show is a host fact,
 * and a document carrying it would be describing the screen it was saved on.
 * Only the camera travels.
 */
export type GraphViewport = BoardCamera;

/**
 * One node: an id, its world rect (the board's own `BoardNodeRect`), and what
 * the page needs to redraw it. The fields line up with `HkBoard`'s
 * `BoardNodeInput` minus `draggable`, so a node from a document can be handed
 * to the board without a conversion step.
 *
 * `hidden` and `passthrough` are part of the GRAPH, not scene dressing:
 *
 *  - `hidden` is how a junction node exists at all. Every edge-lane corner and
 *    every self-loop jog in the layered layouts is a node with `w: 0, h: 0,
 *    hidden: true` (`mermaid/layout.ts`), and the board paints only the nodes
 *    that are not hidden. Restoring such a document without the flag would
 *    paint a full shell — surface, border and shadow — on every elbow.
 *  - `passthrough` is how a cluster frame paints over its members without
 *    taking their pointer gestures (the board's `pointer-events: none` class).
 *    A frame that lost it would swallow the pan drag it exists to let through.
 *
 * `draggable` is the one board flag the document leaves out: it answers "may
 * the person drag this on THIS screen", which the host decides per session.
 * `data` is the host's own payload, handed back through the board's node slot,
 * carried by reference and never interpreted here.
 */
export interface GraphNode extends BoardNodeRect {
  /** Document-unique id; edges address nodes by it. */
  id: string;
  /** Caption the board shell may paint. */
  label?: string;
  /** The page's own discriminator (a node family, an icon key, …). */
  kind?: string;
  /** Invisible junction node — routes edges, paints nothing. */
  hidden?: boolean;
  /** Paints, but lets pointer gestures fall through to what is underneath. */
  passthrough?: boolean;
  /** Host payload — opaque to hikari, passed through by reference. */
  data?: Record<string, unknown>;
}

/**
 * One edge: both ends address nodes by id, so the document never freezes a
 * coordinate for an endpoint the way a stored point pair would.
 *
 * Every field here is one `HkBoard`'s `BoardEdgeInput` already declares — same
 * name, same two enums — so an edge from a document is handed to the board
 * as-is. Appearance stays out (`ink`, `width`, `dashed`, `arrow`, `headEnd`,
 * `headStart`, `labelFrom`, `labelTo`): a document states topology, routing and
 * captions. So does an edge payload: unlike a node, an edge has no channel on
 * the board (no slot, no `data`) that could receive one, so a field nothing
 * reads would be surface without a consumer. Domain semantics for an edge
 * belong to the document's owner, which can model them beside this envelope.
 * `via` names the junction nodes the route passes through (their centers).
 */
export interface GraphEdge {
  id: string;
  /** Source node id. */
  from: string;
  /** Target node id. */
  to: string;
  /** Junction node ids the route passes through. */
  via?: string[];
  style?: BoardEdgeStyle;
  anchorFrom?: BoardAnchorMode;
  anchorTo?: BoardAnchorMode;
  /** Caption painted at the path midpoint. */
  label?: string;
}

/**
 * A graph document, version 1: `{version, nodes, edges, viewport}`.
 *
 * Node ids are unique across `nodes`, edge ids are unique across `edges` (the
 * board keys its edge layer, its per-source fan ordinals and its edge captions
 * by the edge id), and every id an edge names (`from`, `to`, `via[]`) is
 * declared in `nodes` — the document is self-contained, which is what lets a
 * host load one without asking anything else.
 */
export interface GraphDocumentV1 {
  version: 1;
  nodes: GraphNode[];
  edges: GraphEdge[];
  viewport: GraphViewport;
}

/**
 * The document shape the reader hands back. One version exists, so this IS the
 * v1 envelope; the day a second version lands this widens to the union of every
 * version the reader can then return, which is why consumers should name this
 * alias rather than `GraphDocumentV1`.
 */
export type GraphDocument = GraphDocumentV1;

/**
 * One step of a version chain: `fromVersion` → `toVersion`, applied to the raw
 * envelope. The step receives the object as parsed — its `version` is the only
 * thing known about it, hence the loose parameter type — and whatever it
 * returns is re-validated by the reader afterwards, because a migration is
 * code, not a promise.
 */
export interface GraphDocumentMigration {
  fromVersion: number;
  toVersion: number;
  migrate: (document: Record<string, unknown>) => unknown;
}

/**
 * The steps this module ships: none, because `1` is the only version hikari has
 * ever written — there is nothing to migrate FROM yet.
 *
 * This constant is the registration point. A next version arrives as ONE
 * appended entry here (`{fromVersion: 1, toVersion: 2, migrate}`), never as a
 * special case inside the reader; and a caller that carries its own documents
 * appends extra steps to `migrateGraphDocument`, which walks this registry
 * first — so a fork migrates without forking the module, and so a caller's
 * chain cannot drop a step a later version ships here.
 */
export const GRAPH_DOCUMENT_MIGRATIONS: readonly GraphDocumentMigration[] = Object.freeze([]);

/** Why a value is not a graph document: one code per refusal branch. */
export type GraphDocumentIssue =
  /** The value is not a plain object (`null`, an array, a primitive, a function). */
  | "notAnObject"
  /** The envelope has no `version` key at all. */
  | "missingVersion"
  /** `version` is present but is not a non-negative integer. */
  | "invalidVersion"
  /** No registered chain carries this version to `GRAPH_DOCUMENT_VERSION`. */
  | "unknownVersion"
  /** Two nodes claim one id, so an edge addressed to it is ambiguous. */
  | "duplicateNodeId"
  /** Two edges claim one id: the board keys its edge layer by that id. */
  | "duplicateEdgeId"
  /** An edge names a node the document does not declare. */
  | "danglingEdgeEnd"
  /** A field is missing, mistyped or out of range. */
  | "invalidShape";

/** The first thing wrong with a value that is not a graph document. */
export interface GraphDocumentProblem {
  issue: GraphDocumentIssue;
  /**
   * Where the offending value sits, dotted from the document root: `version`,
   * `nodes[2].w`, `edges[0].via[1]`, `viewport.k`. The empty string names the
   * root itself (a whole value of the wrong kind).
   */
  path: string;
  /** The version the envelope claimed, once the value carried a readable one. */
  version?: number;
}

/** The reader's answer: the document, or the first problem found. */
export type GraphDocumentResult =
  | { ok: true; document: GraphDocument }
  | { ok: false; problem: GraphDocumentProblem };

/**
 * Read `unknown` into a `GraphDocument`, walking the version chain first.
 *
 * The chain is `GRAPH_DOCUMENT_MIGRATIONS` followed by `additionalMigrations` —
 * MERGED, not replaced, so a caller cannot drop a shipped step (on a
 * `fromVersion` collision the shipped step wins, because it is walked first).
 * The walk is bounded by the merged chain's length, so a step that fails to
 * move `version` cannot spin; ending anywhere but `GRAPH_DOCUMENT_VERSION` is
 * the same refusal as a version with no path (`unknownVersion`). A migration's
 * output is re-validated as a document of the current version — a step that
 * hands back garbage is refused, and so is a step that hands back a
 * well-formed envelope carrying the wrong `version` field.
 *
 * `additionalMigrations` is an ARGUMENT, not data: anything but an array
 * raises a `TypeError`, because reporting a caller's broken chain as a
 * document problem would blame the file for the code.
 */
export function migrateGraphDocument(
  raw: unknown,
  additionalMigrations: readonly GraphDocumentMigration[] = [],
): GraphDocumentResult {
  if (!Array.isArray(additionalMigrations)) {
    throw new TypeError(
      "migrateGraphDocument: additionalMigrations must be an array of migration steps",
    );
  }
  const chain: readonly GraphDocumentMigration[] = [
    ...GRAPH_DOCUMENT_MIGRATIONS,
    ...additionalMigrations,
  ];
  if (!isEnvelope(raw)) {
    return { ok: false, problem: { issue: "notAnObject", path: "" } };
  }
  if (!Object.prototype.hasOwnProperty.call(raw, "version")) {
    return { ok: false, problem: { issue: "missingVersion", path: "version" } };
  }
  const claimed = raw.version;
  if (typeof claimed !== "number" || !Number.isInteger(claimed) || claimed < 0) {
    return { ok: false, problem: { issue: "invalidVersion", path: "version" } };
  }
  let version = claimed;
  let candidate = raw;
  for (
    let walked = 0;
    walked < chain.length && version !== GRAPH_DOCUMENT_VERSION;
    walked += 1
  ) {
    const step = findStep(chain, version);
    if (step === null) break;
    // A COPY: the step owns its argument, and the caller still owns `raw`.
    const produced = step.migrate({ ...candidate });
    if (!isEnvelope(produced)) {
      return { ok: false, problem: { issue: "invalidShape", path: "", version: claimed } };
    }
    candidate = produced;
    version = step.toVersion;
  }
  if (version !== GRAPH_DOCUMENT_VERSION) {
    return { ok: false, problem: { issue: "unknownVersion", path: "version", version: claimed } };
  }
  const read = readDocument(candidate);
  if (!read.ok) {
    return { ok: false, problem: { issue: read.issue, path: read.path, version: claimed } };
  }
  return { ok: true, document: read.value };
}

// ── Field readers ───────────────────────────────────────────────────────

/** One field's answer: the value, or the first problem with it. */
type FieldRead<T> =
  | { ok: true; value: T }
  | { ok: false; issue: GraphDocumentIssue; path: string };

/** A plain object — the only shape an envelope, a node, an edge, a payload may have. */
function isEnvelope(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const readOk = <T>(value: T): FieldRead<T> => ({ ok: true, value });

const readBad = (path: string, issue: GraphDocumentIssue = "invalidShape"): FieldRead<never> => ({
  ok: false,
  issue,
  path,
});

/** A non-blank id: `trim()` so a whitespace-only key is not a key. */
function readId(value: unknown, path: string): FieldRead<string> {
  return typeof value === "string" && value.trim().length > 0 ? readOk(value) : readBad(path);
}

/**
 * A finite number — and the only magnitude rule this module applies. An
 * absurd-but-finite coordinate (`w: 1e308`) is a LAYOUT problem, not a
 * malformed document: fit and the camera clamp govern magnitude, and a ceiling
 * invented here would refuse envelopes that are shaped exactly right.
 */
function readFinite(value: unknown, path: string): FieldRead<number> {
  return typeof value === "number" && Number.isFinite(value) ? readOk(value) : readBad(path);
}

/**
 * A rect extent: finite and non-negative. Zero is legal — a zero-size rect is
 * the board's own degenerate junction (`boardAnchorNormal` names no side on
 * it), so the envelope accepts one instead of forcing a host to inflate it.
 */
function readExtent(value: unknown, path: string): FieldRead<number> {
  const extent = readFinite(value, path);
  if (!extent.ok) return extent;
  return extent.value >= 0 ? extent : readBad(path);
}

/** A camera zoom: finite and strictly positive (a `k` of 0 collapses the transform). */
function readZoom(value: unknown, path: string): FieldRead<number> {
  const zoom = readFinite(value, path);
  if (!zoom.ok) return zoom;
  return zoom.value > 0 ? zoom : readBad(path);
}

function readOptionalString(value: unknown, path: string): FieldRead<string | undefined> {
  if (value === undefined) return readOk(undefined);
  return typeof value === "string" ? readOk(value) : readBad(path);
}

function readOptionalPayload(
  value: unknown,
  path: string,
): FieldRead<Record<string, unknown> | undefined> {
  if (value === undefined) return readOk(undefined);
  return isEnvelope(value) ? readOk(value) : readBad(path);
}

function readOptionalBoolean(value: unknown, path: string): FieldRead<boolean | undefined> {
  if (value === undefined) return readOk(undefined);
  return typeof value === "boolean" ? readOk(value) : readBad(path);
}

function readOptionalEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  path: string,
): FieldRead<T | undefined> {
  if (value === undefined) return readOk(undefined);
  if (typeof value !== "string") return readBad(path);
  for (const candidate of allowed) {
    if (candidate === value) return readOk(candidate);
  }
  return readBad(path);
}

function readEndpoint(value: unknown, path: string, ids: ReadonlySet<string>): FieldRead<string> {
  const id = readId(value, path);
  if (!id.ok) return id;
  return ids.has(id.value) ? id : readBad(path, "danglingEdgeEnd");
}

function readEndpointList(
  value: unknown,
  path: string,
  ids: ReadonlySet<string>,
): FieldRead<string[] | undefined> {
  if (value === undefined) return readOk(undefined);
  if (!Array.isArray(value)) return readBad(path);
  const list: string[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const id = readEndpoint(value[index], `${path}[${index}]`, ids);
    if (!id.ok) return id;
    list.push(id.value);
  }
  return readOk(list);
}

function findStep(
  migrations: readonly GraphDocumentMigration[],
  fromVersion: number,
): GraphDocumentMigration | null {
  for (const step of migrations) {
    if (step.fromVersion === fromVersion) return step;
  }
  return null;
}

// ── The v1 shape ────────────────────────────────────────────────────────

/**
 * Walk a candidate envelope as a v1 document and rebuild it from validated
 * fields. Rebuilding (rather than returning the input) is what makes the answer
 * plain data: keys the envelope does not declare do not travel under the name
 * `GraphDocument`, and the caller's object is left untouched.
 */
function readDocument(value: Record<string, unknown>): FieldRead<GraphDocument> {
  const version = readVersionField(value.version);
  if (!version.ok) return version;
  const nodes = readNodes(value.nodes);
  if (!nodes.ok) return nodes;
  const edges = readEdges(value.edges, nodes.value.ids);
  if (!edges.ok) return edges;
  const viewport = readViewport(value.viewport, "viewport");
  if (!viewport.ok) return viewport;
  return readOk({
    version: version.value,
    nodes: nodes.value.nodes,
    edges: edges.value.edges,
    viewport: viewport.value,
  });
}

function readVersionField(value: unknown): FieldRead<1> {
  return value === GRAPH_DOCUMENT_VERSION ? readOk(GRAPH_DOCUMENT_VERSION) : readBad("version");
}

function readNodes(
  value: unknown,
): FieldRead<{ nodes: GraphNode[]; ids: ReadonlySet<string> }> {
  if (!Array.isArray(value)) return readBad("nodes");
  const nodes: GraphNode[] = [];
  const ids = new Set<string>();
  for (let index = 0; index < value.length; index += 1) {
    const path = `nodes[${index}]`;
    const node = readNode(value[index], path);
    if (!node.ok) return node;
    if (ids.has(node.value.id)) return readBad(`${path}.id`, "duplicateNodeId");
    ids.add(node.value.id);
    nodes.push(node.value);
  }
  return readOk({ nodes, ids });
}

function readNode(value: unknown, path: string): FieldRead<GraphNode> {
  if (!isEnvelope(value)) return readBad(path);
  const id = readId(value.id, `${path}.id`);
  if (!id.ok) return id;
  const x = readFinite(value.x, `${path}.x`);
  if (!x.ok) return x;
  const y = readFinite(value.y, `${path}.y`);
  if (!y.ok) return y;
  const w = readExtent(value.w, `${path}.w`);
  if (!w.ok) return w;
  const h = readExtent(value.h, `${path}.h`);
  if (!h.ok) return h;
  const label = readOptionalString(value.label, `${path}.label`);
  if (!label.ok) return label;
  const kind = readOptionalString(value.kind, `${path}.kind`);
  if (!kind.ok) return kind;
  const hidden = readOptionalBoolean(value.hidden, `${path}.hidden`);
  if (!hidden.ok) return hidden;
  const passthrough = readOptionalBoolean(value.passthrough, `${path}.passthrough`);
  if (!passthrough.ok) return passthrough;
  const data = readOptionalPayload(value.data, `${path}.data`);
  if (!data.ok) return data;
  const node: GraphNode = { id: id.value, x: x.value, y: y.value, w: w.value, h: h.value };
  if (label.value !== undefined) node.label = label.value;
  if (kind.value !== undefined) node.kind = kind.value;
  if (hidden.value !== undefined) node.hidden = hidden.value;
  if (passthrough.value !== undefined) node.passthrough = passthrough.value;
  if (data.value !== undefined) node.data = data.value;
  return readOk(node);
}

function readEdges(value: unknown, ids: ReadonlySet<string>): FieldRead<{ edges: GraphEdge[] }> {
  if (!Array.isArray(value)) return readBad("edges");
  const edges: GraphEdge[] = [];
  const edgeIds = new Set<string>();
  for (let index = 0; index < value.length; index += 1) {
    const path = `edges[${index}]`;
    const edge = readEdge(value[index], path, ids);
    if (!edge.ok) return edge;
    if (edgeIds.has(edge.value.id)) return readBad(`${path}.id`, "duplicateEdgeId");
    edgeIds.add(edge.value.id);
    edges.push(edge.value);
  }
  return readOk({ edges });
}

function readEdge(value: unknown, path: string, ids: ReadonlySet<string>): FieldRead<GraphEdge> {
  if (!isEnvelope(value)) return readBad(path);
  const id = readId(value.id, `${path}.id`);
  if (!id.ok) return id;
  const from = readEndpoint(value.from, `${path}.from`, ids);
  if (!from.ok) return from;
  const to = readEndpoint(value.to, `${path}.to`, ids);
  if (!to.ok) return to;
  const via = readEndpointList(value.via, `${path}.via`, ids);
  if (!via.ok) return via;
  const style = readOptionalEnum(value.style, GRAPH_EDGE_STYLES, `${path}.style`);
  if (!style.ok) return style;
  const anchorFrom = readOptionalEnum(value.anchorFrom, GRAPH_ANCHOR_MODES, `${path}.anchorFrom`);
  if (!anchorFrom.ok) return anchorFrom;
  const anchorTo = readOptionalEnum(value.anchorTo, GRAPH_ANCHOR_MODES, `${path}.anchorTo`);
  if (!anchorTo.ok) return anchorTo;
  const label = readOptionalString(value.label, `${path}.label`);
  if (!label.ok) return label;
  const edge: GraphEdge = { id: id.value, from: from.value, to: to.value };
  if (via.value !== undefined) edge.via = via.value;
  if (style.value !== undefined) edge.style = style.value;
  if (anchorFrom.value !== undefined) edge.anchorFrom = anchorFrom.value;
  if (anchorTo.value !== undefined) edge.anchorTo = anchorTo.value;
  if (label.value !== undefined) edge.label = label.value;
  return readOk(edge);
}

function readViewport(value: unknown, path: string): FieldRead<GraphViewport> {
  if (!isEnvelope(value)) return readBad(path);
  const x = readFinite(value.x, `${path}.x`);
  if (!x.ok) return x;
  const y = readFinite(value.y, `${path}.y`);
  if (!y.ok) return y;
  const k = readZoom(value.k, `${path}.k`);
  if (!k.ok) return k;
  return readOk({ x: x.value, y: y.value, k: k.value });
}
