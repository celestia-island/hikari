// AI-generated: developed with the DeepSeek Harness agent (model DeepSeek V4.1 Flash); human-directed.
/**
 * portAnchors.ts — port declarations and the anchor plan for a graph layout.
 *
 * A layered layout places node RECTS; an edge still has to land on one. Two
 * generic rules decide where, and both are mechanism, not domain:
 *
 *   1. WHICH SIDE. A declared port names its side outright — a port's side is
 *      part of what the drawing MEANS (a drain outlet does not become a
 *      right-hand stub just because the other box happens to be right) — while
 *      a bare endpoint takes the side facing the other end. That comparison is
 *      normalised by the carrier's half-extents, so a wide, short box does not
 *      read "the other end is beside me" from an offset that is nowhere near
 *      its long border.
 *   2. WHICH POINT ON THAT SIDE. Occupant `i` of `n` sits at `(i + 1) / (n + 1)`
 *      of the side, so a lone occupant keeps the border midpoint exactly and
 *      nothing ever lands on a corner (where two sides would claim one point).
 *      A DECLARED port keeps its identity: every edge naming it shares that one
 *      point (two wires on one port are a tee, and fanning them onto two border
 *      points would draw a lie), and the point is the port's declaration index
 *      among the ports OF THAT SIDE, so wiring one more edge never moves it.
 *      Every other endpoint is AUTO and spreads over the auto occupants only.
 *
 * `planAnchors` runs both phases once for a whole graph. The single-endpoint
 * answer is the same algebra with one request — a lone occupant is the
 * midpoint.
 *
 * The module also carries the two SPACING rules a laid-out graph owes its
 * reader: `MIN_NODE_GAP` (cards closer than the floor read as one blob even
 * when they merely touch) with the BOUNDED sweep that pushes for it, and
 * `unionRect` — the content box is the union of the LAID-OUT rects and is
 * measured AFTER that sweep, or a fit-to-content camera crops whatever the
 * sweep pushed outwards. The sweep is best-effort inside its pass bound and
 * says so in its own result (`settled` / `conflicts`): a dense cluster of
 * large mutually-overlapping cards can out-run any pass bound, because each
 * push moves one pair's conflict into another's, and a silent "done" there
 * would be a promise the algorithm cannot keep.
 *
 * Everything here is pure and deterministic: same rects + declarations +
 * requests in, same anchors out. No clock, no randomness, no dependence on the
 * order the caller happens to list edges in beyond the documented sort keys.
 *
 * The rules are lifted from shittim-chest's `scada/rankLayout.ts` (`mkAnchor`,
 * the `sideAnchor` / `slotAnchorNode` slot algebra, `MIN_NODE_GAP` with its
 * separation sweep, the bbox union). The layout AROUND them — declared ranks,
 * lane bands, `layout.pos` pins, the instrument-bubble pin box — is the first
 * consumer's own grid and deliberately does not travel: this file knows node
 * rects, ports and endpoints, and no other vocabulary.
 */

import type { BoardAnchorMode, BoardNodeRect, BoardPoint } from "../utils/boardEdges";

/** The four border sides a port can sit on: the subset of the board's own
 *  `BoardAnchorMode` that names a border midpoint. Deriving it from the board's
 *  union is deliberate — a port can then never name a side the router has no
 *  docking for. */
export type PortSide = Extract<BoardAnchorMode, "top" | "bottom" | "left" | "right">;

/** A port anchor: a world point on a carrier's border, plus the side it sits
 *  on. `side` is a NAMED property rather than an array slot, so a consumer can
 *  hand the point to a router that also needs the border normal it leaves
 *  along. */
export interface PortAnchor extends BoardPoint {
  side: PortSide;
}

/** Build a `PortAnchor` — plain-data `{x, y, side}`, safe to store or ship. */
export const mkAnchor = (x: number, y: number, side: PortSide): PortAnchor => ({ x, y, side });

/** One declared port: the name an edge addresses it by, and the border side it
 *  is mounted on. DECLARATION ORDER is semantic — a port's point on its side is
 *  its index among the ports of that same side. */
export interface PortDeclaration {
  name: string;
  side: PortSide;
}

/** One endpoint asking for an anchor. */
export interface AnchorRequest {
  /** Unique endpoint key: the answer comes back under it, and it is the final
   *  tie-break inside a slot pool. */
  key: string;
  /** The carrier whose border the anchor lands on. */
  nodeId: string;
  /** The declared port this end names. An UNDECLARED name falls back to the
   *  facing heuristic and the auto pool (the wiring is drawn, not dropped). */
  port?: string;
  /** Reference point of the OTHER end — the facing heuristic reads it. Inside
   *  a layout it is the opposite carrier's centre; a caller routing an
   *  annotation may pass any world point. */
  towards?: BoardPoint;
}

