/**
 * The `./surface` entry point of the package.
 *
 * `package.json` exposes this directory twice: as `./surface` (this file) and as
 * `./surface/*` (per-module, the `./components/*` shape). A consumer therefore
 * imports either
 *
 *     import { HkSurfaceHost } from "@celestia-island/hikari/surface";
 *
 * or, reaching one module,
 *
 *     import HkSurfaceHost from "@celestia-island/hikari/surface/HkSurfaceHost";
 *
 * Both spellings have to work: the library's whole reason for carrying this
 * directory is that one renderer can serve every host, and `exports` is an
 * exclusive map — a directory that is not listed there is not importable at
 * all, however complete its source is.
 */
export { HkSurfaceHost, applyComponentPatch, default } from "./HkSurfaceHost";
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
