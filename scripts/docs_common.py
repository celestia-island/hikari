#!/usr/bin/env python3
"""Shared helpers of the component-docs tooling.

`component_nav.py`, `component_api.py` and `docs_fences.py` all read one docs
tree. This module is the single place that knows:

* where things live — `docs/<locale>/…`, the Vue barrel
  (`packages/vue/src/index.ts`), the Rust crate (`packages/components/src/**`);
* the site's languages and its default language (`docs/lagrange.toml`);
* what a component page is: a markdown file directly under
  `docs/<locale>/components/` whose frontmatter carries a `component:` block
  (SPEC §4.1), and how that frontmatter is read strictly;
* how lagrange's block scanner reads a fenced code block — ported line for
  line from the engine (`src/markdown/parser.rs`, the port lagrange's own
  `packages/webui/scripts/demos/markdown-fences.ts` froze against its
  output), so a fence body hashed here is the byte sequence the engine hashes
  (SPEC §2.1);
* which public names the Vue barrel exports, and which `pub fn` components the
  Rust crate defines.

Every function takes the repository root explicitly (`root=`), so the tests
run the whole toolchain over a fixture tree.

Requires Python 3.11+ (`tomllib`); standard library only.
"""

from __future__ import annotations

import functools
import hashlib
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

import tomllib

if sys.version_info < (3, 11):  # pragma: no cover - the interpreter gate
    sys.exit("the hikari docs tooling needs Python 3.11+ (tomllib)")

# ── locations ──────────────────────────────────────────────────────────────

DOCS_DIRNAME = "docs"
COMPONENTS_DIRNAME = "components"
SITE_CONFIG = "docs/lagrange.toml"
TAXONOMY_CONFIG = "docs/components.toml"
VUE_BARREL = "packages/vue/src/index.ts"
RUST_COMPONENTS_SRC = "packages/components/src"
SUMMARY_NAME = "SUMMARY.md"

NAV_START = "<!-- component-nav:start -->"
NAV_END = "<!-- component-nav:end -->"
API_START = "<!-- api:start -->"
API_END = "<!-- api:end -->"


def repo_root() -> Path:
    """The repository this module lives in (`scripts/` → repo root)."""
    return Path(__file__).resolve().parent.parent


class DocError(Exception):
    """A docs-tree defect that names its location: `<path>:<line>: <message>`."""

    def __init__(self, message: str, path: Path | str | None = None, line: int | None = None):
        self.message = message
        self.path = path
        self.line = line
        where = ""
        if path is not None:
            where = str(path)
            if line is not None:
                where = f"{where}:{line}"
            where = f"{where}: "
        super().__init__(f"{where}{message}")


def where(path: Path | str | None, root: Path, line: int | None = None) -> str:
    """`path:line` relative to `root` (no `:line` when unknown) — the prefix
    of every error line the tools print."""
    if path is None:
        return ""
    text = rel(path, root)
    return f"{text}:{line}" if line is not None else text


def rel(path: Path | str, root: Path) -> str:
    """`path` relative to `root`, forward slashes, for reports."""
    path = Path(path)
    try:
        return path.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return path.as_posix()


# ── site languages ──────────────────────────────────────────────────────────


@dataclass(frozen=True)
class Site:
    """`docs/lagrange.toml`: the language order and the default language."""

    languages: tuple[str, ...]
    default: str

    @property
    def others(self) -> tuple[str, ...]:
        return tuple(lang for lang in self.languages if lang != self.default)


def load_site(root: Path) -> Site:
    """Read `docs/lagrange.toml`; a missing or incomplete file is an error."""
    path = root / SITE_CONFIG
    try:
        raw = path.read_bytes()
    except OSError as exc:
        raise DocError(f"cannot read {SITE_CONFIG}: {exc}", path) from exc
    try:
        data = tomllib.loads(raw.decode("utf-8"))
    except (tomllib.TOMLDecodeError, UnicodeDecodeError) as exc:
        raise DocError(f"invalid TOML: {exc}", path) from exc
    languages = data.get("languages", {})
    order = languages.get("order")
    default = languages.get("default")
    if not isinstance(order, list) or not order or not all(isinstance(x, str) for x in order):
        raise DocError("[languages] must declare a non-empty `order` list", path)
    if not isinstance(default, str) or default not in order:
        raise DocError("[languages] `default` must be one of the `order` entries", path)
    if len(set(order)) != len(order):
        raise DocError("[languages] `order` repeats a language", path)
    return Site(languages=tuple(order), default=default)


# ── frontmatter ─────────────────────────────────────────────────────────────

_FRONT_OPEN = ("---", "+++")


def frontmatter_body_line(source: str) -> int:
    """The 0-based index of the first body line once a leading `---` / `+++`
    block is peeled off — the engine's `split_delim` (src/frontmatter.rs).
    A block with no closing fence is NOT frontmatter: the whole file is the
    body and this returns 0."""
    text = source.removeprefix("\ufeff")
    first_newline = text.find("\n")
    first_line = text if first_newline < 0 else text[: first_newline + 1]
    bare = first_line.rstrip("\r\n")
    close_fence = bare if bare in _FRONT_OPEN else None
    if not close_fence:
        return 0
    body_start = len(text) if first_newline < 0 else first_newline + 1
    lines = text[body_start:].split("\n")
    for idx, line in enumerate(lines):
        if line.rstrip("\r\n") == close_fence:
            return idx + 2
    return 0


def split_frontmatter(source: str) -> tuple[str | None, str, int]:
    """`(frontmatter text or None, body, 0-based body line index)`.

    The same split the engine performs, so a file this module calls
    frontmatter-less is frontmatter-less for the site too."""
    text = source.removeprefix("\ufeff")
    first_newline = text.find("\n")
    first_line = text if first_newline < 0 else text[: first_newline + 1]
    bare = first_line.rstrip("\r\n")
    if bare not in _FRONT_OPEN:
        return None, source, 0
    body_start = len(text) if first_newline < 0 else first_newline + 1
    lines = text[body_start:].split("\n")
    for idx, line in enumerate(lines):
        if line.rstrip("\r\n") == bare:
            fm_text = "".join(part + "\n" for part in lines[:idx])
            return fm_text, source, idx + 2
    return None, source, 0


# Keys SPEC §4.1 defines under `component:`. `rust_parts` is the one addition
# of this tooling: the Rust sub-components whose props tables are appended to
# the page's API section (a sub-component that has no page of its own).
COMPONENT_KEYS = frozenset(
    {"layer", "group", "order", "vue", "rust", "parent", "rust_parts"}
)
LIST_KEYS = frozenset({"rust_parts"})  # the keys that take an inline list
TOP_LEVEL_KEYS = frozenset({"title", "icon", "component"})

_YAML_INDICATORS = "&*!|>@`\"'%,?:[]{}#-"
_AMBIGUOUS_PLAIN = re.compile(
    r"""(?xi)
    ^(?:
        true | false | null | yes | no | on | off | ~
      | [-+]?
        (?: \d[\d_]* (?: \.\d[\d_]* )? | \.\d[\d_]* )
        (?: e[-+]? \d+ )?
      | 0 [xob] [0-9a-f_]+
      | \d{4} - \d{2} - \d{2} (?: [t ] \d{2} : \d{2} )?
    )$""",
    re.ASCII,
)


