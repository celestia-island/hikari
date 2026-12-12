/**
 * extrudedCard — the shared geometry for a scene-3D NODE: a card-shaped
 * box with a little thickness, plus the wiring TERMINALS edges leave from.
 *
 * The rule this module encodes (user direction, 2026-12-13): a 3D node is
 * not a flat quad. It is a shallow cuboid — "slightly thick" — and an edge
 * that connects two nodes leaves the SIDE of that cuboid, at the middle of
 * its thickness, through a visible terminal (a short barrel plus a washer
 * ring) so the join reads as wiring rather than as a line stuck to a
 * picture.
 *
 * Two consequences the API makes explicit:
 *
 *  - `BoxGeometry` is built CENTRED on z = 0, i.e. the box spans
 *    `[-depth/2, +depth/2]`; "the thickness centre" is therefore the
 *    plane `z = 0`, and callers lay out their nodes in that plane;
 *  - a terminal is placed at EXACTLY the position the caller names. The
 *    builder never re-projects it onto the front face — for a card lying
 *    in the z = 0 plane an edge must leave from the MIDDLE of the slab,
 *    and silently moving it to `+depth/2` would put the wire in front of
 *    the node it belongs to.
 *
 * Ownership: every geometry and material created here belongs to the
 * CALLER and must be disposed. The module keeps no module-level registry
 * or cache (a cache would make disposal unsound — the "already freed"
 * bookkeeping lives on each resource's own `userData` instead, see
 * {@link disposeCardSubtree}); that helper is the matching teardown for
 * the common "throw the whole group away" case.
 */

import * as THREE from "three";

/** Thickness (world units) of a scene-3D card node. 18 keeps the slab
 *  clearly volumetric under the board's default framing while staying
 *  small enough that a front-facing card still reads as a card, not a
 *  box. */
export const CARD_NODE_DEFAULT_DEPTH = 18;

/** Default terminal barrel radius (world units). */
const TERMINAL_RADIUS = 2.2;
/** Default washer ring radius as a multiple of the barrel radius — the
 *  ring has to be OBVIOUSLY wider or it reads as a seam, not a terminal. */
const TERMINAL_WASHER_SCALE = 1.9;
/** Barrel length as a multiple of its radius (a short stud, not a pin). */
const TERMINAL_LENGTH_SCALE = 1.1;
/** Washer thickness as a multiple of the barrel radius. */
const TERMINAL_WASHER_THICKNESS_SCALE = 0.22;
/** Radii below this are sub-pixel at any sane framing — a caller bug. */
const MIN_TERMINAL_RADIUS = 1e-3;

function assertPositiveFinite(name: string, value: number): void {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new RangeError(
      `extrudedCard: ${name} must be a finite positive number (got ${String(value)})`,
    );
  }
}

function assertVec3(name: string, value: readonly number[] | undefined): asserts value is [number, number, number] {
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    value.some((n) => typeof n !== "number" || !Number.isFinite(n))
  ) {
    throw new TypeError(
      `extrudedCard: ${name} must be [x, y, z] with finite components (got ${JSON.stringify(value)})`,
    );
  }
}

/**
 * The card's extruded body geometry: a box of `width × height × depth`
 * CENTRED on z = 0, so its thickness centre is the z = 0 plane and a
 * consumer laying nodes out in that plane gets the wires mid-slab for
 * free.
 *
 * All three dimensions must be finite positive numbers; a zero-depth card
 * would silently degrade to the flat quad this module exists to replace,
 * so it is rejected rather than coerced.
 */
export function createExtrudedCardGeometry(
  width: number,
  height: number,
  depth: number = CARD_NODE_DEFAULT_DEPTH,
): THREE.BoxGeometry {
  assertPositiveFinite("width", width);
  assertPositiveFinite("height", height);
  assertPositiveFinite("depth", depth);
  const geometry = new THREE.BoxGeometry(width, height, depth);
  // Name it so a heap/tooling dump of a big scene says what the slab is.
  geometry.name = "extruded-card";
  return geometry;
}

/** A wiring terminal: the caller's attachment point, its outward axis and
 *  how fat the stud is. */
export interface CardTerminalSpec {
  /** Attachment point in the parent's space — typically the point where
   *  the edge meets the card's THICKNESS CENTRE (z = 0 for a card built by
   *  {@link createExtrudedCardGeometry}). Used verbatim. */
  position: [number, number, number];
  /** Outward axis (the direction the wire leaves along). Normalised here;
   *  a zero / non-finite vector is rejected — a terminal with no axis is
   *  a sphere, and the edge would leave through the card. */
  direction: [number, number, number];
  /** Barrel radius in world units (default 2.2). */
  radius?: number;
  /** Any CSS colour or hex the THREE.Color constructor takes (default the
   *  theme-neutral terminal grey). */
  color?: string | number;
}

/** Scene-3D terminal tint: a neutral metal that reads on both a night and
 *  a day sky, deliberately NOT a palette token (a terminal is hardware,
 *  not data). */
const TERMINAL_COLOR_DEFAULT = 0xb9c2d0;

