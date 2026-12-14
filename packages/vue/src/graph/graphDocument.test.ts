/**
 * graphDocument.test.ts — the envelope, its version gate and its migration hook.
 *
 * The fixtures below are raw VALUES (`Record<string, unknown>`), because the
 * reader's whole job is turning unknown input into a document; a fixture typed
 * as `GraphDocument` would hand it the answer it is being asked to prove.
 *
 * Behaviour claims in this file carry a `MUT:` id, and every id has one row in
 * the PR's mutation table.
 */

import { describe, expect, it } from "vitest";

import type { BoardEdgeInput, BoardNodeInput } from "../components/HkBoard";
import type { BoardAnchorMode, BoardEdgeStyle } from "../utils/boardEdges";
import {
  GRAPH_ANCHOR_MODES,
  GRAPH_DOCUMENT_MIGRATIONS,
  GRAPH_DOCUMENT_VERSION,
  GRAPH_EDGE_STYLES,
  migrateGraphDocument,
  type GraphDocument,
  type GraphDocumentMigration,
  type GraphDocumentProblem,
} from "./graphDocument";

// ── Raw fixtures ────────────────────────────────────────────────────────

interface RawNode {
  [field: string]: unknown;
}

interface RawEdge {
  [field: string]: unknown;
}

interface RawDocument {
  version?: unknown;
  // `unknown[]`, not `RawNode[]`: several cases below put a NON-object into the
  // array on purpose (that is the shape the reader has to refuse).
  nodes?: unknown[];
  edges?: unknown[];
  viewport?: unknown;
  [field: string]: unknown;
}

/** One node carrying every field the envelope declares. */
function rawNode(overrides: RawNode = {}): RawNode {
  return { id: "a", x: 0, y: 0, w: 120, h: 48, label: "Alpha", kind: "pump", ...overrides };
}

/** One edge from the default `a` node to the default `b` node. */
function rawEdge(overrides: RawEdge = {}): RawEdge {
  return { id: "e1", from: "a", to: "b", label: "flow", ...overrides };
}

function rawDocument(overrides: RawDocument = {}): RawDocument {
  return {
    version: 1,
    nodes: [rawNode(), rawNode({ id: "b", x: 240 })],
    edges: [rawEdge()],
    viewport: { x: -12, y: 8, k: 1.25 },
    ...overrides,
  };
}

function documentOf(
  value: unknown,
  migrations?: readonly GraphDocumentMigration[],
): GraphDocument {
  const result = migrateGraphDocument(value, migrations);
  if (!result.ok) {
    throw new Error(`expected a document, got ${result.problem.issue} at "${result.problem.path}"`);
  }
  return result.document;
}

function problemOf(
  value: unknown,
  migrations?: readonly GraphDocumentMigration[],
): GraphDocumentProblem {
  const result = migrateGraphDocument(value, migrations);
  if (result.ok) throw new Error("expected a refusal, got a document");
  return result.problem;
}

// ── What a read answers ─────────────────────────────────────────────────

describe("a current document", () => {
  it("returns a fresh copy and leaves the caller's value untouched", () => {
    // MUT:doc-alias-input — returning the parsed input, or reusing its node
    // objects, would hand the host a document it can corrupt by mutating the
    // value it still owns.
    const node = rawNode();
    const raw = rawDocument({ nodes: [node, rawNode({ id: "b", x: 240 })] });
    const before = JSON.parse(JSON.stringify(raw));
    const document = documentOf(raw);
    expect(document).toEqual(raw);
    expect(document).not.toBe(raw);
    expect(document.nodes).not.toBe(raw.nodes);
    expect(document.nodes[0]).not.toBe(node);
    expect(raw).toEqual(before);
  });

  it("keeps the fields the envelope declares and drops the ones it does not", () => {
    // MUT:doc-copy-everything — spreading the input through instead of
    // picking the declared fields carries every unknown key along under the
    // name GraphDocument.
    const document = documentOf(rawDocument({
      staging: true,
      nodes: [rawNode({ draggable: true }), rawNode({ id: "b", x: 240 })],
      edges: [rawEdge({ ink: "#f00" })],
    }));
    expect(document).not.toHaveProperty("staging");
    expect(document.nodes[0]).not.toHaveProperty("draggable");
    expect(document.edges[0]).not.toHaveProperty("ink");
    expect(document.nodes[0].label).toBe("Alpha");
    expect(document.edges[0].label).toBe("flow");
  });

  it("carries the host payload by reference", () => {
    // MUT:doc-payload-dropped — the payload is the host's data; a read that
    // forgets it hands back a document with nothing to render from.
    const nodePayload = { lane: "north" };
    const document = documentOf(rawDocument({
      nodes: [rawNode({ data: nodePayload }), rawNode({ id: "b", x: 240 })],
    }));
    expect(document.nodes[0].data).toBe(nodePayload);
  });

  it("carries no edge payload, because the board has no channel for one", () => {
    // MUT:doc-edge-payload — re-adding `data` to GraphEdge would give the
    // envelope a field nothing reads: the board has no edge slot and no
    // edge `data`, so the value would travel without a consumer.
    const document = documentOf(rawDocument({
      edges: [rawEdge({ data: { medium: "water" } })],
    }));
    expect(document.edges[0]).not.toHaveProperty("data");
  });

  it("runs no migration step for a document that is already current", () => {
    // MUT:doc-step-when-current — walking the chain from the current version
    // finds no step from it and refuses a document that needed nothing.
    const calls: number[] = [];
    const steps: GraphDocumentMigration[] = [
      {
        fromVersion: 0,
        toVersion: 1,
        migrate: (document) => {
          calls.push(0);
          return document;
        },
      },
    ];
    const document = documentOf(rawDocument(), steps);
    expect(document.version).toBe(1);
    expect(calls).toEqual([]);
  });
});

