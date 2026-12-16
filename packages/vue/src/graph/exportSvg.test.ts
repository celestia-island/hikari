/**
 * exportSvg.test.ts — what a serialized graph document promises.
 *
 * The exporter is string-only by design, so every assertion here reads the
 * markup it produces: the frame it declares, the boxes and routes it paints,
 * the bytes it repeats, and the values it escapes. Every expected path below
 * is a LITERAL written out by hand from the model's own geometry — a test that
 * recomputed one with the production helper would agree with any helper.
 *
 * One claim this file cannot make on its own: that the routing formula is the
 * one HkBoard itself runs. That equality is the job of
 * `exportSvg.mirror.contract.test.ts`, which mounts the board and compares the
 * two strings; here nothing imports `boardEdges`, on purpose.
 */

import { describe, expect, it } from "vitest";

import {
  GRAPH_SVG_NAMESPACE,
  exportGraphSvg,
  graphSvgViewBox,
  type GraphSvgEdge,
  type GraphSvgInput,
  type GraphSvgNode,
  type GraphSvgTheme,
} from "./exportSvg";

/** The five colors a document cannot inherit from a page. */
const THEME: GraphSvgTheme = {
  nodeFill: "#ffffff",
  nodeStroke: "#336699",
  nodeInk: "#111111",
  edgeStroke: "#888888",
  edgeInk: "#888888",
};

/** A frame that maps world 1:1 onto screen, so every coordinate below is
 *  readable straight off the model. */
const camera = { x: 0, y: 0, k: 1 };
const viewport = { w: 800, h: 600 };

function model(
  nodes: GraphSvgNode[],
  edges: GraphSvgEdge[] = [],
  overrides: Partial<GraphSvgInput> = {},
): GraphSvgInput {
  return { nodes, edges, camera, viewport, theme: THEME, ...overrides };
}

/** The `d` of the document's first `path`. */
function firstPath(svg: string): string {
  const found = /<path d="([^"]*)"/.exec(svg);
  if (found === null) throw new Error(`no path in: ${svg}`);
  return found[1];
}

/** Two 100×40 boxes on one row, 100 world px apart: a's center is (50, 20)
 *  and b's is (250, 20), so the center-border anchors land on (100, 20) and
 *  (200, 20). */
const boxA: GraphSvgNode = { id: "a", x: 0, y: 0, w: 100, h: 40 };
const boxB: GraphSvgNode = { id: "b", x: 200, y: 0, w: 100, h: 40 };

