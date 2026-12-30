import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import type { HkShortcutBarItem } from "../index";
import { asIndexable } from "../utils/typing";

/**
 * The public barrel guard for the shortcut chip bar (HkRemoteInputDock
 * barrel shape): the component's own tests reach it through
 * "./HkShortcutBar" — only an external consumer would notice a dropped
 * export line.
 */
describe("the public barrel", () => {
  it("exports the shortcut bar under both family names", () => {
    const bar = asIndexable(barrel.HkShortcutBar);
    expect(bar, "HkShortcutBar must be re-exported").toBeTruthy();
    expect(bar.name).toBe("HkShortcutBar");
    expect(barrel.HShortcutBar).toBe(barrel.HkShortcutBar);
  });

  it("exports the item payload TYPE from the barrel", () => {
    const item: HkShortcutBarItem = { key: "copy", label: "Copy", chord: "Ctrl+C" };
    expect(item.key).toBe("copy");
  });
});
