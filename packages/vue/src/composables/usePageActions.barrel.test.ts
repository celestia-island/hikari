// AI-generated: developed with the DeepSeek Harness agent (model GLM-5.4); human-directed.
import { describe, expect, it } from "vitest";
import * as barrel from "../index";
import type {
  HkActionClusterItem,
  UsePageCreateActionOptions,
  UsePagePrimaryActionOptions,
  UsePageRefreshOptions,
  UsePageSearchOptions,
  UsePageSearchReturn,
  UseActionClusterOptions,
  UseActionClusterReturn,
} from "../index";
import { actionClusterItemFromVNode, useActionCluster } from "./useActionCluster";
import { useAutoRefresh, PAGE_POLL_INTERVAL_MS } from "./useAutoRefresh";
import { useDataFreshness } from "./useDataFreshness";
import { usePageCreateAction } from "./usePageCreateAction";
import { usePagePrimaryAction } from "./usePagePrimaryAction";
import { usePageRefresh } from "./usePageRefresh";
import { usePageSearch } from "./usePageSearch";

/**
 * The public barrel guard (HkFaceShell.barrel.test.ts shape): the three
 * composables' own tests reach them through "./usePage…" — only an external
 * consumer would notice a dropped export line in index.ts. The types ride
 * the same file: each option/return type is imported from the BARREL and
 * consumed below, so a dropped `export type` turns vue-tsc red here.
 */

const createOptions: UsePageCreateActionOptions = { label: "Add", onCreate: () => {} };
const primaryOptions: UsePagePrimaryActionOptions = { label: "Connect", icon: "Plug", onRun: () => {} };
const refreshOptions: UsePageRefreshOptions = {};
function searchReturn(options: UsePageSearchOptions): UsePageSearchReturn {
  return usePageSearch(options);
}
function clusterReturn(options: UseActionClusterOptions): UseActionClusterReturn {
  return useActionCluster(options);
}
function clusterItem(
  vnode: Parameters<typeof actionClusterItemFromVNode>[0],
  key: string,
): HkActionClusterItem {
  return actionClusterItemFromVNode(vnode, key);
}
void createOptions;
void primaryOptions;
void refreshOptions;
void searchReturn;
void clusterReturn;
void clusterItem;

describe("the public barrel", () => {
  it("exports the four page-action composables from the package root", () => {
    // MUT:barrel-export-dropped
    expect(barrel.usePageCreateAction).toBe(usePageCreateAction);
    // MUT:barrel-primary-export-dropped
    expect(barrel.usePagePrimaryAction).toBe(usePagePrimaryAction);
    expect(barrel.usePageRefresh).toBe(usePageRefresh);
    expect(barrel.usePageSearch).toBe(usePageSearch);
  });

  it("exports the refresh's replacement and the freshness store it feeds", () => {
    // A host migrating off the retired refresh button reaches these two
    // through the package root, never a deep import.
    // MUT:barrel-autorefresh-dropped MUT:barrel-freshness-dropped
    expect(barrel.useAutoRefresh).toBe(useAutoRefresh);
    expect(barrel.PAGE_POLL_INTERVAL_MS).toBe(PAGE_POLL_INTERVAL_MS);
    expect(barrel.useDataFreshness).toBe(useDataFreshness);
  });

  it("exports the action-cluster overflow composable and item builder", () => {
    // The chat-face host consumes these through the package root, never a
    // deep import; the type imports above turn a dropped `export type` into
    // a vue-tsc error in this same suite.
    // MUT:barrel-action-cluster-dropped
    expect(barrel.useActionCluster).toBe(useActionCluster);
    expect(barrel.actionClusterItemFromVNode).toBe(actionClusterItemFromVNode);
  });
});
