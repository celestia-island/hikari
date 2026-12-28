import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * The page-header leading icon is RETIRED (user ruling 2026-12-28).
 *
 * A page opening is the standard HkPageHeader = title + an optional subtitle
 * only; the icon belongs to HkSectionCard / section headers, never the page
 * header. This is a SOURCE contract on purpose: a mounted test only sees the
 * DOM that survives, while the capability could come back as a prop that no
 * test passes (Vue turns an undeclared prop into a fallthrough attribute, so
 * `icon` would silently land on the root div again). Both halves are pinned —
 * the Vue component sources and sheet, the vendored Rust mirror of the sheet,
 * and the two Rust mirror sources.
 *
 * MUT:page-header-icon-retired — restoring the `icon` prop / slot / render
 * branch in either component, or a `.hk-page-header-icon` rule in the sheet,
 * reddens these assertions.
 */

const here = dirname(fileURLToPath(import.meta.url));
const read = (relative: string) => readFileSync(resolve(here, relative), "utf8");

const pageHeaderTsx = read("HkPageHeader.tsx");
const pageHeaderScss = read("HkPageHeader.scss");
const adminTablePageTsx = read("HkAdminTablePage.tsx");
const mirrorScss = read("../../../components/src/styles/vue-mirror/components/HkPageHeader.scss");
const rustPageHeader = read("../../../components/src/layout/page_header.rs");
const rustAdminTablePage = read("../../../components/src/layout/admin_table_page.rs");

describe("page-header icon is retired (MUT:page-header-icon-retired)", () => {
  it("HkPageHeader declares no icon prop and renders no icon slot", () => {
    expect(pageHeaderTsx, "no `icon:` prop line").not.toMatch(/^\s*icon\s*:/m);
    expect(pageHeaderTsx, "no slots.icon render branch").not.toContain("slots.icon");
    expect(pageHeaderTsx, "no props.icon render branch").not.toContain("props.icon");
    expect(pageHeaderTsx, "no hk-page-header-icon class").not.toContain("hk-page-header-icon");
  });

  it("HkAdminTablePage declares no icon prop and forwards none", () => {
    expect(adminTablePageTsx, "no `icon:` prop line").not.toMatch(/^\s*icon\s*:/m);
    expect(adminTablePageTsx, "no props.icon forwarding").not.toContain("props.icon");
    expect(adminTablePageTsx, "no icon={...} forwarding").not.toMatch(/\bicon\s*=\s*\{/);
    expect(adminTablePageTsx, "no hk-page-header-icon class").not.toContain("hk-page-header-icon");
  });

  it("the Vue sheet and its vendored mirror style no icon box", () => {
    expect(pageHeaderScss, "Vue sheet").not.toContain("hk-page-header-icon");
    expect(mirrorScss, "vendored mirror").not.toContain("hk-page-header-icon");
  });

  it("the Rust mirrors carry no icon field and emit no icon box", () => {
    expect(rustPageHeader, "PageHeaderProps has no icon field").not.toMatch(/pub\s+icon\s*:/);
    expect(rustPageHeader, "PageHeader renders no icon span").not.toMatch(
      /span\s*\{[^}]*class:\s*"hk-page-header-icon"/,
    );
    expect(rustPageHeader, "PageHeader reads no props.icon").not.toContain("props.icon");
    expect(rustAdminTablePage, "AdminTablePageProps has no icon field").not.toMatch(/pub\s+icon\s*:/);
    expect(rustAdminTablePage, "AdminTablePage forwards no icon").not.toContain("props.icon");
  });
});