@dataclass
class Frontmatter:
    """The strict subset of YAML the component pages are written in: top-level
    `key: scalar` lines plus ONE nested mapping under `component:`."""

    title: str | None = None
    icon: str | None = None
    component: dict[str, str | list[str]] = field(default_factory=dict)
    # Extra top-level scalars the engine tolerates (`description`, …).
    extra: dict[str, str] = field(default_factory=dict)
    # 1-based file line of each key, for targeted rewrites: "title", "icon",
    # "component.layer", …
    lines: dict[str, int] = field(default_factory=dict)

    def get(self, key: str, default=None):
        return self.component.get(key, default)


def _scalar(raw: str, key: str, path: Path, line: int, text_only: bool = False) -> str | list[str]:
    """Parse one scalar; anything outside the supported shapes is an error
    that says how to fix it (usually: quote it). `text_only` — the key is read
    back as a STRING by the engine, so a value YAML would type as a boolean,
    null, number or date is refused."""
    raw = raw.strip()
    if raw == "":
        raise DocError(f"`{key}` has an empty value", path, line)
    quote = raw[0]
    if quote in "\"'":
        closing = raw[-1]
        if len(raw) < 2 or closing != quote or raw[-2] == "\\" and quote == '"':
            raise DocError(f"`{key}` is a {quote}-quoted string that does not close", path, line)
        body = raw[1:-1]
        if quote == '"':
            if re.search(r"\\[^\"\\]", body):
                raise DocError(f"`{key}` uses a backslash escape this tool cannot read", path, line)
            return body.replace('\\"', '"').replace("\\\\", "\\")
        if "'" in body.replace("''", ""):
            raise DocError(f"`{key}` is a single-quoted string that does not close", path, line)
        return body.replace("''", "'")
    if quote == "[":
        if not raw.endswith("]"):
            raise DocError(f"`{key}` list does not close with `]`", path, line)
        inner = raw[1:-1].strip()
        if not inner:
            return []
        return [_scalar(item, key, path, line, text_only) for item in inner.split(",")]  # type: ignore[misc]
    problem = _plain_scalar_problem(raw, text_only)
    if problem:
        raise DocError(f"`{key}` {problem}", path, line)
    return raw


def _plain_scalar_problem(raw: str, text_only: bool = False) -> str | None:
    """Why `raw` cannot be a YAML plain scalar meaning the string it spells —
    None when it can. `text_only` also rejects values YAML types as something
    other than a string (the engine reads `title` / `icon` as strings)."""
    if raw[0] in _YAML_INDICATORS:
        return f"starts with `{raw[0]}`, which a YAML plain scalar cannot; quote the value"
    if ": " in raw or raw.endswith(":"):
        return "contains `:` followed by a space (or ends with it); quote the value"
    if " #" in raw:
        return "contains ` #`, which starts a YAML comment; quote the value"
    if text_only and _AMBIGUOUS_PLAIN.match(raw):
        return "reads as a YAML boolean, null, number or date; quote the value"
    if any(ch in raw for ch in "\t\x00"):
        return "contains a tab or NUL"
    return None


def parse_frontmatter(text: str, path: Path | str | None = None, first_line: int = 1) -> Frontmatter:
    """Parse the frontmatter block of `text` (as peeled off by
    `split_frontmatter`). The parser accepts exactly the shape the page
    template writes and rejects everything else by name — a YAML library
    would silently accept a typo the engine then reads differently."""
    path = Path(path) if path is not None else None
    fm = Frontmatter()
    if text is None:
        return fm
    lines = text.split("\n")
    parent: str | None = None  # the nested block being filled
    seen: set[str] = set()

    def line_no(idx: int) -> int:
        return first_line + idx

    for idx, raw in enumerate(lines):
        if raw.strip() == "":
            continue
        if "\t" in raw:
            raise DocError("frontmatter uses a tab; YAML indentation is spaces only", path, line_no(idx))
        if raw.lstrip().startswith("#"):
            continue  # a YAML comment
        indent = len(raw) - len(raw.lstrip(" "))
        stripped = raw.strip()
        if indent == 0:
            if stripped.startswith(" "):
                raise DocError("indented line outside a nested block", path, line_no(idx))
            key, sep, value = stripped.partition(":")
            if not sep:
                raise DocError(f"expected `key: value`, got `{stripped}`", path, line_no(idx))
            parent = key
            if key in seen:
                raise DocError(f"`{key}` is declared twice", path, line_no(idx))
            seen.add(key)
            if key not in TOP_LEVEL_KEYS:
                if value.strip() == "":
                    raise DocError(f"unknown key `{key}` opens a nested block; only `component:` can", path, line_no(idx))
                fm.extra[key] = _scalar(value, key, path, line_no(idx), text_only=True)  # type: ignore[assignment]
                parent = None
                continue
            if key == "component":
                if value.strip() != "":
                    raise DocError("`component:` opens a nested block and takes no inline value", path, line_no(idx))
                fm.lines[key] = line_no(idx)
                continue
            if value.strip() == "":
                raise DocError(f"`{key}` has no value", path, line_no(idx))
            setattr(fm, key, _scalar(value, key, path, line_no(idx), text_only=True))
            fm.lines[key] = line_no(idx)
            parent = None
        elif parent == "component":
            key, sep, value = stripped.partition(":")
            if not sep or key not in COMPONENT_KEYS:
                raise DocError(
                    f"unknown `component.{key}` (the page owns: {', '.join(sorted(COMPONENT_KEYS))})",
                    path,
                    line_no(idx),
                )
            if key in fm.component:
                raise DocError(f"`component.{key}` is declared twice", path, line_no(idx))
            if value.strip() == "":
                raise DocError(f"`component.{key}` has no value", path, line_no(idx))
            if key in LIST_KEYS and not value.strip().startswith("["):
                raise DocError(f"`component.{key}` must be an inline list: `[A, B]`", path, line_no(idx))
            if key not in LIST_KEYS and value.strip().startswith("["):
                raise DocError(f"`component.{key}` is a single value, not a list", path, line_no(idx))
            fm.component[key] = _scalar(value, f"component.{key}", path, line_no(idx))  # type: ignore[assignment]
            fm.lines[f"component.{key}"] = line_no(idx)
        else:
            raise DocError(f"indented line under `{parent}`, which takes no nested block", path, line_no(idx))
    return fm


def read_page(path: Path) -> tuple[Frontmatter, str, int]:
    """`(frontmatter, full text, 0-based body line index)` of a markdown page.
    The file must open with a frontmatter block that closes."""
    try:
        text = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise DocError(f"cannot read: {exc}", path) from exc
    fm_text, _body, body_line = split_frontmatter(text)
    if fm_text is None:
        raise DocError("no frontmatter block (the file must open with `---`)", path)
    return parse_frontmatter(fm_text, path, first_line=2), text, body_line


