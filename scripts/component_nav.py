#!/usr/bin/env python3
"""The component section of every language's `SUMMARY.md`: generated, and checked.

    python3 scripts/component_nav.py generate
    python3 scripts/component_nav.py check [--strict-languages] [--no-icon-check]

What is whose (SPEC §4):

* a page's own frontmatter is the single source of truth for WHICH layer and
  group a component belongs to, its order, its icon and its two
  implementations (`docs/<locale>/components/<slug>.md`);
* `docs/components.toml` only defines the layers and the functional groups of
  every layer (id, icon, nine-language titles);
* the component section of each `SUMMARY.md` is DERIVED from both and rewritten
  between `<!-- component-nav:start -->` and `<!-- component-nav:end -->`.
  Everything outside those markers is hand-maintained and is never touched.

Sidebar shape (SPEC §2.4 / §4.1): `# <layer> {icon}` → `## <group> {icon}` →
pages, on every layer. The business layer's composites (`component.parent`)
stay their own `## <main page title> {icon}` groups: the engine's SUMMARY
parser files every list item under the LAST `##` of a `#` and cannot nest
below a `##`, so a composite block is a sibling of the group headings and
follows the functional group its main page declares. Flat items (a layer with
no groups yet, or a single page with no group) must precede the first `##`.

`generate` also copies the default language's `icon` into every translation
of a page (the icon is language-invariant; the engine falls back to the
default language's icon when a translation declares none).

`check` fails on: a stale SUMMARY (byte for byte against what `generate`
would write), a hand-written link inside the component section, a translation
with no default-language page, a `component.*` that differs from the default
language's, a `vue` name the barrel does not export, a `rust` name that is not
a `pub fn` component, a malformed taxonomy reference, or an icon lucide does
not ship. Pages the other languages have not translated yet are only COUNTED
(`--strict-languages` turns the count into a failure); they are listed in
those languages' SUMMARY under the default language's title, where the
engine's navigation fallback links them to the default-language page.

Exit codes: 0 clean, 1 defects, 2 the tree cannot be read at all.
"""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

import tomllib

sys.path.insert(0, str(Path(__file__).resolve().parent))

import docs_common as dc
from docs_common import (
    COMPONENTS_DIRNAME,
    DOCS_DIRNAME,
    component_slug,
    NAV_END,
    NAV_START,
    SUMMARY_NAME,
    TAXONOMY_CONFIG,
    DocError,
    Page,
    Site,
    barrel_exports,
    load_pages,
    load_site,
    rel,
)

# The layer whose composites (`component.parent`) live here — the only layer
# where a `##` group is derived from a page (SPEC §4.1). Its functional groups
# render like every other layer's; a composite block follows the group its
# main page declares, and a page with no group sits flat under the layer
# heading (which is why flat items must precede the first `##`).
BUSINESS_LAYER = "layer3"

_COMPONENT_LINK = re.compile(r"^\./" + re.escape(COMPONENTS_DIRNAME) + r"/(?P<slug>[a-z0-9]+(?:-[a-z0-9]+)*)\.md$")


# ── the taxonomy (docs/components.toml) ─────────────────────────────────────


@dataclass(frozen=True)
class Layer:
    id: str
    order: int
    icon: str
    titles: dict[str, str]


@dataclass(frozen=True)
class Group:
    id: str
    layer: str
    order: int
    icon: str
    titles: dict[str, str]


def _titles(table: dict, what: str, path: Path, site: Site) -> dict[str, str]:
    raw = table.get("titles")
    if not isinstance(raw, dict):
        raise DocError(f"{what} has no `[…titles]` table", path)
    titles = {}
    for lang in site.languages:
        value = raw.get(lang)
        if not isinstance(value, str) or not value.strip():
            raise DocError(f"{what} has no `{lang}` title", path)
        if any(ch in value for ch in "[]{}"):
            raise DocError(f"{what}: the `{lang}` title `{value}` contains `[ ] {{ }}`, which the engine's SUMMARY parser cannot read", path)
        titles[lang] = value.strip()
    extra = sorted(set(raw) - set(site.languages))
    if extra:
        raise DocError(f"{what} declares titles no language uses: {', '.join(extra)}", path)
    return titles