/**
 * Build a wiring terminal as a `THREE.Group` standing at
 * `spec.position`, oriented so its **local +Y** (the group's own barrel
 * axis, which is `CylinderGeometry`'s +Y turned onto the caller's vector)
 * points along `spec.direction`.
 *
 * The group contains:
 *
 *  - `"terminal-barrel"` — the short cylinder the wire plugs into;
 *  - `"terminal-washer"` — a wider, thin collar centred on the
 *    attachment point, so the join stays visible against the card's own
 *    face.
 *
 * The group's ORIGIN is the caller's `position` — the exact point a wire
 * attaches to. The collar is a thin disc centred on it (a fastener seated
 * in the slab, so half its thickness sits inside the card) and the barrel
 * grows strictly OUTWARD along `direction`. Nothing is re-projected onto a
 * face: the position is used verbatim, so a card laid out in the z = 0
 * plane keeps its wiring in the middle of the slab — which is what makes
 * the extruded look read (the line is not pasted onto the front).
 *
 * Geometry and materials belong to the caller — see
 * {@link disposeCardSubtree}.
 */
export function createCardTerminal(spec: CardTerminalSpec): THREE.Group {
  if (!spec || typeof spec !== "object") {
    throw new TypeError("extrudedCard: createCardTerminal needs a spec object");
  }
  assertVec3("position", spec.position);
  assertVec3("direction", spec.direction);
  const radius = spec.radius ?? TERMINAL_RADIUS;
  assertPositiveFinite("radius", radius);
  if (radius < MIN_TERMINAL_RADIUS) {
    throw new RangeError(
      `extrudedCard: radius must be ≥ ${MIN_TERMINAL_RADIUS} (got ${radius})`,
    );
  }

  const dir = new THREE.Vector3(spec.direction[0], spec.direction[1], spec.direction[2]);
  if (dir.lengthSq() === 0) {
    throw new RangeError("extrudedCard: direction must be a non-zero vector");
  }
  dir.normalize();

  const length = radius * TERMINAL_LENGTH_SCALE;
  const washerOuter = radius * TERMINAL_WASHER_SCALE;
  const washerDepth = radius * TERMINAL_WASHER_THICKNESS_SCALE;

  const material = new THREE.MeshStandardMaterial({
    color: spec.color ?? TERMINAL_COLOR_DEFAULT,
    metalness: 0.65,
    roughness: 0.35,
  });
  material.name = "terminal-material";

  const group = new THREE.Group();
  group.name = "card-terminal";
  group.position.set(spec.position[0], spec.position[1], spec.position[2]);
  // CylinderGeometry's own axis is +Y, so the GROUP's +Y becomes the
  // direction the wire leaves along: the barrel and the collar are both
  // authored in +Y local space and inherit the rotation for free.
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

  // The stud starts AT the attachment point and grows OUTWARD along the
  // caller's direction (local +Y is that direction once the group is
  // oriented): the wire leaves the thickness centre, the collar marks it,
  // and nothing is pushed back onto a face.
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 12, 1, false),
    material,
  );
  barrel.name = "terminal-barrel";
  barrel.position.set(0, length / 2, 0);
  group.add(barrel);

  // The washer is the collar AT the attachment point — wider than the
  // barrel so the join stays legible against the card's own face.
  const washer = new THREE.Mesh(
    new THREE.CylinderGeometry(washerOuter, washerOuter, washerDepth, 16, 1, false),
    material,
  );
  washer.name = "terminal-washer";
  washer.position.set(0, 0, 0);
  group.add(washer);

  group.userData.terminal = {
    position: [...spec.position] as [number, number, number],
    direction: [dir.x, dir.y, dir.z] as [number, number, number],
    radius,
    length,
    washerOuter,
  };
  return group;
}

/**
 * Dispose every geometry and material under `root` (the teardown for a
 * card body + its terminals).
 *
 * Each resource is disposed EXACTLY ONCE, for two independent reasons:
 *
 *  - WITHIN a call, two `Set`s collapse the sharing — a terminal's barrel
 *    and collar deliberately share one material, and three.js re-emits
 *    `dispose` per call, so a naive per-mesh loop would free the same
 *    resource twice per terminal;
 *  - ACROSS calls, a handled resource is flagged in its own `userData`, so
 *    a teardown that runs twice (an unmount racing an explicit dispose,
 *    the usual double-free) is a no-op the second time instead of a second
 *    `dispose` event on a dead resource. The flag lives on the resource,
 *    not in a module-level registry, so there is nothing to leak and two
 *    independently built cards never see each other.
 *
 * Textures hanging off a material's maps are NOT touched: they are shared
 * resources the caller may own — dispose those explicitly.
 */
export function disposeCardSubtree(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const material = mesh.material;
    if (Array.isArray(material)) {
      for (const m of material) if (m) materials.add(m);
    } else if (material) {
      materials.add(material);
    }
  });
  for (const geometry of geometries) {
    if (geometry.userData.__hkCardDisposed === true) continue;
    geometry.userData.__hkCardDisposed = true;
    geometry.dispose();
  }
  for (const material of materials) {
    if (material.userData.__hkCardDisposed === true) continue;
    material.userData.__hkCardDisposed = true;
    material.dispose();
  }
}