def set_frontmatter_icon(text: str, icon: str) -> str:
    """`text` with the frontmatter `icon` set to `icon` — rewriting the
    existing line in place, or inserting one right after `title`. Every other
    byte of the file is preserved."""
    fm_text, _, _ = split_frontmatter(text)
    if fm_text is None:
        raise DocError("no frontmatter block")
    fm = parse_frontmatter(fm_text, first_line=2)
    problem = _plain_scalar_problem(icon, text_only=True)
    if problem:
        raise DocError(f"icon {problem}")
    lines = text.split("\n")
    keep = "\r" if lines[0].endswith("\r") else ""
    if "icon" in fm.lines:
        lines[fm.lines["icon"] - 1] = f"icon: {icon}{keep}"
        return "\n".join(lines)
    if "title" not in fm.lines:
        raise DocError("frontmatter has neither `icon` nor `title` to anchor the icon on")
    lines.insert(fm.lines["title"], f"icon: {icon}{keep}")
    return "\n".join(lines)


# ── pages ───────────────────────────────────────────────────────────────────


@dataclass
class Page:
    """One component page: `docs/<locale>/components/<slug>.md`."""

    locale: str
    slug: str
    path: Path
    fm: Frontmatter

    @property
    def title(self) -> str:
        return self.fm.title or ""


def slug_pattern(slug: str) -> bool:
    """Slugs are kebab-case ASCII: the URL part and the identity a `parent`
    points at."""
    return re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) is not None


def component_slug(path: Path, root: Path) -> str | None:
    """The slug a markdown file is a component page under, or None when the
    file does not sit directly in `docs/<locale>/components/` with a
    kebab-case name (a legacy page parked there under another spelling is
    not part of the flat namespace)."""
    parts = path.resolve().relative_to(root.resolve()).parts
    if len(parts) != 4 or parts[0] != DOCS_DIRNAME or parts[2] != COMPONENTS_DIRNAME:
        return None
    return path.stem if slug_pattern(path.stem) else None


def load_pages(
    root: Path, site: Site, locales=None, errors: list[str] | None = None, legacy: list[str] | None = None
) -> dict[str, dict[str, Page]]:
    """Every component page, by locale then slug. A markdown file directly
    under `components/` without a `component:` block is a defect (it would be
    an unlisted page); files in sub-folders (`components/layer1/…`) are not
    component pages and are ignored.

    A defective page raises `DocError` — unless `errors` is given, in which
    case the message is appended there and the page is skipped, so one broken
    page of a content wave does not hide the others. A non kebab-case file in
    the same folder is a legacy page: skipped, and named in `legacy` when
    given."""
    out: dict[str, dict[str, Page]] = {}
    for locale in locales or site.languages:
        folder = root / DOCS_DIRNAME / locale / COMPONENTS_DIRNAME
        pages: dict[str, Page] = {}
        if folder.is_dir():
            for path in sorted(folder.glob("*.md")):
                if component_slug(path, root) is None:
                    # A legacy page parked under another spelling (snake_case):
                    # not a component page; left where it is, for the redirect wave.
                    if legacy is not None:
                        legacy.append(f"{rel(path, root)}: a legacy page sits directly under `components/` (name is not kebab-case) — ignored")
                    continue
                try:
                    pages[path.stem] = _load_page(path, locale)
                except DocError as exc:
                    if errors is None:
                        raise
                    errors.append(f"{where(exc.path, root, exc.line)}: {exc.message}")
        out[locale] = pages
    return out


def _load_page(path: Path, locale: str) -> Page:
    slug = path.stem
    fm, _, _ = read_page(path)
    if "component" not in fm.lines and not fm.component:
        raise DocError(
            "a markdown file directly under `components/` must be a component page "
            "with a `component:` block in its frontmatter (other pages go in a sub-folder)",
            path,
        )
    if not slug_pattern(slug):
        raise DocError(f"slug `{slug}` is not kebab-case ASCII", path)
    return Page(locale=locale, slug=slug, path=path, fm=fm)


def iter_markdown(docs_dir: Path) -> list[Path]:
    """Every `*.md` under the docs directory of every language — depth-first in
    byte order of names (the walk order of lagrange's own docs scan), hidden
    directories skipped, `SUMMARY.md` included (it carries no fences)."""
    out: list[Path] = []

    def walk(current: Path) -> None:
        for entry in sorted(current.iterdir(), key=lambda p: p.name):
            if entry.is_symlink() or entry.is_file():
                if entry.suffix == ".md":
                    out.append(entry)
            elif entry.is_dir() and not entry.name.startswith("."):
                walk(entry)

    if docs_dir.is_dir():
        walk(docs_dir)
    return out


# ── the engine's fence scanner, ported ──────────────────────────────────────
#
# KEEP IN SYNC with lagrange `src/markdown/parser.rs` (the block half) — the
# Rust names sit beside each function. The parity is pinned by the frozen
# output of that parser in `scripts/tests/fixtures/engine-fences/` (captured
# by lagrange's own port and committed there as its parity fixture).

MAX_LIST_DEPTH = 8  # bounds the item re-scan recursion (pathological input)
MAX_CONTAINER_DEPTH = 16  # bounds the quote/div container recursion

# Unicode White_Space, the property Rust's `char::is_whitespace` tests. Python's
# `str.isspace()` is that property plus U+001C..U+001F (verified against
# `\p{White_Space}`), so the four extras are subtracted here.
_NOT_WHITE_SPACE = "\x1c\x1d\x1e\x1f"


def _is_white(ch: str) -> bool:
    return ch.isspace() and ch not in _NOT_WHITE_SPACE


def _lstrip_ws(s: str) -> str:
    i = 0
    while i < len(s) and _is_white(s[i]):
        i += 1
    return s[i:]


def _rstrip_ws(s: str) -> str:
    i = len(s)
    while i > 0 and _is_white(s[i - 1]):
        i -= 1
    return s[:i]


def _trim(s: str) -> str:
    return _lstrip_ws(_rstrip_ws(s))


def _is_blank(s: str) -> bool:
    return s == "" or all(_is_white(ch) for ch in s)


def _is_ascii_digit(c: str) -> bool:
    return "0" <= c <= "9"


def _is_ascii_alnum(c: str) -> bool:
    return _is_ascii_digit(c) or "A" <= c <= "Z" or "a" <= c <= "z"


@dataclass(frozen=True)
class Fence:
    """One fenced code block as the engine's block scanner sees it."""

    info: str  # info string of the opening fence, trimmed ("" for a bare fence)
    code: str  # every content line verbatim, each followed by "\n" — NOT trimmed
    line: int  # 1-based file line of the opening fence


@dataclass(frozen=True)
class _Src:
    text: str
    line: int


def _leading_fence(s: str) -> tuple[str, int] | None:
    """`leading_fence` — the fence char and run length, when `s` (already
    trimmed) opens with at least three of the same fence character."""
    c = s[0] if s else ""
    if c not in "`~":
        return None
    n = 0
    while n < len(s) and s[n] == c:
        n += 1
    return (c, n) if n >= 3 else None


