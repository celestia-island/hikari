import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import { asIndexable } from "../utils/typing";
import { useActionBar, useActionBarHud } from "../composables/useActionBar";

/**
 * The public barrel guard for HkFaceShell (R3 M6 on PR #900): deleting
 * the export line from index.ts kept the ENTIRE suite green before this
 * pin — every other test reaches the component through the direct
 * "./HkFaceShell" path, so only an external consumer would have noticed.
 * Same shape as theme/themeDecorSurface.test.ts.
 *
 * This file deliberately does NOT mock "@celestia-island/hikari": the
 * package's self-reference resolves to the very same src/index.ts module
 * as "../index", so a vi.mock here would replace the barrel under test
 * with the mock's own namespace (measured: HkFaceShell read as undefined
 * through `...actual` under the re-entrant factory).
 */
describe("the public barrel", () => {
  it("exports HkFaceShell (deleting the line kept the suite green before this pin)", () => {
    // defineComponent's object syntax yields a plain object, so the
    // identity check is the component's own `name`, not typeof.
    const face = asIndexable(barrel.HkFaceShell);
    expect(face, "HkFaceShell must be re-exported").toBeTruthy();
    expect(face.name).toBe("HkFaceShell");
    // The admin wrapper stays reachable too — the extraction must not
    // move the public surface.
    const admin = asIndexable(barrel.HkAdminShell);
    expect(admin, "HkAdminShell must stay exported").toBeTruthy();
    expect(admin.name).toBe("HkAdminShell");
  });

  it("exports the hud channel and the register side it is read against", () => {
    // A face that renders a left-wing readout band reaches the channel
    // through the package root, never a deep import. The pin lives HERE
    // (in the suite that imports the barrel anyway) so the composable's own
    // suite stays free of the barrel's mermaid-wasm graph — a clean
    // checkout without the built bindings must still be able to run it.
    // MUT:hud-barrel-dropped
    expect(barrel.useActionBarHud).toBe(useActionBarHud);
    expect(barrel.useActionBar).toBe(useActionBar);
  });
});