def load_taxonomy(root: Path, site: Site) -> tuple[list[Layer], list[Group]]:
    """The layers and the functional groups of `docs/components.toml`, each
    sorted by `order` (ties by id)."""
    path = root / TAXONOMY_CONFIG
    try:
        data = tomllib.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, tomllib.TOMLDecodeError) as exc:
        raise DocError(f"cannot read a valid {TAXONOMY_CONFIG}: {exc}", path) from exc

    def keyed(items, what: str) -> dict[str, dict]:
        if not isinstance(items, list):
            raise DocError(f"no `[[{what}]]` tables", path)
        out: dict[str, dict] = {}
        for item in items:
            ident = item.get("id") if isinstance(item, dict) else None
            if not isinstance(ident, str) or not dc.slug_pattern(ident):
                raise DocError(f"a `[[{what}]]` has a missing or non kebab-case `id`", path)
            if ident in out:
                raise DocError(f"`[[{what}]]` id `{ident}` is declared twice", path)
            out[ident] = item
        return out

    def order_of(item: dict, what: str) -> int:
        value = item.get("order")
        if isinstance(value, bool) or not isinstance(value, int):
            raise DocError(f"{what} `{item['id']}` has no integer `order`", path)
        return value

    def icon_of(item: dict, what: str) -> str:
        value = item.get("icon")
        if not isinstance(value, str) or not value.strip():
            raise DocError(f"{what} `{item['id']}` has no `icon`", path)
        return value.strip()

    layers = sorted(
        (
            Layer(ident, order_of(item, "[[layer]]"), icon_of(item, "[[layer]]"), _titles(item, f"layer `{ident}`", path, site))
            for ident, item in keyed(data.get("layer"), "layer").items()
        ),
        key=lambda layer: (layer.order, layer.id),
    )
    layer_ids = {layer.id for layer in layers}

    groups = []
    for ident, item in keyed(data.get("group"), "group").items():
        owner = item.get("layer")
        if owner not in layer_ids:
            raise DocError(f"group `{ident}` names layer `{owner}`, which is not declared", path)
        groups.append(Group(ident, owner, order_of(item, "[[group]]"), icon_of(item, "[[group]]"), _titles(item, f"group `{ident}`", path, site)))
    groups.sort(key=lambda group: (group.order, group.id))
    return layers, groups


# ── the registry: every page of every language, validated ───────────────────


@dataclass
class Registry:
    root: Path
    site: Site
    layers: list[Layer]
    groups: list[Group]
    pages: dict[str, dict[str, Page]]  # locale → slug → page
    errors: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)
    # Translations whose `icon` is not (yet) the default page's: `generate`
    # rewrites them, `check` reports them.
    stale_icons: list[tuple[Page, str]] = field(default_factory=list)

    def error(self, message: str, path: Path | None = None, line: int | None = None) -> None:
        where = rel(path, self.root) if path else ""
        if line is not None:
            where = f"{where}:{line}"
        self.errors.append(f"{where}: {message}" if where else message)

    def note(self, message: str) -> None:
        self.notes.append(message)

    @property
    def default_pages(self) -> dict[str, Page]:
        return self.pages[self.site.default]

    def missing(self, locale: str) -> list[str]:
        """Default-language slugs `locale` has not translated, in file order."""
        return [slug for slug in self.default_pages if slug not in self.pages[locale]]

    def title_of(self, locale: str, slug: str) -> str:
        page = self.pages[locale].get(slug) or self.default_pages[slug]
        return page.fm.title or ""


def _integer(value) -> int | None:
    """`component.order` as an int; None when it is absent or not an integer
    (the registry reports which)."""
    if isinstance(value, list) or not re.fullmatch(r"-?\d+", str(value)):
        return None
    return int(value)


def _check_rust_name(reg: Registry, components: dict, name: object, key: str, path: Path) -> None:
    found = components.get(name)  # type: ignore[arg-type]
    if not found:
        reg.error(f"`component.{key}` is `{name}`: no `pub fn {name}(` under {dc.RUST_COMPONENTS_SRC}", path)
    elif not any(item.component_attr for item in found):
        where = ", ".join(f"{rel(item.path, reg.root)}:{item.line}" for item in found)
        reg.error(f"`component.{key}` is `{name}`: `pub fn {name}(` exists ({where}) but carries no `#[component]`", path)