def _parse_fenced_code(lines: list[_Src], i: int) -> tuple[Fence, int] | None:
    """`parse_fenced_code` — the fence starting at `lines[i]`, if any. Body
    lines are verbatim; the first line whose trimmed form is a closing fence
    of the same character and at least the same length ends it."""
    text, file_line = lines[i].text, lines[i].line
    trimmed = _lstrip_ws(text)
    open_ = _leading_fence(trimmed)
    if not open_:
        return None
    fence_char, n = open_
    info = _trim(trimmed[n:])
    code = ""
    j = i + 1
    while j < len(lines):
        line = lines[j].text
        close = _leading_fence(_lstrip_ws(line))
        if close and close[0] == fence_char and close[1] >= n:
            return Fence(info=info, code=code, line=file_line), j + 1
        code += line + "\n"
        j += 1
    # Unterminated fence — everything to the end of the container.
    return Fence(info=info, code=code, line=file_line), j


def _atx_level(t: str) -> int | None:
    """`atx_level` — 1–6 `#` followed by a space, a tab, or the line end."""
    hashes = 0
    while hashes < len(t) and t[hashes] == "#":
        hashes += 1
    if hashes == 0 or hashes > 6:
        return None
    nxt = t[hashes] if hashes < len(t) else ""
    return hashes if nxt in ("", " ", "\t") else None


def _is_thematic_break(line: str) -> bool:
    """`is_thematic_break` — `---`, `***`, `___` (three or more, spaces allowed)."""
    t = _trim(line)
    if t == "":
        return False
    first = t[0]
    if first not in "-*_":
        return False
    marks = 0
    for ch in t:
        if ch == first:
            marks += 1
        elif ch not in " \t":
            return False
    return marks >= 3


def _is_html_block_start(s: str) -> bool:
    """`is_html_block_start` — `<tag`, `</tag`, `<!--`, `<!`, `<?`."""
    if not s.startswith("<"):
        return False
    if s.startswith(("<!--", "<!", "<?")):
        return True
    k = 2 if s[1:2] == "/" else 1
    return _is_ascii_alnum(s[k]) if k < len(s) else False


def _html_line_is_self_contained(s: str) -> bool:
    """`html_line_is_self_contained` — a self-closing tag, or `<x …>…</x>` on
    one line."""
    if s.endswith("/>"):
        return True
    if not s.startswith("<"):
        return False
    after_open = s[1:]
    name_length = 0
    while name_length < len(after_open) and _is_ascii_alnum(after_open[name_length]):
        name_length += 1
    if name_length == 0:
        return False
    open_end = after_open.find(">")
    if open_end < 0:
        return False
    return f"</{after_open[:name_length]}>" in s[open_end + 1 :]


def _parse_html_block(lines: list[_Src], i: int) -> int | None:
    """`parse_html_block` — one self-contained line, or a run of `<`-prefixed
    lines up to a blank line."""
    trimmed = _lstrip_ws(lines[i].text)
    if not _is_html_block_start(trimmed):
        return None
    if _html_line_is_self_contained(trimmed):
        return i + 1
    j = i + 1
    while j < len(lines):
        lt = _lstrip_ws(lines[j].text)
        if lt == "" or not lt.startswith("<"):
            break
        j += 1
    return j


def _parse_center_container(lines: list[_Src], i: int, container_depth: int) -> int | None:
    """`parse_center_container` — a `<div …>` … `</div>` run whose inner lines
    are scanned as blocks. Returns the index of the closing line (the inner
    lines are `lines[i + 1 .. end]`)."""
    trimmed = _lstrip_ws(lines[i].text)
    if not trimmed.startswith("<div"):
        return None
    # Over the container cap the line falls through to the HTML block.
    if container_depth >= MAX_CONTAINER_DEPTH:
        return None
    if ">" not in trimmed:
        return None
    depth = 1
    j = i + 1
    while j < len(lines):
        lt = _trim(lines[j].text)
        if lt.startswith("<div"):
            depth += 1
        elif lt == "</div>":
            depth -= 1
            if depth == 0:
                break
        j += 1
    return j if j < len(lines) else None


def _parse_blockquote(
    lines: list[_Src], i: int, container_depth: int
) -> tuple[list[_Src], int, bool] | None:
    """`parse_blockquote` — peel one `>` marker per line (lazy continuation
    lines ride along) and hand the inner lines to the block scan. Over the
    container cap the quote degrades to a paragraph: no inner scan."""
    if not _lstrip_ws(lines[i].text).startswith(">"):
        return None
    degraded = container_depth >= MAX_CONTAINER_DEPTH
    inner: list[_Src] = []
    j = i
    while j < len(lines):
        line, file_line = lines[j].text, lines[j].line
        t = _lstrip_ws(line)
        if t.startswith(">"):
            rest = t[1:]
            if degraded:
                # Adjacent markers strip at once so the text run cannot re-enter.
                while rest.startswith(">"):
                    rest = rest[2:] if rest[1:].startswith(" ") else rest[1:]
            else:
                rest = rest.removeprefix(" ")
            inner.append(_Src(rest, file_line))
            j += 1
        elif not _is_blank(line):
            inner.append(_Src(line, file_line))
            j += 1
        else:
            break
    return inner, j, degraded


def _is_table_separator(s: str) -> bool:
    """`is_table_separator` — `|`, `-`, `:`, spaces only, with at least one `-`."""
    return s != "" and "-" in s and re.fullmatch(r"[|:\- \t]*", s) is not None


def _parse_table(lines: list[_Src], i: int) -> int | None:
    """`parse_table` — a `|` header over a separator row; rows run until a
    blank line or a line without a pipe."""
    if i + 1 >= len(lines):
        return None
    header_line = _trim(lines[i].text)
    separator_line = _trim(lines[i + 1].text)
    if "|" not in header_line or not _is_table_separator(separator_line):
        return None
    j = i + 2
    while j < len(lines):
        line = _trim(lines[j].text)
        if line == "" or "|" not in line:
            break
        j += 1
    return j


def _leading_indent(line: str) -> int:
    """`leading_indent` — leading whitespace in columns (a tab is four)."""
    width = 0
    for ch in line:
        if ch == " ":
            width += 1
        elif ch == "\t":
            width += 4
        else:
            break
    return width


def _strip_indent(line: str, width: int) -> str:
    """`strip_indent` — remove up to `width` columns of leading whitespace; a
    tab wider than what is left of the budget stays put."""
    removed = 0
    cut = 0
    while cut < len(line):
        if removed >= width:
            break
        ch = line[cut]
        if ch == " ":
            removed += 1
        elif ch == "\t" and removed + 4 <= width:
            removed += 4
        else:
            break
        cut += 1
    return line[cut:]


@dataclass(frozen=True)
class _ListMarker:
    """`ListMarker` — the marker shape of a line that opens a list item."""

    ordered: bool
    indent: int
    content_indent: int  # column where the item's own content starts
    text: str


