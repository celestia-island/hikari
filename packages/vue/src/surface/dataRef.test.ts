import { describe, expect, it } from "vitest";

import {
  applyDataPatch,
  cloneValue,
  pointerSegments,
  readPointer,
  removePointer,
  writePointer,
} from "./dataRef";

describe("JSON Pointer segments", () => {
  it("decodes ~1 before ~0 (returning ~1 to / would be wrong)", () => {
    expect(pointerSegments("/a~1b")).toEqual(["a/b"]);
    expect(pointerSegments("/a~0b")).toEqual(["a~0b".replace("~0", "~")]);
    // `~01` must decode to `~1`, never to `/`. (MUT:dataRef-unescape-order)
    expect(pointerSegments("/a~01b")).toEqual(["a~1b"]);
  });

  it("treats the empty pointer as the whole document", () => {
    expect(pointerSegments("")).toEqual([]);
  });

  it("yields no segments for a pointer without a leading slash", () => {
    expect(pointerSegments("plain")).toEqual([]);
  });
});

describe("readPointer", () => {
  const model = { a: { b: [10, { c: "deep" }] }, "x/y": 1, "m~n": 2 };

  it("walks objects and array indices", () => {
    expect(readPointer(model, "/a/b/0")).toBe(10);
    expect(readPointer(model, "/a/b/1/c")).toBe("deep");
  });

  it("resolves escaped keys", () => {
    expect(readPointer(model, "/x~1y")).toBe(1);
    expect(readPointer(model, "/m~0n")).toBe(2);
  });

  it("returns undefined for a missing path", () => {
    expect(readPointer(model, "/a/nope")).toBeUndefined();
    expect(readPointer(model, "/a/b/9")).toBeUndefined();
  });

  it("returns a COPY, so a host cannot edit the model through it", () => {
    // The boundary `HkSurfaceHost` depends on: the value it hands a host as
    // the action's resolved `context` comes from here, and a host that writes
    // to what it was given must not be editing the surface's own data model.
    // MUT:surface-readpointer-live-reference returns the live node instead.
    const live = { deep: { list: [1, 2] } };
    const source = { ref: live };
    const read = readPointer(source, "/ref") as typeof live;
    expect(read).toEqual(live);
    expect(read).not.toBe(live);
    expect(read.deep).not.toBe(live.deep);
    read.deep.list.push(3);
    read.deep.list[0] = 99;
    expect(live.deep.list).toEqual([1, 2]);
  });
});

describe("writePointer", () => {
  it("writes a single key without mutating the source", () => {
    const model = { count: 1 };
    const next = writePointer(model, "/count", 2) as { count: number };
    expect(next.count).toBe(2);
    expect(model.count).toBe(1);
  });

  it("creates intermediate objects", () => {
    const next = writePointer({}, "/filter/channel", "A") as Record<string, unknown>;
    expect(next).toEqual({ filter: { channel: "A" } });
  });

  it("clones values so the caller cannot alias the model", () => {
    const value = { deep: [1, 2] };
    const next = writePointer({}, "/slot", value) as { slot: unknown };
    (next.slot as { deep: number[] }).deep.push(3);
    expect(value.deep).toEqual([1, 2]);
  });

  it("keeps untouched branches identical (structural sharing)", () => {
    const untouched = { stable: true };
    const model = { keep: untouched, mutate: 1 };
    const next = writePointer(model, "/mutate", 2) as { keep: unknown };
    expect(next.keep).toBe(untouched);
  });

  it("replaces the whole model for the empty pointer", () => {
    expect(writePointer({ a: 1 }, "", { b: 2 })).toEqual({ b: 2 });
  });
});

describe("removePointer", () => {
  it("deletes a key", () => {
    expect(removePointer({ a: 1, b: 2 }, "/a")).toEqual({ b: 2 });
  });

  it("removes an array element", () => {
    expect(removePointer({ list: [1, 2, 3] }, "/list/1")).toEqual({ list: [1, 3] });
  });

  it("is a no-op for a missing path", () => {
    const model = { a: 1 };
    expect(removePointer(model, "/nope/deep")).toEqual({ a: 1 });
  });
});

describe("applyDataPatch", () => {
  it("applies a multi-key set plus removals in one pass", () => {
    const model = { a: 1, b: 2, stale: true };
    const next = applyDataPatch(model, { "/a": 10, "/b": 20, "/c": 30 }, ["/stale"]);
    expect(next).toEqual({ a: 10, b: 20, c: 30 });
    expect(model).toEqual({ a: 1, b: 2, stale: true });
  });

  it("returns the model untouched for an empty patch", () => {
    const model = { a: 1 };
    expect(applyDataPatch(model, undefined, undefined)).toBe(model);
  });
});

describe("cloneValue", () => {
  it("deep-clones and passes undefined through", () => {
    const src = { a: [1] };
    const copy = cloneValue(src) as { a: number[] };
    copy.a.push(2);
    expect(src.a).toEqual([1]);
    expect(cloneValue(undefined)).toBeUndefined();
  });
});
