import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import type { ActionTileGridColumns, ActionTileGridTone, HkActionTileItem } from "../index";
import { asIndexable } from "../utils/typing";

/**
 * The public barrel guard for the action tile grid (HkRemoteInputDock
 * barrel shape): the component's own tests reach it through
 * "./HkActionTileGrid" — only an external consumer would notice a dropped
 * export line.
 */
describe("the public barrel", () => {
  it("exports the action tile grid under both family names", () => {
    const grid = asIndexable(barrel.HkActionTileGrid);
    expect(grid, "HkActionTileGrid must be exported").toBeTruthy();
    expect(grid.name).toBe("HkActionTileGrid");
    expect(barrel.HActionTileGrid).toBe(barrel.HkActionTileGrid);
  });

  it("exports the item payload and column TYPEs from the barrel", () => {
    const item: HkActionTileItem = { key: "desktop", label: "Show desktop", tone: "danger" };
    const columns: ActionTileGridColumns = 2;
    const tone: ActionTileGridTone = "danger";
    expect(item.key).toBe("desktop");
    expect(columns).toBe(2);
    expect(tone).toBe("danger");
  });
});