def _check_title(reg: Registry, page: Page) -> None:
    if not page.fm.title:
        reg.error("`title` is missing", page.path)
    elif any(ch in page.fm.title for ch in "[]{}"):
        reg.error(f"title `{page.fm.title}` contains `[ ] {{ }}`, which the engine's SUMMARY parser cannot read", page.path)
    elif page.locale != "en" and "(legacy)" in page.fm.title:
        # MUT:title-legacy-marker — a non-English title carrying the literal
        # English `(legacy)` marker means the prefix strip consumed the
        # locale's own translated marker (fr logo-legacy/menu-legacy went
        # out as `title: (ancien)` and markdown-editor-legacy shipped a
        # half-English title before this check existed). The translated
        # marker (`(ancien)` / `（旧）` / `(قديم)` / …) is the correct form.
        reg.error(f"title `{page.fm.title}` keeps the literal `(legacy)` marker — use this locale's translated marker instead", page.path)


def build_registry(root: Path, site: Site | None = None, *, check_icons: bool = True, names: bool = True) -> Registry:
    """Read the taxonomy and every component page and validate them against
    each other. Defects accumulate in `registry.errors` (one line each) rather
    than stopping at the first, so a content wave fixes them in one pass."""
    site = site or load_site(root)
    layers, groups = load_taxonomy(root, site)
    errors: list[str] = []
    legacy: list[str] = []
    pages = load_pages(root, site, errors=errors, legacy=legacy)
    reg = Registry(root, site, layers, groups, pages, errors=errors)
    reg.notes.extend(f"note: {line}" for line in legacy)
    layer_ids = {layer.id for layer in reg.layers}
    group_layers = {group.id: group.layer for group in reg.groups}
    if BUSINESS_LAYER not in layer_ids:
        reg.error(f"{TAXONOMY_CONFIG} declares no `{BUSINESS_LAYER}` layer: the business layer is where composites live")
    barrel = barrel_exports(root) if names else {}
    components = dc.rust_components(root) if names else {}
    icons = dc.lucide_icons(root) if check_icons else None
    if check_icons and icons is None:
        reg.note(f"note: {dc.LUCIDE_ICONS_DIR} not found — icon names are not checked (install the web package to check them)")

    def check_icon(value: str, path: Path) -> None:
        if icons is not None and value not in icons:
            reg.error(f"icon `{value}` is not a lucide icon hikari ships", path)

    for layer in reg.layers:
        check_icon(layer.icon, root / TAXONOMY_CONFIG)
    for group in reg.groups:
        check_icon(group.icon, root / TAXONOMY_CONFIG)

    # ── the default language: every page on its own merits ──
    for slug, page in sorted(reg.default_pages.items()):
        fm, path = page.fm, page.path
        layer = fm.get("layer")
        group = fm.get("group")
        parent = fm.get("parent")
        if layer is None:
            reg.error("`component.layer` is missing", path)
        elif layer not in layer_ids:
            reg.error(f"`component.layer` is `{layer}`; declared layers: {', '.join(sorted(layer_ids))}", path)
        else:
            grouped = any(g.layer == layer for g in reg.groups)
            if grouped:
                if group is None:
                    reg.error(f"layer `{layer}` is grouped: `component.group` is required", path)
                elif group not in group_layers:
                    reg.error(f"`component.group` is `{group}`; declared groups: {', '.join(sorted(group_layers))}", path)
                elif group_layers[group] != layer:
                    reg.error(f"group `{group}` belongs to layer `{group_layers[group]}`, not `{layer}`", path)
            elif group is not None:
                reg.error(f"layer `{layer}` is flat: `component.group` must be omitted", path)
            if parent is not None and layer != BUSINESS_LAYER:
                reg.error(f"`component.parent` is only defined on the `{BUSINESS_LAYER}` layer (composites)", path)
        for key in ("vue", "rust", "parent"):
            if fm.get(key) is not None and not isinstance(fm.get(key), str):
                reg.error(f"`component.{key}` must be a single name", path)
        if fm.get("vue") is None and fm.get("rust") is None:
            reg.error("the page documents no implementation: give `component.vue` and/or `component.rust`", path)
        if fm.get("order") is None:
            reg.error("`component.order` is missing", path)
        elif _integer(fm.get("order")) is None:
            reg.error(f"`component.order` must be an integer, got `{fm.get('order')}`", path)
        _check_title(reg, page)
        if not fm.icon:
            reg.error("`icon` is missing (the default-language page is where the icon is declared)", path)
        else:
            check_icon(fm.icon, path)
        if names:
            vue = fm.get("vue")
            if vue is not None and vue not in barrel:
                reg.error(f"`component.vue` is `{vue}`: `{dc.VUE_BARREL}` exports no such name", path)
            rust = fm.get("rust")
            if rust is not None:
                _check_rust_name(reg, components, rust, "rust", path)
            for part in fm.get("rust_parts") or []:
                _check_rust_name(reg, components, part, "rust_parts", path)

    # ── composites point at a real main page, one level deep ──
    for slug, page in sorted(reg.default_pages.items()):
        parent = page.fm.get("parent")
        if parent is None:
            continue
        main = reg.default_pages.get(parent) if isinstance(parent, str) else None
        if main is None:
            reg.error(f"`component.parent` is `{parent}`: no {BUSINESS_LAYER} page has that slug", page.path)
        elif parent == slug:
            reg.error("`component.parent` names the page itself", page.path)
        elif main.fm.get("layer") != BUSINESS_LAYER:
            reg.error(f"`component.parent` is `{parent}`, which is not a {BUSINESS_LAYER} page", page.path)
        elif main.fm.get("parent") is not None:
            reg.error(f"`component.parent` is `{parent}`, itself a sub-page; composites nest one level only", page.path)

    # ── every other language against the default ──
    for locale in site.others:
        for slug, page in sorted(reg.pages[locale].items()):
            path = page.path
            origin = reg.default_pages.get(slug)
            if origin is None:
                reg.error(f"no `{site.default}` page `{slug}` to translate (every page starts in the default language)", path)
                continue
            _check_title(reg, page)
            for key in sorted(set(page.fm.component) ^ set(origin.fm.component)):
                if key in origin.fm.component:
                    reg.error(f"`component.{key}` is missing; the {site.default} page declares `{origin.fm.component[key]}`", path)
                else:
                    reg.error(f"`component.{key}` is declared here but not on the {site.default} page", path)
            for key in sorted(set(page.fm.component) & set(origin.fm.component)):
                if page.fm.component[key] != origin.fm.component[key]:
                    reg.error(
                        f"`component.{key}` is `{page.fm.component[key]}`; the {site.default} page says `{origin.fm.component[key]}`",
                        path,
                        page.fm.lines.get(f"component.{key}"),
                    )
            if origin.fm.icon and page.fm.icon != origin.fm.icon:
                reg.stale_icons.append((page, origin.fm.icon))
        untranslated = reg.missing(locale)
        if untranslated:
            reg.note(f"note: {locale} has {len(untranslated)} page(s) not translated yet, listed under the {site.default} title: {', '.join(untranslated)}")
    return reg