def _list_item_marker(line: str) -> _ListMarker | None:
    """`list_item_marker` — `- `/`* `/`+ `, or 1–9 digits + `. `. The marker
    must be followed by a SPACE (a tab does not open an item here)."""
    indent = _leading_indent(line)
    t = _lstrip_ws(line)
    first = t[0] if t else ""
    if first in "-*+":
        if t[1:2] != " ":
            return None
        return _ListMarker(False, indent, indent + 2, t[2:])
    digits_end = 0
    while digits_end < len(t) and _is_ascii_digit(t[digits_end]):
        digits_end += 1
    if 1 <= digits_end <= 9 and t[digits_end : digits_end + 2] == ". ":
        return _ListMarker(True, indent, indent + digits_end + 2, t[digits_end + 2 :])
    return None


def _starts_block(line: str) -> bool:
    """`starts_block` — the openers that end a paragraph or a lazy line."""
    t = _lstrip_ws(line)
    return _atx_level(t) is not None or t.startswith((">", "```", "~~~"))


def _list_continues(line: str, base: int, ordered: bool) -> bool:
    """`list_continues` — does `line` belong to the list at `base` after a
    blank line?"""
    marker = _list_item_marker(line)
    if marker:
        return marker.ordered == ordered if marker.indent == base else marker.indent > base
    return _leading_indent(line) > base


def _finish_item(lines: list[_Src]) -> list[_Src]:
    """`finish_item` — drop the item's trailing blank lines."""
    end = len(lines)
    while end > 0 and _is_blank(lines[end - 1].text):
        end -= 1
    return lines[:end]


def _parse_list(lines: list[_Src], i: int, list_depth: int) -> tuple[list[list[_Src]], int] | None:
    """`parse_list` — collect each item's lines (dedented by its content column)
    and hand them to the block scan as a fresh document. Returns the items'
    line arrays (possibly empty) and the line after the list."""
    first = _list_item_marker(lines[i].text)
    if not first:
        return None
    ordered = first.ordered
    base = first.indent
    raw: list[tuple[int, list[_Src]]] = []
    j = i
    while j < len(lines):
        line, file_line = lines[j].text, lines[j].line
        if _is_blank(line):
            # Loose list: a blank line only ends the list when what follows
            # cannot belong to it any more.
            k = j + 1
            while k < len(lines) and _is_blank(lines[k].text):
                k += 1
            if k >= len(lines) or not _list_continues(lines[k].text, base, ordered):
                break
            # Keep the break inside the open item so it splits its blocks.
            if raw:
                raw[-1][1].append(_Src("", file_line))
            j = k
            continue
        marker = _list_item_marker(line)
        if marker:
            if marker.indent == base and marker.ordered == ordered:
                raw.append((marker.content_indent, [_Src(marker.text, file_line)]))
                j += 1
                continue
            if marker.indent > base and raw:
                item = raw[-1]
                if list_depth + 1 < MAX_LIST_DEPTH:
                    item[1].append(_Src(_strip_indent(line, item[0]), file_line))
                else:
                    # Past the nesting cap: keep the marker literal rather than
                    # opening another item re-scan level.
                    item[1].append(_Src(_trim(line), file_line))
                j += 1
                continue
            # Same column, different kind — a new list block starts here.
            break
        if raw and _leading_indent(line) > base:
            item = raw[-1]
            item[1].append(_Src(_strip_indent(line, item[0]), file_line))
            j += 1
            continue
        # Lazy continuation: a wrapped line at the marker column (or left of
        # it) continues the open item's paragraph.
        if raw and not _starts_block(line):
            raw[-1][1].append(_Src(_trim(line), file_line))
            j += 1
            continue
        break
    if not raw:
        return None
    return [_finish_item(item) for _, item in raw], j


def _parse_paragraph(lines: list[_Src], i: int) -> int:
    """`parse_paragraph` — lines until a blank line, a block opener or a list
    marker."""
    j = i
    while j < len(lines):
        line = lines[j].text
        if _is_blank(line) or _starts_block(line) or _list_item_marker(line) is not None:
            break
        j += 1
    return j


def _dispatch_block(
    lines: list[_Src], i: int, list_depth: int, container_depth: int, out: list[Fence]
) -> int:
    """One pass of the Rust dispatcher for the block at `lines[i]`: recurses
    into containers (their fences land in `out`) and returns the index of the
    line AFTER the block."""
    line = lines[i].text
    fenced = _parse_fenced_code(lines, i)
    if fenced:
        fence, nxt = fenced
        out.append(fence)
        return nxt
    if _atx_level(_lstrip_ws(line)) is not None or _is_thematic_break(line):
        return i + 1

    center = _parse_center_container(lines, i, container_depth)
    if center is not None:
        _scan_blocks(lines[i + 1 : center], list_depth, container_depth + 1, out)
        return center + 1
    html = _parse_html_block(lines, i)
    if html is not None:
        return html
    quote = _parse_blockquote(lines, i, container_depth)
    if quote:
        inner, nxt, degraded = quote
        if not degraded:
            _scan_blocks(inner, list_depth, container_depth + 1, out)
        return nxt
    table = _parse_table(lines, i)
    if table is not None:
        return table
    lst = _parse_list(lines, i, list_depth)
    if lst:
        items, nxt = lst
        for item in items:
            if not item:
                continue
            # `finish_item` re-scans the item as a fresh document: the list depth
            # carries over, the container depth starts again at zero. At the list
            # depth cap the item is text only — no re-scan.
            if list_depth < MAX_LIST_DEPTH:
                _scan_blocks(item, list_depth + 1, 0, out)
        return nxt
    return _parse_paragraph(lines, i)


def _scan_blocks(lines: list[_Src], list_depth: int, container_depth: int, out: list[Fence]) -> None:
    """`parse_spanned_lines` — the block loop. Every fence met lands in `out`;
    containers recurse exactly where the Rust dispatcher recurses."""
    i = 0
    while i < len(lines):
        if _is_blank(lines[i].text):
            i += 1
            continue
        # The detector order is the Rust dispatcher's, and it is load-bearing:
        # `- - -` is a thematic break BECAUSE that detector runs before the
        # list's, and a `<div>` that never closes is an HTML block, not a
        # container.
        nxt = _dispatch_block(lines, i, list_depth, container_depth, out)
        # Never wedge the block loop (the Rust progress guard).
        i = max(nxt, i + 1)


def scan_fences(markdown: str) -> list[Fence]:
    """Every fenced code block of one markdown document, in document order.
    `line` is the 1-based file line of the opening fence."""
    lines = [
        _Src(raw.removesuffix("\r"), index + 1)
        for index, raw in enumerate(markdown.split("\n"))
    ]
    body_line = frontmatter_body_line(markdown)
    if body_line >= len(lines):
        return []
    out: list[Fence] = []
    _scan_blocks(lines[body_line:], 0, 0, out)
    return out


def live_fence_kind(info: str) -> str | None:
    """The live-fence kind an info string routes to, mirroring the info strings
    the engine accepts (SPEC §1). Matching is EXACT on the trimmed info string:
    a variant the engine does not route (`hikari  tsx`, `hikari tsx title=…`)
    is a plain code block there, so it must not be checked as an example here
    either."""
    if info in ("hikari tsx", "hikari:tsx"):
        return "tsx"
    if info in ("hikari rust", "hikari:rust", "hikari"):
        return "rust"
    return None