/** World-px legibility floor between two node cards. Cards that merely do not
 *  overlap still read as one blob at 1-2 px apart, so this is a floor on the
 *  visible CHANNEL, not an anti-overlap check. A grid whose gutters already
 *  exceed it never sees the sweep move anything. */
export const MIN_NODE_GAP = 24;

/** Pass bound for the separation sweep. Pairs are settled one at a time in
 *  declaration order, and twelve passes settle the shapes a layout actually
 *  produces: a pinned rect nudged a few px, one card overhanging its cell, a
 *  handful of close siblings. They are NOT a convergence promise — a cluster of
 *  several large cards that overlap each other in a ring keeps trading one
 *  pair's conflict for another's, and no pass count finishes that — which is
 *  why the result reports what survived instead of asserting success.
 *
 *  The bound is tested only as "MORE THAN ONE pass": `separateRects > settles a
 *  cluster that needs more than one pass` uses a three-card cluster that ONE
 *  pass leaves in conflict and this bound settles, so dropping the bound to 1
 *  reds it. The VALUE 12 is chest's own bound carried over and is NOT pinned to
 *  a single number — any bound above 1 passes the suite. */
const SEPARATION_PASSES = 12;

/** The border side of `rect` that faces `towards`.
 *
 *  The comparison is normalised by the rect's half-extents — `|dx| * h` against
 *  `|dy| * w`, which is `|dx| / (w / 2)` against `|dy| / (h / 2)` cross-multiplied
 *  so no division happens — because a raw `|dx| >= |dy|` reads a 200x20 box as
 *  "the other end is to my right" from a 20px horizontal offset the box's own
 *  height cannot see. Ties go to the horizontal side (the reading direction).
 *  `towards === rect centre` answers `right`, the flow direction of a layered
 *  graph. */