# ── the component section ───────────────────────────────────────────────────


@dataclass(frozen=True)
class Entry:
    slug: str
    order: int
    icon: str


def _entries(reg: Registry, pick) -> list[Entry]:
    out = [
        Entry(slug, _integer(page.fm.get("order")) or 0, page.fm.icon or "")
        for slug, page in reg.default_pages.items()
        if pick(page.fm)
    ]
    out.sort(key=lambda entry: (entry.order, entry.slug))
    return out


def _item(reg: Registry, locale: str, entry: Entry) -> str:
    return f"- [{reg.title_of(locale, entry.slug)}](./{COMPONENTS_DIRNAME}/{entry.slug}.md)"


def _legacy_entries(reg: Registry, locale: str) -> list[tuple[str, str]]:
    """The locale's UNMANAGED component pages — the pre-rewrite aggregated
    tree (`components/layer*/…`) plus flat files under another spelling —
    as `(title, path-relative-to-components/)`. The rewrite lands group by
    group, and a wave that dropped the old pages from the navigation would
    strand every component it has not rewritten yet (batch delivery keeps
    them reachable): each unmanaged page is listed under a trailing Legacy
    section with its own localized heading, and disappears from the section
    when its page is rewritten.

    A legacy page whose stem, normalized to kebab-case, is already a managed
    slug is superseded — the new page lists the component, the old file stays
    on disk only for the redirect wave. Titles come from the page's own first
    heading; a heading the SUMMARY grammar cannot carry falls back to the
    stem. Only pages that exist in THIS locale are listed (a missing
    translation would be a dead link, and the engine's default-language
    fallback does not reach entries a locale omits)."""
    comps = reg.root / DOCS_DIRNAME / locale / COMPONENTS_DIRNAME
    if not comps.is_dir():
        return []
    managed = set(reg.pages.get(locale, {}))
    sources = sorted(comps.glob("layer*/*.md")) + [
        path for path in sorted(comps.glob("*.md")) if component_slug(path, reg.root) is None
    ]
    out: list[tuple[str, str]] = []
    for path in sources:
        stem = path.stem.replace("_", "-")
        if stem in managed:
            continue
        heading = ""
        for line in path.read_text(encoding="utf-8").split("\n"):
            if line.startswith("# "):
                heading = line[2:].strip()
                break
        if not heading or any(ch in heading for ch in "[]{}"):
            heading = stem.replace("-", " ")
        out.append((heading, str(path.relative_to(comps))))
    return out


