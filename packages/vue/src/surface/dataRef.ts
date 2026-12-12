/**
 * JSON Pointer (RFC 6901) access for the deterministic-surface data model.
 *
 * Upstreamed from shittim-chest's chat lane (hikari #1727 follow-up): the
 * contract crate validates a pointer's SHAPE, resolving and writing it is the
 * host's job, and BOTH hosts — the chat block and this library's
 * `HkSurfaceHost` — must resolve it identically or the same action would
 * report different context values.
 *
 * The data model is arbitrary JSON. Values are cloned on read: a consumer must
 * never hold a live reference into the model, or a later patch would mutate
 * data that is already on screen.
 *
 * Scope of the copy: the code and the tests below are `shittim-chest`'s file
 * with one behavioural change — `readPointer` returns a clone where the chest
 * copy hands back a live reference (see its own doc comment), because this host
 * passes the value to `onAction` as the resolved action context. That write-back
 * to the chest copy has NOT been synced: it belongs to the surface expansion's
 * icon slice, or to a PR of its own. So the two dataRef copies differ in that
 * one line and nowhere else — while the two HOSTS around them still differ in
 * the ways the `HkSurfaceHost` header records (an RPC versus a prop, a host's
 * error vocabulary versus `isGone`, toast/i18n versus `onError`, a copied
 * revision versus the generated constant).
 */

/** Decode one pointer segment: `~1` → `/`, `~0` → `~` (RFC 6901 §4). The
 *  order matters — `~01` must decode to `~1`, not `/`. */
export function decodeSegment(segment: string): string {
  return segment.replace(/~1/g, "/").replace(/~0/g, "~");
}

/** Split a pointer into decoded segments. The empty pointer (`""`) names
 *  the whole document and yields `[]`. */
export function pointerSegments(pointer: string): string[] {
  if (pointer === "") return [];
  // A pointer that does not start with `/` addresses nothing — callers treat
  // a `null` read as "no such value" and render accordingly.
  if (!pointer.startsWith("/")) return [];
  return pointer.slice(1).split("/").map(decodeSegment);
}

function isContainer(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === "object" && value !== null;
}

/**
 * Read the value a pointer addresses, or `undefined` when any segment is
 * missing. Arrays accept numeric indices; a non-index segment on an array
 * (or `-`, the append marker) reads as missing.
 *
 * The result is a COPY (see [`cloneValue`]), which is what the file header
 * promises and what makes the boundary real. A live reference out of the model
 * is not merely untidy here: `HkSurfaceHost` hands these values to a host's
 * `onAction` as the action's resolved `context`, so a host that writes to what
 * it was given would edit the surface's own data model from outside — and the
 * next `patchData` would re-apply on top of that edit. The cost is one deep
 * clone per resolved pointer, on a click, not per frame.
 *
 * `undefined` stays `undefined`: "no such value" must remain distinguishable
 * from "the value is null".
 */
export function readPointer(model: unknown, pointer: string): unknown {
  let current: unknown = model;
  for (const segment of pointerSegments(pointer)) {
    if (!isContainer(current)) return undefined;
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(segment)) return undefined;
      const index = Number(segment);
      if (index >= current.length) return undefined;
      current = current[index];
    } else {
      if (!Object.prototype.hasOwnProperty.call(current, segment)) return undefined;
      current = current[segment as string];
    }
  }
  // A COPY, not the live node: see the doc comment. `undefined` passes through
  // `cloneValue` unchanged, so "no such value" stays distinguishable.
  return cloneValue(current);
}

/** Structured-clone a JSON value so callers cannot alias the model. */
export function cloneValue<T>(value: T): T {
  if (value === undefined) return value;
  return structuredClone(value);
}

/**
 * Immutably write `value` at `pointer`, creating intermediate objects (and
 * arrays, when the next segment is numeric or `-`) as needed.
 *
 * Structural sharing keeps Vue's reactivity tractable: only the nodes on
 * the pointer's path are copied, everything else keeps its identity.
 * Writing to the empty pointer replaces the whole model.
 */
export function writePointer(model: unknown, pointer: string, value: unknown): unknown {
  const segments = pointerSegments(pointer);
  if (segments.length === 0) return cloneValue(value);

  function assign(container: unknown, depth: number): unknown {
    const segment = segments[depth];
    const last = depth === segments.length - 1;
    const nextIsIndex = last ? false : /^\d+$/.test(segments[depth + 1]);

    if (Array.isArray(container)) {
      // `-` appends (RFC 6901's array convention); indices beyond the end
      // are refused rather than silently creating sparse holes.
      const copy = container.slice();
      if (segment === "-") {
        copy.push(last ? cloneValue(value) : assign(undefined, depth + 1));
      } else if (/^\d+$/.test(segment)) {
        const index = Number(segment);
        if (index > copy.length) return container;
        copy[index] = last ? cloneValue(value) : assign(copy[index], depth + 1);
      } else {
        return container;
      }
      return copy;
    }

    const base: Record<string, unknown> =
      isContainer(container) && !Array.isArray(container)
        ? { ...(container as Record<string, unknown>) }
        : {};
    if (last) {
      base[segment] = cloneValue(value);
    } else {
      const existing = base[segment];
      const child = existing === undefined && nextIsIndex ? [] : existing;
      base[segment] = assign(child, depth + 1);
    }
    return base;
  }

  return assign(model, 0);
}

/**
 * Immutably delete the value at `pointer`. Deleting a missing path is a
 * no-op that returns the model unchanged (patches routinely name pointers
 * a racing producer already removed); deleting the whole model yields
 * `undefined`.
 */
export function removePointer(model: unknown, pointer: string): unknown {
  const segments = pointerSegments(pointer);
  if (segments.length === 0) return undefined;

  function remove(container: unknown, depth: number): unknown {
    if (!isContainer(container)) return container;
    const segment = segments[depth];
    const last = depth === segments.length - 1;

    if (Array.isArray(container)) {
      const copy = container.slice();
      if (!/^\d+$/.test(segment)) return copy;
      const index = Number(segment);
      if (index >= copy.length) return copy;
      if (last) copy.splice(index, 1);
      else copy[index] = remove(copy[index], depth + 1);
      return copy;
    }

    const copy = { ...(container as Record<string, unknown>) };
    if (!Object.prototype.hasOwnProperty.call(copy, segment)) return copy;
    if (last) delete copy[segment];
    else copy[segment] = remove(copy[segment], depth + 1);
    return copy;
  }

  return remove(model, 0);
}

/**
 * Apply a `patchData` payload's `set` map and `removals` list to a model.
 * `set` is an object keyed by pointer (the contract chose a map over a pair
 * list: pointers are unique by construction).
 */
export function applyDataPatch(
  model: unknown,
  set: Record<string, unknown> | undefined,
  removals: string[] | undefined,
): unknown {
  let next = model;
  if (set) {
    for (const [pointer, value] of Object.entries(set)) {
      next = writePointer(next, pointer, value);
    }
  }
  if (removals) {
    for (const pointer of removals) {
      next = removePointer(next, pointer);
    }
  }
  return next;
}