describe("the frame", () => {
  it("is the camera's inverse, in world units", () => {
    // screen = world·k + (x, y) inverted: world = (0 - pan) / k.
    // MUT:viewbox-sign (the pan added instead of subtracted)
    expect(graphSvgViewBox({ x: -100, y: -50, k: 2 }, { w: 800, h: 600 })).toEqual({
      x: 50,
      y: 25,
      w: 400,
      h: 300,
    });
    expect(graphSvgViewBox({ x: 0, y: 0, k: 1 }, { w: 800, h: 600 })).toEqual({
      x: 0,
      y: 0,
      w: 800,
      h: 600,
    });
  });

  it("refuses a camera it cannot invert", () => {
    expect(() => graphSvgViewBox({ x: 0, y: 0, k: 0 }, viewport)).toThrow(/camera\.k/);
    expect(() => graphSvgViewBox({ x: 0, y: 0, k: -1 }, viewport)).toThrow(/camera\.k/);
    expect(() => graphSvgViewBox({ x: 0, y: 0, k: 1 }, { w: 0, h: 600 })).toThrow(/viewport\.w/);
  });

  it("refuses a zoom that is not finite", () => {
    // An infinite zoom passes the `k > 0` test, and its quotients are all
    // zero: without this guard the frame inverts to a silent 0 x 0 rect.
    // MUT:viewbox-k-finite-dropped (the camera.k finite check removed)
    expect(() => graphSvgViewBox({ x: 0, y: 0, k: Number.POSITIVE_INFINITY }, viewport)).toThrow(
      /camera\.k must be a finite number, got Infinity/,
    );
  });

  // The zero-dimension guard is four conjuncts, and each of these arms makes
  // exactly ONE of them fire — deletion of any single conjunct leaves the
  // other three arms green, so a guard that lost one dimension shows up as
  // that dimension's own failure instead of passing quietly.
  it("refuses a frame whose inverse overflows", () => {
    // A subnormal zoom is positive and finite (so the zoom guard passes) and
    // its quotients are not: the frame is legal, the inverse is infinite.
    // MUT:viewbox-quotient-unchecked (the four finite checks removed)
    expect(() => graphSvgViewBox({ x: 0, y: 0, k: 5e-324 }, viewport)).toThrow(
      /the inverse frame (left|top|width|height)/,
    );
  });

  it("refuses a frame width that rounds away", () => {
    // A 0.004px frame still has a viewBox with extent (0.02 x 3000), so only
    // the root `width` prints as `0` — a well-formed file that paints nothing.
    // MUT:guard-drop-frame-w
    expect(() =>
      exportGraphSvg(
        model([boxA], [], {
          camera: { x: 0, y: 0, k: 0.2 },
          viewport: { w: 0.004, h: 600 },
        }),
      ),
    ).toThrow(/would serialise to 0 x 600 px/);
  });

  it("refuses a frame height that rounds away", () => {
    // The mirror of the width arm: 800 x 0.004 at k = 0.2 keeps the viewBox
    // (4000 x 0.02), so `height` alone prints as `0`.
    // MUT:guard-drop-frame-h
    expect(() =>
      exportGraphSvg(
        model([boxA], [], {
          camera: { x: 0, y: 0, k: 0.2 },
          viewport: { w: 800, h: 0.004 },
        }),
      ),
    ).toThrow(/would serialise to 800 x 0 px/);
  });

  it("refuses a viewBox width that rounds away", () => {
    // An 800 x 100000 frame at k = 1e6 is 0.0008 x 0.1 world px: the frame
    // prints, the height still has extent, and only the viewBox width is 0.
    // MUT:guard-drop-box-w
    expect(() =>
      exportGraphSvg(
        model([boxA], [], {
          camera: { x: 0, y: 0, k: 1e6 },
          viewport: { w: 800, h: 100000 },
        }),
      ),
    ).toThrow(/with a viewBox of 0 x 0\.1/);
  });

  it("refuses a viewBox height that rounds away", () => {
    // The transposed arm: 100000 x 800 at k = 1e6 is 0.1 x 0.0008 world px,
    // so the viewBox width survives and only its height is 0.
    // MUT:guard-drop-box-h
    expect(() =>
      exportGraphSvg(
        model([boxA], [], {
          camera: { x: 0, y: 0, k: 1e6 },
          viewport: { w: 100000, h: 800 },
        }),
      ),
    ).toThrow(/with a viewBox of 0\.1 x 0,/);
  });

  it("refuses a viewBox that collapses on both axes", () => {
    // 800 x 600 at k = 250000 is a 0.0032 x 0.0024 world frame, so both
    // viewBox dimensions round to 0 while the frame prints (SVG 1.1 §7.7
    // disables rendering for a zero viewBox dimension).
    expect(() =>
      exportGraphSvg(model([boxA], [], { camera: { x: 0, y: 0, k: 250000 } })),
    ).toThrow(/with a viewBox of 0 x 0, and a zero dimension/);
  });
});

describe("the document", () => {
  it("is one standalone root carrying the frame", () => {
    const svg = exportGraphSvg(model([boxA]));
    expect(
      svg.startsWith(
        `<svg xmlns="${GRAPH_SVG_NAMESPACE}" width="800" height="600" viewBox="0 0 800 600">`,
      ),
    ).toBe(true);
    expect(svg.endsWith("</svg>")).toBe(true);
    // No prolog and no doctype: the same bytes are a .svg file, a data: URL
    // payload and an inline fragment, and a prolog breaks the last one.
    expect(svg).not.toContain("<?xml");
    expect(svg).not.toContain("<!DOCTYPE");
    // Nothing to fetch: a document that referenced anything could not be a
    // data: URL.
    expect(svg).not.toContain("xlink");
    expect(svg).not.toContain("href=");
  });

  it("paints the theme background under everything only when asked", () => {
    const bare = exportGraphSvg(model([boxA]));
    const filled = exportGraphSvg(
      model([boxA], [], { theme: { ...THEME, background: "#fafafa" } }),
    );
    expect(bare).not.toContain("#fafafa");
    // The background rect is the frame itself; the node box is the second.
    expect(filled.match(/<rect /g)).toHaveLength(2);
    expect(filled).toContain(`<rect x="0" y="0" width="800" height="600" fill="#fafafa"/>`);
  });

  it("repeats the same bytes for the same model", () => {
    const once = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", label: "to b" }]),
    );
    const twice = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", label: "to b" }]),
    );
    expect(twice).toBe(once);
  });

  it("reads a frozen model without writing to it", () => {
    const frozen = deepFreeze(
      model([{ ...boxA }, { ...boxB }], [{ id: "ab", from: "a", to: "b" }], {
        theme: { ...THEME },
      }),
    );
    expect(() => exportGraphSvg(frozen)).not.toThrow();
  });
});