def render_nav(reg: Registry, locale: str) -> str:
    """The whole component section, markers included, as it must sit in
    `docs/<locale>/SUMMARY.md`. The structure is identical in every language
    (it derives from the default language's pages); only the titles differ —
    except for the trailing Legacy section, whose entries are whatever old
    pages THIS locale still carries (see `_legacy_entries`)."""
    children_of: dict[str, list[str]] = {}
    for slug, page in reg.default_pages.items():
        parent = page.fm.get("parent")
        if page.fm.get("layer") == BUSINESS_LAYER and isinstance(parent, str):
            children_of.setdefault(parent, []).append(slug)

    body = ""
    for layer in reg.layers:
        blocks: list[str] = []

        def composite_block(main: Entry) -> str:
            """One `## <main page title>` group: the main page, then its
            children by order — unchanged from when the layer was flat."""
            kids = sorted(
                (
                    Entry(slug, _integer(reg.default_pages[slug].fm.get("order")) or 0, "")
                    for slug in children_of[main.slug]
                ),
                key=lambda e: (e.order, e.slug),
            )
            lines = [f"## {reg.title_of(locale, main.slug)} {{icon={main.icon}}}"]
            lines.append(_item(reg, locale, main))
            lines.extend(_item(reg, locale, kid) for kid in kids)
            return "\n".join(lines)

        if layer.id == BUSINESS_LAYER:
            singles = _entries(reg, lambda fm: fm.get("layer") == BUSINESS_LAYER and fm.get("parent") is None)
            pure = [e for e in singles if e.slug not in children_of]
            composites = [e for e in singles if e.slug in children_of]
            flat_groups = [g for g in reg.groups if g.layer == BUSINESS_LAYER]

            def group_of(slug: str):
                return reg.default_pages[slug].fm.get("group")

            # Singles that declare no group of this layer stay directly under
            # the layer heading: the engine files every list item under the
            # LAST `##` of a `#`, so flat items must precede the first `##`.
            loose = [e for e in pure if group_of(e.slug) not in {g.id for g in flat_groups}]
            if loose:
                blocks.append("\n".join(_item(reg, locale, e) for e in loose))
            # The functional groups, then each composite right after the group
            # its main page declares (the composite stays its own `##` group —
            # the parser cannot nest a page group below a functional group).
            claimed: set[str] = set()
            for group in flat_groups:
                group_singles = [e for e in pure if group_of(e.slug) == group.id]
                owned = [c for c in composites if group_of(c.slug) == group.id]
                if not group_singles and not owned:
                    continue  # a group no page uses yet emits no empty heading
                if group_singles:
                    lines = [f"## {group.titles[locale]} {{icon={group.icon}}}"]
                    lines.extend(_item(reg, locale, e) for e in group_singles)
                    blocks.append("\n".join(lines))
                for main in owned:
                    blocks.append(composite_block(main))
                    claimed.add(main.slug)
            for main in composites:  # composites of no declared group trail, by the main page's order
                if main.slug not in claimed:
                    blocks.append(composite_block(main))
        else:
            for group in (g for g in reg.groups if g.layer == layer.id):
                entries = _entries(reg, lambda fm, g=group: fm.get("layer") == g.layer and fm.get("group") == g.id)
                if not entries:
                    continue  # a group no page uses yet emits no empty heading
                lines = [f"## {group.titles[locale]} {{icon={group.icon}}}"]
                lines.extend(_item(reg, locale, e) for e in entries)
                blocks.append("\n".join(lines))
        if not blocks:
            continue  # nor an empty layer
        # A layer heading is followed directly by its first group or page; one
        # blank line closes every list.
        body += f"# {layer.titles[locale]} {{icon={layer.icon}}}\n" + "".join(block + "\n\n" for block in blocks)
    legacy = _legacy_entries(reg, locale)
    if legacy:
        body += (
            "# Legacy component pages {icon=history}\n"
            + "".join(f"- [{title}](./components/{href})\n" for title, href in legacy)
            + "\n"
        )
    return f"{NAV_START}\n{body}{NAV_END}"


