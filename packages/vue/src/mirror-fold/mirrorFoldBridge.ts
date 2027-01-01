// mirrorFoldBridge.ts — slice-1 loader for the mirror-fold wasm component
// (W354). The component wraps the hikari_components Rust mirror's JSON
// tree: render one instance's HTML and flip a node in the controlled fold
// state — the zero-runtime docs fold bridge (W283 audit, P2 slice 1).
//
// Loading mirrors the qr lane's wrapper: one cached import attempt, a
// typed not-ready error, and retry on transient failure.

import type { FoldState, JsonTreeProps } from "../wasm/mirror-fold/hikari_wasm_mirror_fold.js";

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

type Glue = {
  renderJsonTree(props: JsonTreeProps): string;
  toggleJsonTree(props: JsonTreeProps, state: FoldState, nodeId: bigint): FoldState;
};

let surface: Glue | undefined;
let loadFailure: MirrorFoldNotReadyError | undefined;
let loadPromise: Promise<void> | undefined;

function ensureLoadedOnce(): Promise<void> {
  if (!loadPromise) {
    loadPromise = import("../wasm/mirror-fold/hikari_wasm_mirror_fold.js")
      .then((glue) => {
        surface = glue as unknown as Glue;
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
    expanded: props.expanded,
  });
}

export function toggleJsonTree(
  props: MirrorJsonTreeProps,
  state: MirrorFoldState,
  nodeId: bigint,
): MirrorFoldState {
  if (!surface) throw new MirrorFoldNotReadyError(undefined);
  const next = surface.toggleJsonTree(
    { text: props.text, maxDepth: props.maxDepth, expanded: props.expanded },
    { expanded: state.expanded },
    nodeId,
  );
  return { expanded: next.expanded };
}
