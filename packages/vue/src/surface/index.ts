/**
 * The deterministic-surface host — the rendering half of the
 * `hikari-surface` wire contract.
 *
 * `HkSurfaceHost` renders a `SurfaceMessage` tree through the library's own
 * components; `dataRef` is the RFC 6901 pointer layer both hosts share.
 */
export { default as HkSurfaceHost, applyComponentPatch, surfacePatchApplier } from "./HkSurfaceHost";
export type { SurfaceActionContext } from "./HkSurfaceHost";
export {
  applyDataPatch,
  cloneValue,
  decodeSegment,
  pointerSegments,
  readPointer,
  removePointer,
  writePointer,
} from "./dataRef";