// ── The version gate ────────────────────────────────────────────────────

describe("the version gate", () => {
  it("refuses an envelope with no version key", () => {
    const raw = rawDocument();
    delete raw.version;
    expect(problemOf(raw)).toEqual({ issue: "missingVersion", path: "version" });
  });

  it("refuses a version key that is present but undefined", () => {
    // MUT:doc-version-present — reading `undefined` as "absent" loses the
    // difference between a file missing the field and a JS caller passing it
    // explicitly.
    expect(problemOf(rawDocument({ version: undefined }))).toEqual({
      issue: "invalidVersion",
      path: "version",
    });
  });

  it("refuses a version that is not a non-negative integer", () => {
    // MUT:doc-version-integer — `1.5` and `NaN` slip past a plain `number`
    // test and then read as a version this module does not have.
    for (const version of ["1", 1.5, -1, null, true, NaN]) {
      expect(problemOf(rawDocument({ version })).issue, `version ${String(version)}`).toBe(
        "invalidVersion",
      );
    }
  });

  it("refuses a version newer than this module knows", () => {
    // MUT:doc-future-accepted — a v2 envelope whose fields happen to fit v1
    // would be read as a v1 document, silently dropping whatever v2 added.
    expect(problemOf(rawDocument({ version: 2 }))).toEqual({
      issue: "unknownVersion",
      path: "version",
      version: 2,
    });
  });

  it("refuses an older version with no registered step", () => {
    expect(problemOf(rawDocument({ version: 0 }))).toEqual({
      issue: "unknownVersion",
      path: "version",
      version: 0,
    });
  });
});

// ── The migration chain ─────────────────────────────────────────────────