describe("node boxes", () => {
  it("paints a box and a centered caption", () => {
    const svg = exportGraphSvg(model([{ id: "a", x: 10, y: 20, w: 100, h: 40, label: "Alpha" }]));
    expect(svg).toContain('<g data-node-id="a">');
    expect(svg).toContain(
      '<rect x="10" y="20" width="100" height="40" rx="4" fill="#ffffff" stroke="#336699" stroke-width="1"/>',
    );
    expect(svg).toContain(
      '<text x="60" y="40" fill="#111111" font-family="system-ui, sans-serif" font-size="10" text-anchor="middle" dominant-baseline="central">Alpha</text>',
    );
  });

  it("paints no caption element for a node without one", () => {
    expect(exportGraphSvg(model([boxA]))).not.toContain("<text");
    expect(exportGraphSvg(model([{ ...boxA, label: "" }]))).not.toContain("<text");
  });

  it("keeps a coordinate past the scaling range in a finite spelling", () => {
    // `value * 100` overflows at `Number.MAX_VALUE / 100`, and the fallback
    // is what stops the attribute from reading `Infinity`.
    // MUT:scaling-fallback-dropped
    const svg = exportGraphSvg(
      model([{ id: "a", x: Number.MAX_VALUE, y: 0, w: 0, h: 10 }]),
    );
    expect(svg).not.toContain("Infinity");
    expect(svg).toContain('x="1.7976931348623157e+308"');
  });

  it("rounds a coordinate to two decimals", () => {
    const svg = exportGraphSvg(model([{ id: "a", x: 1.23456, y: 2.0001, w: 0.5, h: 10 }]));
    // MUT:format-number-unrounded (the formatter handing the raw number on)
    expect(svg).toContain('<rect x="1.23" y="2" width="0.5" height="10"');
  });

  it("takes its geometry from the theme", () => {
    const svg = exportGraphSvg(
      model([{ ...boxA, label: "A" }, boxB], [{ id: "ab", from: "a", to: "b", label: "to b" }], {
        theme: {
          ...THEME,
          fontFamily: "Inter, sans-serif",
          nodeRadius: 9,
          nodeStrokeWidth: 2.5,
          nodeFontSize: 14,
          edgeStrokeWidth: 3,
          edgeFontSize: 16,
        },
      }),
    );
    // MUT:theme-radius-ignored (the constant painted instead of the theme)
    expect(svg).toContain('rx="9"');
    expect(svg).toContain('stroke-width="2.5"');
    expect(svg).toContain('stroke-width="3"');
    expect(svg).toContain('font-size="14"');
    expect(svg).toContain('font-size="16"');
    expect(svg).toContain('font-family="Inter, sans-serif"');
  });
});