def live_fence_source(code: str) -> str:
    """The source a live fence hashes, compiles and type-checks: the body,
    `trim_end()`-ed (Rust `trim_end`, i.e. Unicode White_Space)."""
    return _rstrip_ws(code)


# ── live fences of the docs tree ────────────────────────────────────────────


@dataclass(frozen=True)
class LiveFence:
    """One `hikari tsx` / `hikari rust` fence, located."""

    kind: str  # "tsx" | "rust"
    source: str  # live_fence_source(code)
    line: int  # 1-based line of the opening fence
    file: Path

    @property
    def key(self) -> str:
        return tsx_key(self.source) if self.kind == "tsx" else rust_key(self.source)

    def where(self, root: Path) -> str:
        return f"{rel(self.file, root)}:{self.line}"


def live_fences(path: Path) -> list[LiveFence]:
    """The live fences of one markdown file, in document order."""
    try:
        text = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise DocError(f"cannot read: {exc}", path) from exc
    out: list[LiveFence] = []
    for fence in scan_fences(text):
        kind = live_fence_kind(fence.info)
        if kind:
            out.append(LiveFence(kind, live_fence_source(fence.code), fence.line, path))
    return out


# ── identity hashes (SPEC §2.1) ─────────────────────────────────────────────


def _hex16(*parts: str) -> str:
    """First 16 hex characters of the SHA-256 of the concatenated parts."""
    hasher = hashlib.sha256()
    for part in parts:
        hasher.update(part.encode("utf-8"))
    return hasher.hexdigest()[:16]


def tsx_key(source: str) -> str:
    """`sha256("tsx\\x1f" + source)[..16]`."""
    return _hex16("tsx\x1f", source)


def rust_key(source: str) -> str:
    """`sha256("rust\\x1f" + source)[..16]`."""
    return _hex16("rust\x1f", source)


def demo_id(tsx: str | None, rust: str | None) -> str:
    """`sha256("demo\\x1f" + tsx + "\\x1e" + rust)[..16]`; a missing side
    hashes as the empty string."""
    return _hex16("demo\x1f", tsx or "", "\x1e", rust or "")


# ── a small TypeScript tokenizer ────────────────────────────────────────────
#
# Shared by the barrel reader (`component_nav.py check`) and the Vue props /
# emits reader (`component_api.py`). It skips comments, groups each string
# (including template literals with nested `${}`) into one token, and tells a
# regular-expression literal from division by the token before it. JSX text is
# NOT understood: an apostrophe inside JSX children reads as a quote — which
# is why the readers stop at the end of what they need and validate structure
# as they go instead of lexing a whole file on trust.

_REGEX_PRECEDERS_KEYWORDS = frozenset(
    ["return", "case", "typeof", "instanceof", "in", "of", "new", "delete", "void", "do", "else", "yield", "await", "throw"]
)
_PUNCT3 = ("===", "!==", "**=", "...", "<<=", ">>=", "&&=", "||=", "??=")
_PUNCT2 = (
    "=>",
    "==",
    "!=",
    "<=",
    ">=",
    "&&",
    "||",
    "??",
    "?.",
    "++",
    "--",
    "+=",
    "-=",
    "*=",
    "/=",
    "%=",
    "&=",
    "|=",
    "^=",
    "**",
    "<<",
    ">>",
)


@dataclass(frozen=True)
class TsToken:
    """One TypeScript token. `kind` is one of `id` (identifier or keyword),
    `num`, `str` (a string literal, quotes included), `punct`, or `regex`."""

    kind: str
    text: str  # the verbatim source text
    line: int  # 1-based
    col: int  # 1-based column

    @property
    def value(self) -> str:
        """A string literal's contents; a regex literal's pattern and flags."""
        if self.kind == "str":
            return _string_value(self.text)
        return self.text


def _string_value(text: str) -> str:
    quote = text[0]
    if quote in "\"'":
        body = text[1:-1]
        if quote == '"':
            return body.replace('\\"', '"').replace("\\\\", "\\")
        return body.replace("\\'", "'").replace("\\\\", "\\")
    # A template literal: its text is kept verbatim (a reader that needs the
    # cooked value of a template does not exist yet — it would be reported as
    # an unsupported shape before it got here).
    return text


def _closes_on_line(source: str, quote_at: int) -> bool:
    """Whether the string literal opening at `quote_at` closes before the end
    of its line."""
    k = quote_at + 1
    quote = source[quote_at]
    while k < len(source) and source[k] != "\n":
        if source[k] == "\\":
            k += 2
            continue
        if source[k] == quote:
            return True
        k += 1
    return False


def _regex_end(source: str, slash_at: int) -> int | None:
    """One past a regular-expression literal starting at `slash_at`, or None
    when no unescaped slash closes it on the same line."""
    k = slash_at + 1
    in_class = False
    while k < len(source) and source[k] != "\n":
        c = source[k]
        if c == "\\":
            k += 2
            continue
        if c == "[":
            in_class = True
        elif c == "]":
            in_class = False
        elif c == "/" and not in_class:
            k += 1
            while k < len(source) and (source[k].isalnum() or source[k] in "_$"):
                k += 1
            return k
        k += 1
    return None