export function facingSide(rect: BoardNodeRect, towards: BoardPoint): PortSide {
  const dx = towards.x - (rect.x + rect.w / 2);
  const dy = towards.y - (rect.y + rect.h / 2);
  if (Math.abs(dx) * rect.h >= Math.abs(dy) * rect.w) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

/** Border point of `side` for occupant `index` of `count` — the slot algebra
 *  every anchor in this file obeys: `(index + 1) / (count + 1)` of the side. A
 *  lone occupant keeps `1/2`, the border midpoint, exactly; two occupants sit
 *  at `1/3` and `2/3`; and within that domain no occupant ever lands on a
 *  corner.
 *
 *  The domain is CHECKED, not assumed: `count < 1`, a negative `index`, an
 *  `index >= count` or a non-integer argument throws a `RangeError`. Without
 *  that check an OUT-OF-RANGE INTEGER does not keep the promise above — `index
 *  = -1` or `index = count` lands at `t = 0` or `t = 1`, a CORNER, and a `count`
 *  of 0 divides `1` by `1`-plus-nothing into one too — while a non-integer
 *  index simply lands somewhere inside the side, which is equally not an
 *  occupant. A silent corner is exactly the kind of wrong that still looks like
 *  a plausible anchor on screen. */
export function borderSlot(rect: BoardNodeRect, side: PortSide, index: number, count: number): PortAnchor {
  if (!Number.isInteger(index) || !Number.isInteger(count) || count < 1 || index < 0 || index >= count) {
    throw new RangeError(`borderSlot: index ${index} is not one of ${count} occupants on the ${side} side`);
  }
  const t = (index + 1) / (count + 1);
  switch (side) {
    case "top":
      return mkAnchor(rect.x + rect.w * t, rect.y, "top");
    case "bottom":
      return mkAnchor(rect.x + rect.w * t, rect.y + rect.h, "bottom");
    case "left":
      return mkAnchor(rect.x, rect.y + rect.h * t, "left");
    case "right":
      return mkAnchor(rect.x + rect.w, rect.y + rect.h * t, "right");
  }
}

/** One endpoint parked in the slot pool of its (carrier, side) group. */
interface Slot {
  key: string;
  /** Declaration index of the named port among that side's ports; `-1` for an
   *  auto endpoint. */
  portRank: number;
  /** The far end's projection onto the side's axis — the reading-order key. */
  along: number;
}

/** The two-phase, whole-graph port assignment: register every edge end once,
 *  phase 1 picks its side, phase 2 spreads each side's occupants. Answers, per
 *  request key, the anchor that end lands on.
 *
 *  Grouping is where the answer's stability comes from:
 *
 *   - a DECLARED port is ONE point on the carrier, so every edge naming it lands
 *     there (a tee), at its declaration index among the ports of that side —
 *     wiring another edge never moves it;
 *   - every other endpoint on that side spreads over the AUTO occupants only,
 *     ordered by the far end's projection onto the side's axis and then by key,
 *     never by request order — two callers listing the same edges differently
 *     get the same points.
 *   - the two POOLS are independent, so their points can COINCIDE: an AUTO
 *     occupant spreads over the whole side and can land exactly on a declared
 *     port's slot (one declared port plus an odd AUTO population always puts
 *     one AUTO on the midpoint). That is intended — a declared port must not
 *     move because a bare wire joined its side — and it means a consumer keys
 *     a tee on the port NAME and never on two endpoints happening to share a
 *     point.
 *
 *  Throws on an unknown carrier: a request naming a node the layout does not
 *  have is a caller bug, not a case to answer with a fallback point.
 *
 *  `bySlot` is the one ordering rule: declared ports first (in declaration
 *  order), then reading order, then the key.
 *  */
export function planAnchors(
  rects: ReadonlyMap<string, BoardNodeRect>,
  ports: ReadonlyMap<string, ReadonlyArray<PortDeclaration>>,
  requests: ReadonlyArray<AnchorRequest>,
): Map<string, PortAnchor> {
  interface Group {
    rect: BoardNodeRect;
    nodeId: string;
    side: PortSide;
    slots: Slot[];
  }
  const groups = new Map<string, Group>();
  for (const req of requests) {
    const rect = rects.get(req.nodeId);
    if (!rect) throw new Error(`planAnchors: unknown node '${req.nodeId}'`);
    const declared = ports.get(req.nodeId) ?? [];
    const named = req.port === undefined ? undefined : declared.find((p) => p.name === req.port);
    const sidePorts = named === undefined ? [] : declared.filter((p) => p.side === named.side);
    const side: PortSide = named !== undefined ? named.side : req.towards === undefined ? "right" : facingSide(rect, req.towards);
    const along =
      side === "top" || side === "bottom"
        ? req.towards?.x ?? rect.x + rect.w / 2
        : req.towards?.y ?? rect.y + rect.h / 2;
    const groupKey = `${req.nodeId}\u0000${side}`;
    const group = groups.get(groupKey) ?? { rect, nodeId: req.nodeId, side, slots: [] };
    group.slots.push({
      key: req.key,
      portRank: named === undefined ? -1 : sidePorts.findIndex((p) => p.name === named.name),
      along,
    });
    groups.set(groupKey, group);
  }
  const bySlot = (a: Slot, b: Slot): number =>
    a.portRank - b.portRank || a.along - b.along || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  const out = new Map<string, PortAnchor>();
  for (const group of groups.values()) {
    const declared = ports.get(group.nodeId) ?? [];
    const sidePorts = declared.filter((p) => p.side === group.side);
    // One slot PER DECLARED PORT on the side, not per endpoint: a port's point
    // is its declaration index among that side's ports, so adding or removing a
    // WIRE never moves it (only authoring a port on that side does, which is a
    // graph edit rather than a wiring edit). The `1` floor is DEFENSIVE and
    // unreachable today: `portCount` is read ONLY by the `perPort` loop below,
    // and that loop only has entries when at least one declared port sits on the
    // side (`sidePorts.length >= 1` there). The auto pool does not touch this
    // number — it passes `auto.length` to `borderSlot` — and `borderSlot` itself
    // rejects a zero count with a `RangeError`.
    const portCount = Math.max(1, sidePorts.length);
    const named = group.slots.filter((s) => s.portRank >= 0).sort(bySlot);
    const auto = group.slots.filter((s) => s.portRank < 0).sort(bySlot);
    const perPort = new Map<number, Slot[]>();
    for (const slot of named) {
      const bucket = perPort.get(slot.portRank) ?? [];
      bucket.push(slot);
      perPort.set(slot.portRank, bucket);
    }
    for (const [rank, bucket] of perPort) {
      const anchor = borderSlot(group.rect, group.side, rank, portCount);
      for (const slot of bucket) out.set(slot.key, anchor);
    }
    auto.forEach((slot, index) => {
      out.set(slot.key, borderSlot(group.rect, group.side, index, auto.length));
    });
  }
  return out;
}

/** The sweep's answer: the swept rects plus what survived it. */
export interface SeparationResult {
  /** The swept rects, a FRESH map — the input is never mutated, so a caller
   *  can compare before and after. */
  rects: Map<string, BoardNodeRect>;
  /** Pairs still below the floor on BOTH axes after the last pass, in the order
   *  the sweep visits them. Empty exactly when `settled` is true. */
  conflicts: Array<{ a: string; b: string }>;
  /** `true` when every pair clears `MIN_NODE_GAP` on at least one axis. `false`
   *  means the pass bound ran out with conflicts left: the sweep is
   *  best-effort, and this flag is how a caller learns that instead of
   *  inferring it from the coordinates. */
  settled: boolean;
}

/** Per-axis clearance of a pair of rects; negative means they overlap. */
const axisGaps = (a: BoardNodeRect, b: BoardNodeRect): { x: number; y: number } => ({
  x: Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w),
  y: Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h),
});