def _markers(lines: list[str], path: Path) -> tuple[int, int]:
    start = [i for i, line in enumerate(lines) if line.strip() == NAV_START]
    end = [i for i, line in enumerate(lines) if line.strip() == NAV_END]
    if len(start) != 1 or len(end) != 1 or start[0] > end[0]:
        raise DocError(
            "needs exactly one `<!-- component-nav:start -->` line before one "
            "`<!-- component-nav:end -->` line (the component section lives between them)",
            path,
        )
    return start[0], end[0]


def splice(current: str, region: str, path: Path) -> str:
    """`current` with the component section (markers included) replaced by
    `region`. Everything before the start marker and after the end marker is
    returned byte for byte."""
    lines = current.split("\n")
    start, end = _markers(lines, path)
    # The section takes the file's own line ending (read off the start marker).
    eol = "\r" if lines[start].endswith("\r") else ""
    region_lines = [line + eol for line in region.split("\n")]
    return "\n".join(lines[:start] + region_lines + lines[end + 1 :])


def region_links(text: str, path: Path) -> list[tuple[int, str, str]]:
    """Every `- [title](href)` of the component section with its 1-based
    line — what the dead-link check walks."""
    lines = text.split("\n")
    start, end = _markers(lines, path)
    out = []
    for idx in range(start + 1, end):
        line = lines[idx].strip()
        if not line.startswith("- "):
            continue  # headings and blank lines are the generator's own
        if not line.startswith("- [") or "]" not in line or line.count("[") != 1:
            raise DocError("holds a list item this tool did not write — run generate", path, idx + 1)
        title, rest = line[3:].split("]", 1)
        if "(" not in rest or ")" not in rest:
            raise DocError("holds a list item this tool did not write — run generate", path, idx + 1)
        out.append((idx + 1, title, rest[rest.index("(") + 1 : rest.rindex(")")]))
    return out


def _summary_path(root: Path, locale: str) -> Path:
    return root / DOCS_DIRNAME / locale / SUMMARY_NAME


# ── commands ────────────────────────────────────────────────────────────────


def generate(root: Path) -> int:
    site = load_site(root)
    reg = build_registry(root, site)
    for line in reg.errors:
        print(f"error: {line}")
    if reg.errors:
        print(f"component_nav: generate refused — fix the {len(reg.errors)} defect(s) above first")
        return 1
    for locale in site.languages:
        path = _summary_path(root, locale)
        if not path.is_file():
            print(f"error: {rel(path, root)} is missing — every language needs a SUMMARY.md carrying the component-nav markers")
            return 2
        text = path.read_text(encoding="utf-8")
        try:
            new_text = splice(text, render_nav(reg, locale), path)
        except DocError as exc:
            print(f"error: {exc}")
            return 2
        if new_text != text:
            path.write_text(new_text, encoding="utf-8")
            print(f"  rewrote the component section of {rel(path, root)}")
    # The icon is language-invariant: copy the default page's into every translation.
    for page, icon in reg.stale_icons:
        text = page.path.read_text(encoding="utf-8")
        page.path.write_text(dc.set_frontmatter_icon(text, icon), encoding="utf-8")
        print(f"  set icon `{icon}` in {rel(page.path, root)}")
    print(
        f"component_nav: generate OK — {len(reg.default_pages)} page(s) in {site.default}, "
        f"{len(site.languages)} SUMMARY.md up to date, {len(reg.stale_icons)} icon(s) copied"
    )
    for line in reg.notes:
        print(line)
    return 0


