// mirrorFoldBridge.ts — slice-1 loader for the mirror-fold wasm component
// (W354). The component wraps the hikari_components Rust mirror's JSON
// tree: render one instance's HTML and flip a node in the controlled fold
// state — the zero-runtime docs fold bridge (W283 audit, P2 slice 1).
//
// Loading mirrors the qr lane's wrapper: one cached import attempt, a
// typed not-ready error, and retry on transient failure.
//
// W299 seam-review boundary (S1): the WIT list<u64> arrives as
// BigUint64Array, so the wrapper's public surface stays JS-friendly
// (bigint[]) and the conversion happens HERE — no double cast, the glue
// module keeps its real types and vue-tsc actually checks it.

import type {
  FoldState,
  JsonTreeProps,
} from "../wasm/mirror-fold/hikari_wasm_mirror_fold.js";

type Glue = typeof import("../wasm/mirror-fold/hikari_wasm_mirror_fold.js");

export interface MirrorJsonTreeProps {
  /** The raw JSON payload (containers only, mirror-parsed). */
  text: string;
  /** Build-depth limit (mirror default 8). */
  maxDepth: number;
  /** Expanded node ids (post-order); EMPTY seeds the Vue initial set. */
  expanded: bigint[];
}

export interface MirrorFoldState {
  expanded: bigint[];
}

export class MirrorFoldNotReadyError extends Error {
  constructor(cause: unknown) {
    super(
      "the mirror-fold component is not loaded; await mirrorFoldReady (or call again once it resolves)",
      { cause },
    );
    this.name = "MirrorFoldNotReadyError";
  }
}

let surface: Glue | undefined;
let loadFailure: MirrorFoldNotReadyError | undefined;
let loadPromise: Promise<void> | undefined;

function ensureLoadedOnce(): Promise<void> {
  if (!loadPromise) {
    loadPromise = import("../wasm/mirror-fold/hikari_wasm_mirror_fold.js")
      .then((glue) => {
        surface = glue;
      })
      .catch((error: unknown) => {
        loadFailure = new MirrorFoldNotReadyError(error);
        loadPromise = undefined;
        throw loadFailure;
      });
  }
  return loadPromise;
}

export function mirrorFoldReady(): Promise<void> {
  if (surface) return Promise.resolve();
  return ensureLoadedOnce();
}

export function renderJsonTree(props: MirrorJsonTreeProps): string {
  if (!surface) throw new MirrorFoldNotReadyError(undefined);
  return surface.renderJsonTree({
    text: props.text,
    maxDepth: props.maxDepth,
    // bigint[] -> WIT list<u64> (BigUint64Array) at the boundary.
    expanded: new BigUint64Array(props.expanded),
  } satisfies JsonTreeProps);
}

export function toggleJsonTree(
  props: MirrorJsonTreeProps,
  state: MirrorFoldState,
  nodeId: bigint,
): MirrorFoldState {
  if (!surface) throw new MirrorFoldNotReadyError(undefined);
  const next = surface.toggleJsonTree(
    {
      text: props.text,
      maxDepth: props.maxDepth,
      expanded: new BigUint64Array(props.expanded),
    } satisfies JsonTreeProps,
    { expanded: new BigUint64Array(state.expanded) } satisfies FoldState,
    nodeId,
  );
  // WIT list<u64> -> bigint[] for the JS-friendly public state.
  return { expanded: Array.from(next.expanded) };
}