/** The bounded legibility sweep: push every pair of cards towards
 *  `MIN_NODE_GAP` of visible channel on BOTH axes, best-effort inside
 *  `SEPARATION_PASSES`.
 *
 *  A pair is in conflict only when both axis gaps are below the floor — a
 *  corner-to-corner diagonal is already legible, because cards are read as
 *  rectangles and not as discs. The mover leaves along the axis needing the
 *  smaller displacement (ties to X, the reading direction) on the side it
 *  already is, so the sweep never teleports a card across another.
 *
 *  PINS are a preference, not a promise: the mover is the LATER rect of the
 *  pair, unless that one is `pinned` (authored, absolute) and the earlier one
 *  is not — then the authored position survives and the grid rect moves. When
 *  BOTH rects of a pair are pinned the later one still yields, because a pinned
 *  pair has to leave something for the pair to separate at all; a caller whose
 *  two pins must both be untouchable has to resolve that overlap outside this
 *  function.
 *
 *  Deterministic and bounded: pairs are visited in the map's insertion order at
 *  most `SEPARATION_PASSES` times, stopping early on a pass that moves nothing,
 *  and every move is a pure function of the current coordinates. What is left
 *  over after the bound is REPORTED (`conflicts` / `settled`), not hidden: a
 *  dense cluster of large mutually-overlapping cards keeps trading one pair's
 *  conflict for another's and cannot be settled by any pass count. */
export function separateRects(
  rects: ReadonlyMap<string, BoardNodeRect>,
  pinned: ReadonlySet<string> = new Set<string>(),
): SeparationResult {
  const swept = new Map<string, BoardNodeRect>();
  for (const [id, rect] of rects) swept.set(id, { ...rect });
  const list = [...swept.entries()];
  for (let pass = 0; list.length >= 2 && pass < SEPARATION_PASSES; pass += 1) {
    let moved = false;
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const [aId, a] = list[i];
        const [bId, b] = list[j];
        const gaps = axisGaps(a, b);
        if (gaps.x >= MIN_NODE_GAP || gaps.y >= MIN_NODE_GAP) continue;
        const later = pinned.has(bId) && !pinned.has(aId) ? a : b;
        const fixed = later === a ? b : a;
        const needX = MIN_NODE_GAP - gaps.x;
        const needY = MIN_NODE_GAP - gaps.y;
        if (needX <= needY) {
          const right = later.x + later.w / 2 + 0.5 >= fixed.x + fixed.w / 2;
          later.x = right ? fixed.x + fixed.w + MIN_NODE_GAP : fixed.x - MIN_NODE_GAP - later.w;
        } else {
          const down = later.y + later.h / 2 + 0.5 >= fixed.y + fixed.h / 2;
          later.y = down ? fixed.y + fixed.h + MIN_NODE_GAP : fixed.y - MIN_NODE_GAP - later.h;
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  const conflicts: Array<{ a: string; b: string }> = [];
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const gaps = axisGaps(list[i][1], list[j][1]);
      if (gaps.x < MIN_NODE_GAP && gaps.y < MIN_NODE_GAP) conflicts.push({ a: list[i][0], b: list[j][0] });
    }
  }
  return { rects: swept, conflicts, settled: conflicts.length === 0 };
}

/** The content box of laid-out rects: their union, or `null` when there is no
 *  rect at all (a caller with nothing laid out must not be handed `0,0,0,0`,
 *  which reads as content sitting at the world origin).
 *
 *  Measure it AFTER `separateRects`: the sweep moves cards outwards, so a box
 *  measured before it crops exactly the card the sweep pushed out — the bbox a
 *  fit-to-content camera consumes has to be the post-sweep union. */
export function unionRect(rects: Iterable<BoardNodeRect>): BoardNodeRect | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let any = false;
  for (const rect of rects) {
    any = true;
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.w);
    maxY = Math.max(maxY, rect.y + rect.h);
  }
  if (!any) return null;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