def tokenize_ts(source: str) -> list[TsToken]:
    """Tokenize TypeScript / TSX source. No nesting of template literals `${}`
    is mis-lexed, and a `/` starts a regex literal exactly when the previous
    significant token allows an operand there."""
    tokens: list[TsToken] = []
    i = 0
    n = len(source)
    line = 1
    line_start = 0

    def emit(kind: str, start: int, end: int) -> None:
        tokens.append(TsToken(kind, source[start:end], line, start - line_start + 1))

    def regex_allowed() -> bool:
        if not tokens:
            return True
        prev = tokens[-1]
        if prev.kind in ("num", "str", "regex"):
            return False
        if prev.kind == "id":
            return prev.text in _REGEX_PRECEDERS_KEYWORDS
        if prev.kind == "punct":
            return prev.text not in (")", "]", "}", "++", "--")
        return True

    def read_block(off: int) -> int:
        """Index just past a `/* … *\u200b/` comment starting at `off`."""
        end = source.find("*/", off + 2)
        return n if end < 0 else end + 2

    while i < n:
        ch = source[i]
        if ch == "\n":
            line += 1
            line_start = i + 1
            i += 1
            continue
        if ch in " \t\r\f\v":
            i += 1
            continue
        if source.startswith("//", i):
            end = source.find("\n", i)
            i = n if end < 0 else end
            continue
        if source.startswith("/*", i):
            end = read_block(i)
            line += source.count("\n", i, end)
            if "\n" in source[i:end]:
                line_start = source.rfind("\n", i, end) + 1
            i = end
            continue
        if ch in "\"'`":
            start, start_line, start_col = i, line, i - line_start + 1
            quote = ch
            if quote != "`" and not _closes_on_line(source, i):
                # Not a string literal: a TS string cannot span lines, so this
                # quote is JSX text (an apostrophe in `Can't`). Lexed as a
                # stray character, the braces after it stay visible.
                emit("punct", i, i + 1)
                i += 1
                continue
            i += 1
            depth = 0  # `${` nesting inside a template literal
            while i < n:
                c = source[i]
                if c == "\\" and i + 1 < n:
                    i += 2
                    continue
                if c == "\n":
                    if quote != "`":
                        break  # an unterminated string: stop at the line end
                    line += 1
                    i += 1
                    line_start = i
                    continue
                if depth == 0 and c == quote:
                    i += 1
                    break
                if quote == "`" and c == "$" and source.startswith("${", i):
                    depth += 1
                    i += 2
                    continue
                if depth:
                    if c == "{":
                        depth += 1
                    elif c == "}":
                        depth -= 1
                i += 1
            end = i
            tokens.append(TsToken("str", source[start:end], start_line, start_col))
            continue
        if ch == "/" and source.startswith("</", i):
            # A JSX closing tag's `</`: never the start of a regex literal.
            emit("punct", i, i + 1)
            i += 1
            continue
        if ch == "/" and regex_allowed():
            # A regular-expression literal — when it closes on this line.
            end = _regex_end(source, i)
            if end is not None:
                emit("regex", i, end)
                i = end
                continue
            # No closing slash: a division this lexer's position test misread.
            emit("punct", i, i + 1)
            i += 1
            continue
        if ch.isdigit() or (ch == "." and i + 1 < n and source[i + 1].isdigit()):
            start = i
            while i < n and (source[i].isalnum() or source[i] in "._$"):
                i += 1
                if source[i - 1] in "eE" and i < n and source[i] in "+-":
                    i += 1
            emit("num", start, i)
            continue
        if ch.isalpha() or ch in "_$":
            start = i
            while i < n and (source[i].isalnum() or source[i] in "_$"):
                i += 1
            emit("id", start, i)
            continue
        three = source[i : i + 3]
        if three in _PUNCT3:
            emit("punct", i, i + 3)
            i += 3
            continue
        two = source[i : i + 2]
        if two in _PUNCT2:
            emit("punct", i, i + 2)
            i += 2
            continue
        emit("punct", i, i + 1)
        i += 1
    return tokens


def tokens_text(tokens: list) -> str:
    """The tokens as one line of source with the author's own spacing: a
    space exactly where the source had whitespace between two tokens (a line
    break counts as one space), nothing where it had none — so
    `PropType<ButtonVariant>` stays without its spaces and `a > b` keeps
    theirs. This is the "verbatim text" the API tables quote."""
    parts: list[str] = []
    prev = None
    for tok in tokens:
        if prev is not None:
            gap = tok.col - (prev.col + len(prev.text)) if tok.line == prev.line else 1
            if gap > 0:
                parts.append(" ")
        parts.append(tok.text)
        prev = tok
    return "".join(parts).strip()


# ── the public names of the two component sources ───────────────────────────


@dataclass(frozen=True)
class BarrelExport:
    """One name the Vue barrel exports and where it comes from."""

    name: str
    module: str | None  # the `from "…"` specifier, None for a local re-export
    line: int
    # What the module exports under that name: `"default"`, or the local
    # identifier a named export binds.
    local: str = "default"

    def source_path(self, root: Path) -> Path | None:
        """The file the export's module specifier points at, or None when the
        specifier is not a relative path or no such file exists."""
        if not self.module or not self.module.startswith("."):
            return None
        base = (root / VUE_BARREL).parent / self.module
        for candidate in (base, *(base.with_suffix(ext) for ext in (".ts", ".tsx", ".d.ts"))):
            if candidate.is_file():
                return candidate
            if (candidate / "index.ts").is_file():
                return candidate / "index.ts"
            if (candidate / "index.tsx").is_file():
                return candidate / "index.tsx"
        return None


def barrel_exports(root: Path) -> dict[str, list[BarrelExport]]:
    """Every exported name of `packages/vue/src/index.ts` (`export { … } from`
    and `export type { … } from`, either spelling of a specifier), by name.
    `export * from` cannot be enumerated and is reported through
    `BarrelOpaque`."""
    path = root / VUE_BARREL
    try:
        source = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise DocError(f"cannot read {VUE_BARREL}: {exc}", path) from exc
    tokens = tokenize_ts(source)
    out: dict[str, list[BarrelExport]] = {}
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        # `export` as a statement keyword: an identifier not preceded by `.`
        # (a property access) and not part of a type-only declaration.
        if tok.kind != "id" or tok.text != "export" or (i and tokens[i - 1].text == "."):
            i += 1
            continue
        j = i + 1
        if tokens[j].kind == "id" and tokens[j].text == "type" and tokens[j + 1].text != "{":
            i = j  # `export type Foo = …`: no runtime name
            continue
        if tokens[j].text == "*":
            raise DocError(
                "`export * from` cannot be enumerated; name every public export explicitly",
                path,
                tokens[j].line,
            )
        if tokens[j].text != "{":
            # `export const …` / `export default …` / `export function …`: the
            # declared name IS the public name.
            k = j
            while k < len(tokens) and tokens[k].kind == "id" and tokens[k].text in (
                "type",
                "async",
                "const",
                "let",
                "var",
                "function",
                "class",
                "interface",
                "enum",
                "abstract",
                "declare",
            ):
                k += 1
            if k > j and tokens[k].kind == "id" and tokens[k].text != "default":
                declared = tokens[k].text
                out.setdefault(declared, []).append(BarrelExport(declared, None, tokens[k].line, declared))
            i = max(j, k)
            continue
        depth = 1
        j += 1
        names: list[tuple[str, int]] = []
        while j < len(tokens) and depth:
            t = tokens[j]
            if t.text == "{":
                depth += 1
            elif t.text == "}":
                depth -= 1
            elif t.kind == "id":
                # One specifier: [`type`] (`default` | local) [`as` exported].
                if t.text == "type" and tokens[j + 1].kind == "id":
                    j += 1
                    t = tokens[j]
                local = t.text  # `default`, or the module's own identifier
                exported = t
                if tokens[j + 1].text == "as":
                    exported = tokens[j + 2]
                    j += 2
                names.append((exported.text, exported.line, local))
            j += 1
        module = None
        if j < len(tokens) and tokens[j].text == "from" and j + 1 < len(tokens):
            module = tokens[j + 1].value
        for name, name_line, local in names:
            out.setdefault(name, []).append(BarrelExport(name, module, name_line, local))
        i = j
    return out


@dataclass(frozen=True)
class RustComponent:
    """A `pub fn <Name>(` in the Rust crate and whether `#[component]` sits on it."""

    name: str
    path: Path
    line: int
    component_attr: bool


def _carries_component_attr(head: str) -> bool:
    """Whether the text before a `fn` — its attributes and doc comments back
    to the previous item — carries `#[component]`. Comments are dropped first
    (a doc line may mention the attribute) and a multi-line sibling attribute
    such as `#[deprecated(note = …)]` is no obstacle."""
    head = re.sub(r"//[^\n]*", "", head)
    cut = max(head.rfind("\n}"), head.rfind("\n;"))
    return "#[component]" in head[cut:] if cut >= 0 else "#[component]" in head