describe("edge routes", () => {
  it("leaves and arrives on the borders a straight route joins", () => {
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", style: "straight" }]),
    );
    expect(firstPath(svg)).toBe("M 100 20 L 200 20");
  });

  it("defaults to the board's own orthogonal elbow", () => {
    const svg = exportGraphSvg(model([boxA, boxB], [{ id: "ab", from: "a", to: "b" }]));
    // MUT:default-style-straight (a straight default instead of the board's
    // orthogonal elbow)
    expect(firstPath(svg)).toBe("M 100 20 H 150 V 20 H 200");
  });

  it("routes through a junction it does not paint", () => {
    // s -> t through the zero-size junction j at (100, 100). The border
    // anchors are (30, 20) and (210, 200); each orthogonal leg bends at the
    // midpoint of its own x span, so the string carries both junction coordinates.
    const svg = exportGraphSvg(
      model(
        [
          { id: "s", x: 0, y: 0, w: 40, h: 20 },
          { id: "j", x: 100, y: 100, w: 0, h: 0, hidden: true },
          { id: "t", x: 200, y: 200, w: 40, h: 20 },
        ],
        [{ id: "st", from: "s", to: "t", via: ["j"] }],
      ),
    );
    // MUT:via-ignored (a route that skips the junction centers)
    expect(firstPath(svg)).toBe("M 30 20 H 65 V 100 H 100 H 155 V 200 H 210");
    // MUT:hidden-paints (the paint loop without its hidden filter wraps the
    // junction in a group of its own — a junction is never painted)
    expect(svg).not.toContain('data-node-id="j"');
  });

  it("arrives along the border normal a bezier needs", () => {
    // Anchored top -> bottom: a is the top-border midpoint (50, 0) with the
    // outward normal (0, -1), b is the bottom-border midpoint (250, 40) with
    // (0, 1). Both normals are VERTICAL while the route travels horizontally,
    // so the handles leave the anchors upward and arrive downward: the leg is
    // hypot(200, 40)/2 = 101.98 long, giving control points (50, -101.98) and
    // (250, 141.98). A curve drawn from the travel axis instead would put them
    // on the row itself and does not land on these points.
    // MUT:tangents-dropped
    const svg = exportGraphSvg(
      model([boxA, boxB], [
        { id: "ab", from: "a", to: "b", style: "bezier", anchorFrom: "top", anchorTo: "bottom" },
      ]),
    );
    expect(firstPath(svg)).toBe("M 50 0 C 50 -102, 250 142, 250 40");
  });

  it("paints the caption at the route midpoint", () => {
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", style: "straight", label: "to b" }]),
    );
    expect(svg).toContain(
      '<text data-edge-id="ab" x="150" y="20" fill="#888888" font-family="system-ui, sans-serif" font-size="12" text-anchor="middle" dominant-baseline="central">to b</text>',
    );
  });

  it("gives every caption its own edge id", () => {
    // Two labelled edges in one document: each <text> carries the id of the
    // edge it belongs to, in edge order (a borrowed id would still compare
    // equal on position and text).
    // MUT:caption-id-borrowed
    const svg = exportGraphSvg(
      model(
        [boxA, boxB, { id: "c", x: 400, y: 0, w: 100, h: 40 }],
        [
          { id: "e1", from: "a", to: "b", label: "first" },
          { id: "e2", from: "b", to: "c", label: "second" },
        ],
      ),
    );
    const captions = [
      ...svg.matchAll(/<text data-edge-id="([^"]*)"[^>]*>([^<]*)<\/text>/g),
    ].map((found) => [found[1], found[2]]);
    expect(captions).toEqual([
      ["e1", "first"],
      ["e2", "second"],
    ]);
  });

  it("paints no caption for an edge whose label is empty", () => {
    // The node side of this branch is `paints no caption element for a node
    // without one`; an empty edge caption would add a text node nothing reads.
    // MUT:edge-empty-label-painted
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", label: "" }]),
    );
    expect(svg).not.toContain("<text");
  });

  it("paints the routes under the boxes and the captions above them", () => {
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: "ab", from: "a", to: "b", label: "to b" }]),
    );
    const route = svg.indexOf('<g data-edge-id="ab">');
    const firstBox = svg.indexOf('<g data-node-id="a">');
    const captionText = svg.indexOf('<text data-edge-id="ab"');
    // MUT:layer-order-swapped (the boxes emitted before the routes)
    expect(route).toBeLessThan(firstBox);
    // MUT:caption-under-nodes (the caption pass flushed before the node pass)
    expect(captionText).toBeGreaterThan(firstBox);
  });
});