def check(root: Path, *, strict_languages: bool = False, check_icons: bool = True) -> int:
    site = load_site(root)
    reg = build_registry(root, site, check_icons=check_icons)
    errors = list(reg.errors)
    for page, icon in reg.stale_icons:
        errors.append(
            f"{dc.where(page.path, root, page.fm.lines.get('icon'))}: `icon` is `{page.fm.icon or ''}`; "
            f"the {site.default} page declares `{icon}`"
        )
    for locale in site.languages:
        path = _summary_path(root, locale)
        if not path.is_file():
            errors.append(f"{rel(path, root)} is missing")
            continue
        text = path.read_text(encoding="utf-8")
        try:
            wanted = splice(text, render_nav(reg, locale), path)
            links = region_links(text, path)
        except DocError as exc:
            errors.append(str(exc))
            continue
        if wanted != text:
            errors.append(f"{rel(path, root)}: the component section is stale — run `python3 scripts/component_nav.py generate`")
        for line_no, _title, href in links:
            if _COMPONENT_LINK.match(href):
                slug = href.removeprefix(f"./{COMPONENTS_DIRNAME}/").removesuffix(".md")
                if slug not in reg.pages[locale] and slug not in reg.default_pages:
                    errors.append(f"{rel(path, root)}:{line_no}: dead link `{href}` — no such page in {locale} or {site.default}")
                continue
            # A Legacy-section address (`components/layer1/avatar.md`, or a
            # flat pre-rewrite spelling): valid when the file exists in THIS
            # locale — the engine's default-language fallback does not reach
            # entries a locale omits, so a missing translation is a dead link.
            legacy_path = root / DOCS_DIRNAME / locale / COMPONENTS_DIRNAME / href.removeprefix(f"./{COMPONENTS_DIRNAME}/")
            if not legacy_path.is_file():
                errors.append(f"{rel(path, root)}:{line_no}: dead link `{href}` — no such page in {locale}")
    if strict_languages:
        for locale in site.others:
            missing = reg.missing(locale)
            if missing:
                errors.append(f"{locale} has {len(missing)} untranslated page(s): {', '.join(missing)}")
    for line in errors:
        print(f"error: {line}")
    for line in reg.notes:
        print(line)
    if errors:
        print(f"component_nav: check FAILED — {len(errors)} error(s)")
        return 1
    used_groups = {fm.get("group") for fm in (page.fm for page in reg.default_pages.values())}
    translated = ", ".join(f"{locale} {len(reg.pages[locale])}/{len(reg.default_pages)}" for locale in site.others)
    print(
        f"component_nav: check OK — {len(reg.layers)} layers, {len(reg.groups)} groups "
        f"({sum(1 for g in reg.groups if g.id in used_groups)} holding pages), {len(reg.default_pages)} page(s) in {site.default}; {translated}"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate and check the component section of every SUMMARY.md")
    parser.add_argument("command", choices=("generate", "check"))
    parser.add_argument(
        "--strict-languages",
        action="store_true",
        help="fail on pages a language has not translated yet (they are only counted otherwise)",
    )
    parser.add_argument("--no-icon-check", action="store_true", help="skip validating icon names against the lucide install")
    parser.add_argument("--root", type=Path, default=dc.repo_root(), help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    try:
        if args.command == "generate":
            return generate(args.root)
        return check(args.root, strict_languages=args.strict_languages, check_icons=not args.no_icon_check)
    except DocError as exc:
        print(f"error: {exc}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
