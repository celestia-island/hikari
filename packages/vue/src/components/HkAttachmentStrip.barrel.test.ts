import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import { asIndexable } from "../utils/typing";

/**
 * The public barrel guard for the attachment strip. A component can be
 * reachable through its own module while the package entry forgets to
 * export it; only an external consumer would ever notice. The H-prefix
 * alias rides the family convention (Hk* + H* name one component).
 */
describe("the public barrel", () => {
  it("exports the attachment strip under both family names", () => {
    const hk = asIndexable(barrel.HkAttachmentStrip);
    expect(hk, "HkAttachmentStrip must be re-exported").toBeTruthy();
    expect(hk.name).toBe("HkAttachmentStrip");
    expect(barrel.HAttachmentStrip).toBe(barrel.HkAttachmentStrip);
  });
});