describe("escaping", () => {
  it("escapes a caption and an id before they enter the markup", () => {
    const svg = exportGraphSvg(
      model([{ id: 'a&"b', x: 0, y: 0, w: 10, h: 10, label: "<b> & \"q\" 'x'" }]),
    );
    // MUT:escape-amp (a bare ampersand survives the escape pass)
    expect(svg).toContain('data-node-id="a&amp;&quot;b"');
    expect(svg).toContain("&lt;b&gt; &amp; &quot;q&quot; &apos;x&apos;");
    expect(svg).not.toContain("<b>");
  });

  it("escapes once, not twice", () => {
    // A second pass over the emitted `&amp;` would print `&amp;amp;` and the
    // reader would see a literal "&amp;" in the caption.
    const svg = exportGraphSvg(model([{ ...boxA, label: "a & b" }]));
    expect(svg).toContain(">a &amp; b</text>");
    expect(svg).not.toContain("&amp;amp;");
  });

  it("escapes a theme value that lands in an attribute", () => {
    const svg = exportGraphSvg(
      model([{ ...boxA, label: "A" }], [], {
        theme: { ...THEME, fontFamily: 'Inter "Display", sans-serif' },
      }),
    );
    // MUT:escape-quote (a quote in an attribute value closes the attribute)
    expect(svg).toContain('font-family="Inter &quot;Display&quot;, sans-serif"');
  });

  it("escapes an edge id at both places it is written", () => {
    // The edge group's id and the caption's own id are two separate call
    // sites; a caption hangs outside its edge group, so each must escape.
    // MUT:edge-id-unescaped (either data-edge-id written raw)
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: 'e&"1', from: "a", to: "b", label: "L" }]),
    );
    expect(svg).toContain('<g data-edge-id="e&amp;&quot;1">');
    expect(svg).toContain('<text data-edge-id="e&amp;&quot;1"');
    expect(svg).not.toContain('data-edge-id="e&"1"');
  });

  it("escapes every colour the theme supplies", () => {
    // Each colour lands in an attribute; an unescaped one could close it.
    // MUT:theme-colour-unescaped (any colour written without the escape)
    const hostile = '#fff" onmouseover="x';
    const svg = exportGraphSvg(
      model([boxA, boxB], [{ id: "e", from: "a", to: "b", label: "L" }], {
        theme: { ...THEME, nodeFill: hostile, nodeStroke: hostile, nodeInk: hostile, edgeStroke: hostile, edgeInk: hostile },
      }),
    );
    expect(svg).not.toContain(hostile);
    const escaped = '#fff&quot; onmouseover=&quot;x';
    for (const attribute of ["fill", "stroke"]) {
      expect(svg).toContain(`${attribute}="${escaped}"`);
    }
  });
});

describe("XML legality", () => {
  // XML 1.0's `Char` production: #x9 | #xA | #xD | [#x20-#xD7FF]
  // | [#xE000-#xFFFD] | [#x10000-#x10FFFF]. Written out here on purpose — a
  // test that imported the module's own predicate would agree with it.
  const isXmlChar = (point: number): boolean =>
    point === 0x09 ||
    point === 0x0a ||
    point === 0x0d ||
    (point >= 0x20 && point <= 0xd7ff) ||
    (point >= 0xe000 && point <= 0xfffd) ||
    (point >= 0x10000 && point <= 0x10ffff);

  /** Every code point in the document that XML 1.0 cannot carry. */
  const illegalPoints = (svg: string): string[] =>
    [...svg]
      .map((character) => character.codePointAt(0) ?? 0)
      .filter((point) => !isXmlChar(point))
      .map((point) => `U+${point.toString(16).toUpperCase().padStart(4, "0")}`);

  it("carries no code point a parser would refuse", () => {
    // Every C0 control (a log line or a syslog payload), the two
    // noncharacters, a lone high surrogate, and the three whitespace
    // characters that have a legal spelling of their own.
    const nasty = "\u0000\u0001\u0008\u000b\u000c\u000e\u001f\ufffe\uffff\ud800\t\n\r";
    const svg = exportGraphSvg(
      model([{ id: `n${nasty}`, x: 0, y: 0, w: 10, h: 10, label: nasty }]),
    );
    // MUT:xml-invalid-char-passthrough (the raw character reaches the file)
    expect(illegalPoints(svg)).toEqual([]);
    expect(svg).toContain("\uFFFD");
    expect(svg).not.toContain("\ufffe");
    expect(svg).not.toContain("\ud800");
  });

  it("writes an id's TAB / LF / CR as character references", () => {
    // A literal one is folded to a space by the parser's attribute-value
    // normalisation, so a host reading `data-node-id` back would get a
    // different id than the one its model declared.
    const svg = exportGraphSvg(model([{ id: "alarm\tack\nlost\rbid", x: 0, y: 0, w: 10, h: 10 }]));
    // MUT:attribute-ref-folded (literal whitespace inside the attribute value)
    expect(svg).toContain('data-node-id="alarm&#9;ack&#10;lost&#13;bid"');
    expect(svg).not.toContain('data-node-id="alarm\tack');
  });
});