describe("the migration chain", () => {
  it("migrates through a caller-supplied step and validates its output", () => {
    const steps: GraphDocumentMigration[] = [
      {
        fromVersion: 0,
        toVersion: 1,
        migrate: (document) => ({ ...document, version: 1 }),
      },
    ];
    const document = documentOf(rawDocument({ version: 0 }), steps);
    expect(document.version).toBe(1);
    expect(document.nodes).toHaveLength(2);
    expect(document.edges[0].from).toBe("a");
  });

  it("refuses a step output that is not the current shape", () => {
    // MUT:doc-step-output-validated — a migration is code, so its output is
    // an unvalidated value: trusting it puts a half-built envelope into a
    // GraphDocument-typed variable.
    const steps: GraphDocumentMigration[] = [
      { fromVersion: 0, toVersion: 1, migrate: () => ({ version: 1 }) },
    ];
    expect(problemOf(rawDocument({ version: 0 }), steps)).toEqual({
      issue: "invalidShape",
      path: "nodes",
      version: 0,
    });
  });

  it("refuses a step output that is not an object", () => {
    // MUT:doc-step-output-guarded — the shape walk reads properties, so a
    // step handing back a primitive has to be caught before the walk, not by
    // whatever the primitive's property read happens to say.
    const steps: GraphDocumentMigration[] = [
      { fromVersion: 0, toVersion: 1, migrate: () => "not a document" },
    ];
    expect(problemOf(rawDocument({ version: 0 }), steps)).toEqual({
      issue: "invalidShape",
      path: "",
      version: 0,
    });
  });

  it("refuses a chain whose steps do not reach the current version", () => {
    // MUT:doc-chain-end-check — a step that declares `toVersion: 0` leaves the
    // walk on version 0; without the post-walk check its output (which claims
    // version 1 itself) would be accepted as a finished migration.
    const steps: GraphDocumentMigration[] = [
      { fromVersion: 0, toVersion: 0, migrate: (document) => ({ ...document, version: 1 }) },
    ];
    expect(problemOf(rawDocument({ version: 0 }), steps)).toEqual({
      issue: "unknownVersion",
      path: "version",
      version: 0,
    });
  });

  it("refuses a step output that carries a different version field", () => {
    // MUT:doc-step-version-field — the walk takes the version from
    // `step.toVersion`, so an envelope whose own field disagrees has to be
    // refused by the shape walk rather than believed.
    const steps: GraphDocumentMigration[] = [
      { fromVersion: 0, toVersion: 1, migrate: (document) => ({ ...document, version: 2 }) },
    ];
    expect(problemOf(rawDocument({ version: 0 }), steps)).toEqual({
      issue: "invalidShape",
      path: "version",
      version: 0,
    });
  });

  it("hands a step a copy of the envelope it migrates", () => {
    // MUT:doc-step-raw-object — handing over the envelope itself lets a step
    // that writes to its argument rewrite the value the caller still owns.
    const steps: GraphDocumentMigration[] = [
      {
        fromVersion: 0,
        toVersion: 1,
        migrate: (document) => {
          document.injected = true;
          return { ...document, version: 1 };
        },
      },
    ];
    const raw = rawDocument({ version: 0 });
    const before = JSON.parse(JSON.stringify(raw));
    const document = documentOf(raw, steps);
    expect(raw).toEqual(before);
    expect(document).not.toHaveProperty("injected");
  });

  it("refuses a migration chain that is not a list", () => {
    // MUT:doc-chain-argument — the chain is an argument, not data: a broken
    // one has to raise under its own name instead of failing inside a spread.
    for (const chain of [null, "steps", 7]) {
      expect(() =>
        Reflect.apply(migrateGraphDocument, undefined, [rawDocument(), chain]),
      ).toThrow(/additionalMigrations must be an array/);
    }
  });
});

describe("the shipped registry", () => {
  it("ships no steps while 1 is the only version", () => {
    expect(GRAPH_DOCUMENT_VERSION).toBe(1);
    expect(GRAPH_DOCUMENT_MIGRATIONS).toHaveLength(0);
    expect(Object.isFrozen(GRAPH_DOCUMENT_MIGRATIONS)).toBe(true);
  });
});

// ── The node shape ──────────────────────────────────────────────────────