@functools.lru_cache(maxsize=4)
def rust_components(root: Path) -> dict[str, list[RustComponent]]:
    """Every `pub fn` (and `pub async fn`) under `packages/components/src/**`
    by name, each with whether `#[component]` sits on it. Indexed once per
    root: the walk is a full scan of the crate and every API lookup needs it."""
    return _rust_components(root)


def _rust_components(root: Path) -> dict[str, list[RustComponent]]:
    base = root / RUST_COMPONENTS_SRC
    out: dict[str, list[RustComponent]] = {}
    if not base.is_dir():
        raise DocError(f"{RUST_COMPONENTS_SRC} is not a directory", base)
    pattern = re.compile(r"^[ \t]*pub[ \t]+(?:async[ \t]+)?fn[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(", re.MULTILINE)
    for path in sorted(base.rglob("*.rs")):
        try:
            source = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        for match in pattern.finditer(source):
            out.setdefault(match.group(1), []).append(
                RustComponent(
                    match.group(1),
                    path,
                    source.count("\n", 0, match.start()) + 1,
                    _carries_component_attr(source[: match.start()]),
                )
            )
    return out


# ── icon registry names ─────────────────────────────────────────────────────

ICON_REGISTRY = "packages/vue/src/composables/iconRegistry.ts"
VUE_COMPONENTS_DIR = "packages/vue/src/components"


@dataclass(frozen=True)
class IconRegistry:
    """What `HkIcon` / the `icon` props of the library resolve a NAME against:
    the lucide export names of the registry plus the functional keys
    (`close`, `back`). A name outside this set is not an error anywhere in
    TypeScript — `HkIcon` silently draws its `Info` fallback."""

    names: frozenset[str]
    # `(component tag, attribute)` pairs whose string value goes through the
    # registry — read off the components' own sources, never listed by hand.
    props: frozenset[tuple[str, str]]

    def has(self, name: str) -> bool:
        """`iconByName`'s lookup: the exact key, else the lowercase / kebab /
        snake spelling capitalised (`check-circle` → `CheckCircle`)."""
        if name in self.names:
            return True
        return re.sub(r"(^|[-_])(.)", lambda match: match.group(2).upper(), name) in self.names


@functools.lru_cache(maxsize=4)
def icon_registry(root: Path) -> IconRegistry | None:
    """The icon registry and the `(tag, prop)` sites that resolve through it.
    None when the registry source is absent."""
    path = root / ICON_REGISTRY
    if not path.is_file():
        return None
    tokens = tokenize_ts(path.read_text(encoding="utf-8"))
    names: set[str] = set()
    index = 0
    while index < len(tokens):
        if tokens[index].text != "import" or tokens[index + 1].text != "{":
            index += 1
            continue
        index += 2
        depth = 1
        parts: list[list] = []
        current: list = []
        while index < len(tokens) and depth:
            tok = tokens[index]
            if tok.text == "{":
                depth += 1
            elif tok.text == "}":
                depth -= 1
                if depth == 0:
                    break
            if tok.text == "," and depth == 1:
                if current:
                    parts.append(current)
                current = []
            else:
                current.append(tok)
            index += 1
        if current:
            parts.append(current)
        if tokens[index + 1].text == "from" and tokens[index + 2].value == "lucide-vue-next":
            for part in parts:
                # `ChartBarBig as BarChart3`: the registry is keyed by the LOCAL name.
                idents = [tok.text for tok in part if tok.kind == "id" and tok.text != "type"]
                if idents:
                    names.add(idents[-1])
    for index in range(len(tokens) - 1):
        if tokens[index].text == "FUNCTIONAL_ALIASES":
            brace = index + 1
            while brace < len(tokens) and tokens[brace].text != "{":
                brace += 1  # past `: Record<string, Component> =`
            key = brace + 1
            while key < len(tokens) - 1 and tokens[key].text != "}":
                if tokens[key].kind == "id" and tokens[key + 1].text == ":":
                    names.add(tokens[key].text)  # the functional keys: `close`, `back`
                key += 1
            break
    props: set[tuple[str, str]] = set()
    folder = root / VUE_COMPONENTS_DIR
    for component in sorted(folder.glob("Hk*.tsx")) if folder.is_dir() else []:
        tags = component.stem, "H" + component.stem[2:]
        ctokens = tokenize_ts(component.read_text(encoding="utf-8"))
        texts = [tok.text for tok in ctokens]
        for index in range(len(ctokens) - 7):
            through = texts[index + 2 : index + 4] == ["props", "."] and ctokens[index + 4].kind == "id"
            # `iconByName(props.icon)`: the prop is resolved through the registry.
            call = texts[index : index + 2] == ["iconByName", "("] and texts[index + 5] == ")"
            # `<HIcon name={props.icon} …>`: the prop names an icon for HkIcon.
            jsx = texts[index : index + 3] == ["name", "=", "{"] and texts[index + 5 : index + 7] == ["}", "."]
            if (call or jsx) and through and texts[index + 5] in (")", "}"):
                props.update((tag, ctokens[index + 4].text) for tag in tags)
    return IconRegistry(frozenset(names), frozenset(props))


def unknown_icon_names(tokens: list, registry: IconRegistry) -> list[tuple[int, str, str]]:
    """`(1-based source line, attribute, name)` of every string literal passed
    to a `(tag, prop)` site the registry does not know — the `Info`-fallback
    trap. Only a direct string literal is read; a dynamic `icon={…}` is left
    to the author."""
    out: list[tuple[int, str, str]] = []
    tag: str | None = None
    depth = 0
    index = 0
    while index < len(tokens):
        tok = tokens[index]
        if tag is None:
            if tok.text == "<" and tokens[index + 1].kind == "id" and tokens[index + 1].text[:1] == "H":
                tag = tokens[index + 1].text  # a library component's opening tag
                depth = 0
                index += 2
                continue
        else:
            if tok.text in ("{", "(", "["):
                depth += 1
            elif tok.text in ("}", ")", "]"):
                depth -= 1
            elif depth == 0 and tok.text in (">", ">>"):
                tag = None  # end of the opening tag
            elif depth == 0 and tok.kind == "id" and tag is not None and (tag, tok.text) in registry.props:
                if tokens[index + 1].text == "=" and tokens[index + 2].kind == "str":
                    name = tokens[index + 2].value
                    if name and not registry.has(name):
                        out.append((tok.line, tok.text, name))
        index += 1
    return out


# ── lucide icon names (sidebar) ─────────────────────────────────────────────

LUCIDE_ICONS_DIR = "packages/vue/node_modules/lucide-vue-next/dist/esm/icons"


def lucide_icons(root: Path) -> frozenset[str] | None:
    """The lucide icon names hikari's own install ships (kebab-case), or None
    when the install is absent and names cannot be checked."""
    folder = root / LUCIDE_ICONS_DIR
    if not folder.is_dir():
        return None
    return frozenset(p.stem for p in folder.glob("*.js"))