describe("an empty model", () => {
  it("is still a document, with nothing painted in it", () => {
    const svg = exportGraphSvg(model([]));
    expect(svg).not.toContain("<rect");
    expect(svg).not.toContain("<path");
    expect(svg).not.toContain("<text");
    expect(svg).toContain('viewBox="0 0 800 600"');
    expect(svg.split("\n")).toHaveLength(2);
  });
});

describe("a model the export cannot draw", () => {
  it("refuses an edge that names a node it does not declare", () => {
    // The board skips an edge whose end it cannot find, because a live
    // surface redraws as soon as its model does; a snapshot does not get to,
    // or the file loses the edge with nothing left to notice it.
    // MUT:dangling-edge-drawn (a missing node silently stands in as a
    // degenerate junction instead of refusing)
    expect(() =>
      exportGraphSvg(model([boxA], [{ id: "ab", from: "a", to: "gone" }])),
    ).toThrow(/edges\[0\]\.to names a node the model does not declare: "gone"/);
    expect(() =>
      exportGraphSvg(model([boxA], [{ id: "ab", from: "a", to: "a", via: ["gone"] }])),
    ).toThrow(/edges\[0\]\.via\[0\] names a node the model does not declare/);
  });

  it("refuses a route whose geometry overflows", () => {
    // Two finite boxes a double range apart: every guard above passes (each
    // coordinate is finite, each extent is at least zero, the frame is fine),
    // and the anchor math overflows to Infinity, which `boardEdges` rounds
    // back into the path as `NaN`.
    // MUT:route-path-unchecked (the finished `d` written without the check)
    expect(() =>
      exportGraphSvg(
        model(
          [
            { id: "a", x: -1e308, y: 0, w: 100, h: 40 },
            { id: "b", x: 1e308, y: 0, w: 100, h: 40 },
          ],
          [{ id: "ab", from: "a", to: "b" }],
        ),
      ),
    ).toThrow(/edges\[0\]\.path is not a finite route/);
  });

  it("refuses a route whose geometry overflows to Infinity", () => {
    // The other spelling: a finite anchor at 1e308 survives `boardEdges`'
    // anchor math and only its rounding (x10) overflows, so the `d` reads
    // `M Infinity …` rather than `NaN`.
    // MUT:route-path-unchecked (the finished `d` written without the check)
    expect(() =>
      exportGraphSvg(
        model(
          [
            { id: "a", x: 1e308, y: 0, w: 0, h: 10 },
            { id: "b", x: 0, y: 200, w: 100, h: 10 },
          ],
          [{ id: "ab", from: "a", to: "b", style: "straight" }],
        ),
      ),
    ).toThrow(/edges\[0\]\.path is not a finite route/);
  });

  it("refuses a node caption whose derived centre overflows", () => {
    // `x + w / 2` in doubles: a node at MAX_VALUE with a MAX_VALUE width has
    // a finite rect and an infinite centre, so the SAME node exports fine
    // without a caption and refuses with one — the fifth refusal class.
    const nodes = [{ id: "a", x: Number.MAX_VALUE, y: 0, w: Number.MAX_VALUE, h: 10 }];
    expect(() => exportGraphSvg(model([{ ...nodes[0], label: "A" }]))).toThrow(
      /nodes\[0\] caption x/,
    );
    expect(exportGraphSvg(model(nodes))).toContain('x="1.7976931348623157e+308"');
  });

  it("refuses a box it cannot attribute a coordinate to", () => {
    // MUT:extent-boundary-off-by-one (the extent guard moved one unit down,
    // so a shallow negative extent slips through)
    expect(() => exportGraphSvg(model([{ id: "a", x: 0, y: 0, w: -1, h: 10 }]))).toThrow(
      /nodes\[0\]\.w/
    );
    expect(() => exportGraphSvg(model([{ id: "a", x: Number.NaN, y: 0, w: 10, h: 10 }]))).toThrow(
      /nodes\[0\]\.x/
    );
  });
});


/** Freeze a model down to its leaves, so a write during the export throws. */
function deepFreeze(input: GraphSvgInput): GraphSvgInput {
  for (const node of input.nodes) Object.freeze(node);
  for (const edge of input.edges) Object.freeze(edge);
  Object.freeze(input.nodes);
  Object.freeze(input.edges);
  Object.freeze(input.camera);
  Object.freeze(input.viewport);
  Object.freeze(input.theme);
  Object.freeze(input);
  return input;
}