describe("the node shape", () => {
  it("refuses a node that is not an object", () => {
    expect(problemOf(rawDocument({ nodes: ["a"] }))).toEqual({
      issue: "invalidShape",
      path: "nodes[0]",
      version: 1,
    });
  });

  it("refuses a node without a usable id", () => {
    expect(problemOf(rawDocument({ nodes: [rawNode({ id: "" })] })).path).toBe("nodes[0].id");
    expect(problemOf(rawDocument({ nodes: [rawNode({ id: 7 })] })).path).toBe("nodes[0].id");
    expect(problemOf(rawDocument({ nodes: [rawNode({ id: undefined })] })).path).toBe("nodes[0].id");
  });

  it("refuses a node whose rect is missing or not finite", () => {
    // MUT:doc-node-finiteness — an infinite coordinate reaches the camera
    // transform and blanks the whole board instead of one node.
    expect(problemOf(rawDocument({ nodes: [{ id: "a", y: 0, w: 1, h: 1 }] })).path).toBe(
      "nodes[0].x",
    );
    expect(problemOf(rawDocument({ nodes: [rawNode({ y: Number.POSITIVE_INFINITY })] })).path).toBe(
      "nodes[0].y",
    );
    expect(problemOf(rawDocument({ nodes: [rawNode({ h: Number.NaN })] })).path).toBe("nodes[0].h");
  });

  it("refuses a negative width or height and keeps a zero-size junction", () => {
    // MUT:doc-node-negative-size — a rect running backwards anchors its edges
    // on the wrong border, and the board's own `boardAnchorNormal` treats a
    // zero-size rect as the legal degenerate junction it is.
    expect(problemOf(rawDocument({ nodes: [rawNode({ w: -1 })] })).path).toBe("nodes[0].w");
    expect(problemOf(rawDocument({ nodes: [rawNode({ h: -1 })] })).path).toBe("nodes[0].h");
    const junction = documentOf(rawDocument({ nodes: [rawNode({ w: 0, h: 0 })], edges: [] }));
    expect(junction.nodes[0].w).toBe(0);
    expect(junction.nodes[0].h).toBe(0);
  });

  it("refuses two nodes that claim one id", () => {
    // MUT:doc-duplicate-ids — an edge addressed to a duplicated id resolves to
    // whichever node the renderer happened to look at first.
    expect(problemOf(rawDocument({ nodes: [rawNode(), rawNode()] }))).toEqual({
      issue: "duplicateNodeId",
      path: "nodes[1].id",
      version: 1,
    });
  });

  it("refuses a label that is not a string or a payload that is not a bag of named values", () => {
    expect(problemOf(rawDocument({ nodes: [rawNode({ label: 3 })] })).path).toBe("nodes[0].label");
    expect(problemOf(rawDocument({ nodes: [rawNode({ data: [] })] })).path).toBe("nodes[0].data");
  });

  it("carries the two node flags a saved graph cannot be restored without", () => {
    // MUT:doc-junction-flags — dropping either flag loses the only way a
    // document describes a junction (a painted shell on every edge elbow) or a
    // cluster frame (a pan drag swallowed by the frame meant to let it pass).
    const document = documentOf(rawDocument({
      nodes: [
        rawNode({ id: "a", w: 0, h: 0, hidden: true }),
        rawNode({ id: "b", x: 240, passthrough: true }),
      ],
    }));
    expect(document.nodes[0].hidden).toBe(true);
    expect(document.nodes[0].w).toBe(0);
    expect(document.nodes[1].passthrough).toBe(true);
    expect(document.nodes[1].hidden).toBeUndefined();
  });

  it("refuses a node flag that is not a boolean", () => {
    // MUT:doc-node-flag-type — `hidden: "yes"` is a truthy string the board
    // reads as a boolean, so coercing instead of refusing hides a node on a
    // typo.
    expect(problemOf(rawDocument({ nodes: [rawNode({ hidden: "yes" })] })).path).toBe(
      "nodes[0].hidden",
    );
    expect(problemOf(rawDocument({ nodes: [rawNode({ passthrough: 1 })] })).path).toBe(
      "nodes[0].passthrough",
    );
  });

  it("refuses an id that is only whitespace", () => {
    // MUT:doc-id-whitespace — a blank id clears a length check while nothing
    // can address it: an edge cannot name it and the board's DOM key is blank.
    for (const id of [" ", "\u00a0", "\t\n"]) {
      expect(problemOf(rawDocument({ nodes: [rawNode({ id })] })).path).toBe("nodes[0].id");
    }
  });
});

// ── The edge shape ──────────────────────────────────────────────────────

describe("the edge shape", () => {
  it("keeps every style and anchor the board speaks", () => {
    // MUT:doc-enum-tables — a table that loses a member makes a document
    // using that member unloadable; the two `Exclude` checks below stop
    // typechecking the moment a table and the board's union disagree.
    type UncoveredStyle = Exclude<BoardEdgeStyle, (typeof GRAPH_EDGE_STYLES)[number]>;
    type UncoveredAnchor = Exclude<BoardAnchorMode, (typeof GRAPH_ANCHOR_MODES)[number]>;
    const stylesCovered: UncoveredStyle extends never ? true : UncoveredStyle = true;
    const anchorsCovered: UncoveredAnchor extends never ? true : UncoveredAnchor = true;
    expect(stylesCovered).toBe(true);
    expect(anchorsCovered).toBe(true);
    // The two sizes are the board's own unions: four route styles, eight
    // anchor modes (see `utils/boardEdges.ts`).
    expect(GRAPH_EDGE_STYLES).toHaveLength(4);
    expect(GRAPH_ANCHOR_MODES).toHaveLength(8);
    for (const style of GRAPH_EDGE_STYLES) {
      const document = documentOf(rawDocument({ edges: [rawEdge({ style })] }));
      expect(document.edges[0].style).toBe(style);
    }
    for (const anchor of GRAPH_ANCHOR_MODES) {
      const document = documentOf(
        rawDocument({ edges: [rawEdge({ anchorFrom: anchor, anchorTo: anchor })] }),
      );
      expect(document.edges[0].anchorFrom).toBe(anchor);
      expect(document.edges[0].anchorTo).toBe(anchor);
    }
  });

  it("refuses an edge whose style or anchor the board cannot draw", () => {
    // MUT:doc-edge-enums — accepting any string leaves `segmentTail`'s switch
    // on its default branch, redrawing a routed edge as a straight line.
    expect(problemOf(rawDocument({ edges: [rawEdge({ style: "spline" })] }))).toEqual({
      issue: "invalidShape",
      path: "edges[0].style",
      version: 1,
    });
    expect(problemOf(rawDocument({ edges: [rawEdge({ anchorFrom: "NW" })] })).path).toBe(
      "edges[0].anchorFrom",
    );
    expect(problemOf(rawDocument({ edges: [rawEdge({ anchorTo: 4 })] })).path).toBe(
      "edges[0].anchorTo",
    );
  });

  it("refuses an endpoint that names no node", () => {
    // MUT:doc-dangling-end — an unresolved endpoint anchors at `undefined`,
    // so the edge leaves the frame without saying why.
    expect(problemOf(rawDocument({ edges: [rawEdge({ to: "ghost" })] }))).toEqual({
      issue: "danglingEdgeEnd",
      path: "edges[0].to",
      version: 1,
    });
    expect(problemOf(rawDocument({ edges: [rawEdge({ via: ["a", "ghost"] })] }))).toEqual({
      issue: "danglingEdgeEnd",
      path: "edges[0].via[1]",
      version: 1,
    });
  });

  it("refuses a via that is not a list of ids", () => {
    expect(problemOf(rawDocument({ edges: [rawEdge({ via: "a" })] })).path).toBe("edges[0].via");
    expect(problemOf(rawDocument({ edges: [rawEdge({ id: "" })] })).path).toBe("edges[0].id");
  });

  it("refuses two edges that claim one id", () => {
    // MUT:doc-duplicate-edge-ids — the board keys its edge layer, its
    // per-source fan ordinals and its edge captions by the edge id, so a
    // duplicate collides in all three.
    expect(
      problemOf(
        rawDocument({ edges: [rawEdge({ id: "e1" }), rawEdge({ id: "e1", to: "a" })] }),
      ),
    ).toEqual({ issue: "duplicateEdgeId", path: "edges[1].id", version: 1 });
  });
});

// ── The viewport ────────────────────────────────────────────────────────

describe("the viewport", () => {
  it("refuses a viewport that is not a camera triple", () => {
    // MUT:doc-viewport-k — a zoom of 0 passes a `k >= 0` test and collapses
    // the board transform to a point.
    expect(problemOf(rawDocument({ viewport: { x: 0, y: 0 } }))).toEqual({
      issue: "invalidShape",
      path: "viewport.k",
      version: 1,
    });
    expect(problemOf(rawDocument({ viewport: { x: 0, y: 0, k: 0 } })).path).toBe("viewport.k");
    expect(
      problemOf(rawDocument({ viewport: { x: 0, y: 0, k: Number.POSITIVE_INFINITY } })).path,
    ).toBe("viewport.k");
    expect(problemOf(rawDocument({ viewport: { x: "0", y: 0, k: 1 } })).path).toBe("viewport.x");
    expect(problemOf(rawDocument({ viewport: null }))).toEqual({
      issue: "invalidShape",
      path: "viewport",
      version: 1,
    });
  });
});

// ── Refusals are values, answers are stable ─────────────────────────────

describe("the answer itself", () => {
  it("refuses every non-object value instead of throwing", () => {
    const values: unknown[] = [null, undefined, 42, "document", true, [], [rawDocument()], () => rawDocument()];
    for (const value of values) {
      expect(problemOf(value)).toEqual({ issue: "notAnObject", path: "" });
    }
  });

  it("answers the same value twice the same way", () => {
    const raw = rawDocument();
    // Byte for byte, key ORDER included: `toEqual` ignores key order, so a
    // rebuild that walked a Set or an object's insertion order would still
    // read as "equal" there.
    expect(JSON.stringify(documentOf(raw))).toBe(JSON.stringify(documentOf(raw)));
    const broken = rawDocument({ nodes: [rawNode({ id: "" })] });
    expect(problemOf(broken)).toEqual(problemOf(broken));
  });
});

// ── Alignment with the surface that consumes it ─────────────────────────

describe("the board alignment", () => {
  it("speaks the node and edge shapes HkBoard already consumes", () => {
    // Compile-time witness: these two assignments stop typechecking the
    // moment the envelope drifts away from the board's own inputs.
    const document = documentOf(rawDocument());
    const node: BoardNodeInput = document.nodes[0];
    const edge: BoardEdgeInput = document.edges[0];
    expect(node.id).toBe("a");
    expect(edge.from).toBe("a");
    expect(edge.style).toBeUndefined();
  });
});
