#!/usr/bin/env python3
"""The API section of every component page, generated from the two component sources.

    python3 scripts/component_api.py generate [--files PAGE.md ...]
    python3 scripts/component_api.py check   [--files PAGE.md ...]

Writes the block between `<!-- api:start -->` and `<!-- api:end -->` of each
component page and touches nothing else (SPEC §4.3). What goes in is read
from source, never typed by hand:

* Vue — the `props` and `emits` literals of the component's
  `defineComponent({ … })` call: each prop's name, its `type:` text verbatim
  (the author's own spacing), its `default:` text verbatim, whether it is
  `required`; each emit's name and payload type.
* Rust — the props struct the `#[component] pub fn <Name>` takes (or, for a
  component that declares its props as function parameters, those
  parameters): each field's name, type, default and the first sentence of its
  doc comment. A default is `#[default(…)]`'s expression (a crate `const`
  resolved beside its name), the `#[default]` variant of an enum-typed field
  written `Enum::Variant`, the field of a hand-written `impl Default`, or the
  type's own default (`None`, `[]`, `""`, `false`, `0`); a parameter without
  one is required and shows `—`.

The default-language page is the single source of the SECTION: its frontmatter
(`component.vue`, `component.rust`, `component.rust_parts`) decides what is
documented, and every translation receives the same tables with only the
header words translated — so the tables are byte-identical across languages by
construction.

Tables are written for the ENGINE's markdown parser, which splits a table row
on every `|` and reads a code span raw: a `|` in a cell (a union type!) is
spelled `&#124;` between two code spans, never escaped with a backslash.

A source shape this tool cannot read is reported by name — on stdout, as an
`<!-- api:unparsed … -->` comment inside the block, and through a non-zero
exit — never dropped silently.

Exit codes: 0 clean, 1 defects (unreadable shapes, missing sources or
markers, `check` finds a stale block), 2 the tree cannot be read at all.
"""

from __future__ import annotations

import argparse
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import docs_common as dc
from docs_common import (
    API_END,
    API_START,
    DocError,
    barrel_exports,
    load_site,
    rel,
    rust_components,
    tokenize_ts,
    tokens_text,
)

# ── words ───────────────────────────────────────────────────────────────────

# The only language-dependent bytes of an API block: one row per language of
# the site, in the order of `_WORD_KEYS`.
_WORD_KEYS = ("name", "type", "default", "required", "event", "payload", "prop", "description", "props", "emits")
_WORDS = {
    "en": ["Name", "Type", "Default", "Required", "Event", "Payload", "Prop", "Description", "Props", "Emits"],
    "zh-Hans": ["名称", "类型", "默认值", "必填", "事件", "载荷", "属性", "说明", "属性", "事件"],
    "zh-Hant": ["名稱", "類型", "預設值", "必填", "事件", "負載", "屬性", "說明", "屬性", "事件"],
    "ja": ["名前", "型", "デフォルト", "必須", "イベント", "ペイロード", "プロップ", "説明", "プロップ", "イベント"],
    "ko": ["이름", "타입", "기본값", "필수", "이벤트", "페이로드", "속성", "설명", "속성", "이벤트"],
    "fr": ["Nom", "Type", "Défaut", "Obligatoire", "Événement", "Argument", "Propriété", "Description", "Propriétés", "Événements"],
    "es": ["Nombre", "Tipo", "Predeterminado", "Obligatorio", "Evento", "Argumento", "Propiedad", "Descripción", "Propiedades", "Eventos"],
    "ru": ["Имя", "Тип", "По умолчанию", "Обязательный", "Событие", "Полезная нагрузка", "Свойство", "Описание", "Свойства", "События"],
    "ar": ["الاسم", "النوع", "الافتراضي", "مطلوب", "الحدث", "الحمولة", "الخاصية", "الوصف", "الخصائص", "الأحداث"],
}
CHECK_MARK = "✓"  # language-neutral: the cells stay byte-identical across languages
NONE_MARK = "—"


def word(locale: str, key: str) -> str:
    row = _WORDS.get(locale)
    if row is None or len(row) != len(_WORD_KEYS):
        raise DocError(f"no API header words for language `{locale}` — add a row to component_api._WORDS")
    return row[_WORD_KEYS.index(key)]


# ── table cells, for the engine's parser ────────────────────────────────────


def html_escape(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("|", "&#124;").replace("`", "&#96;")


def code_cell(text: str) -> str:
    """A type or default as inline code. A `|` or a backtick inside switches
    to `<code>` with entities: the engine splits a table row on every pipe and
    reads a backtick code span raw, so neither `\\|` nor `&#124;` inside
    backticks would render as intended."""
    text = " ".join(text.split())
    if "`" in text or "|" in text:
        return "<code>" + html_escape(text) + "</code>"
    return f"`{text}`"


def markdown_text(text: str) -> str:
    """Prose from a doc comment, made safe for a table cell: code spans stay
    raw; around them the characters the engine's inline grammar treats
    specially (`<`, `&`, `*`, `[`, `\\`, `|`) are written as entities."""
    out: list[str] = []
    for index, segment in enumerate(re.split(r"(`[^`]*`)", text)):
        if index % 2:
            out.append(code_cell(segment[1:-1]) if len(segment) > 2 else "")
        else:
            out.append(html_escape(segment).replace("*", "&#42;").replace("[", "&#91;").replace("]", "&#93;").replace("\\", "&#92;"))
    return " ".join("".join(out).split())


_ABBREVIATIONS = {"e.g.", "i.e.", "etc.", "vs.", "cf.", "resp.", "eg.", "ie."}


def first_sentence(doc: str) -> str:
    """The first sentence of a doc comment: lines joined, rustdoc link
    shortcuts (`[`X`]`, `[text](path)`) flattened, cut at the first `.` / `!`
    / `?` that ends a word outside a code span (an abbreviation such as
    `e.g.` does not end it)."""
    text = " ".join(line.strip() for line in doc.split("\n") if line.strip())
    text = re.sub(r"\[`([^`]+)`\]", r"`\1`", text)  # [`X`] → `X`
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)  # [text](path) → text
    in_code = False
    for index, char in enumerate(text):
        if char == "`":
            in_code = not in_code
            continue
        if in_code or char not in ".!?" or (index + 1 < len(text) and not text[index + 1].isspace()):
            continue
        trailing = re.search(r"[A-Za-z.]*$", text[: index + 1]).group(0)
        if trailing.lower() in _ABBREVIATIONS or (len(trailing) == 2 and trailing[0].islower()):
            continue  # `e.g.`, `vs.`, … — not the end of the sentence
        return text[: index + 1]
    return text


def _table(headers: list[str], rows: list[list[str]]) -> list[str]:
    lines = ["| " + " | ".join(headers) + " |", "|" + " --- |" * len(headers)]
    lines += ["| " + " | ".join(row) + " |" for row in rows]
    return lines


# ── the Vue side ────────────────────────────────────────────────────────────


@dataclass(frozen=True)
class VueProp:
    name: str
    type_text: str | None  # None: declared in a form that states no type
    default_text: str | None
    required: bool


@dataclass(frozen=True)
class VueEmit:
    name: str
    payload: str | None  # None: the handler takes no parameters


@dataclass
class VueApi:
    path: Path
    props: list[VueProp] | None = None  # None: the option could not be read at all
    emits: list[VueEmit] | None = None
    problems: list[str] = field(default_factory=list)
    # Readable, but stating less than the table has columns for (an array-form
    # option): reported as a note.
    notes: list[str] = field(default_factory=list)


def _match(tokens: list, index: int, open_text: str, close_text: str) -> int | None:
    """Index of the token closing the bracket open at `index`, or None."""
    depth = 0
    for k in range(index, len(tokens)):
        if tokens[k].text == open_text:
            depth += 1
        elif tokens[k].text == close_text:
            depth -= 1
            if depth == 0:
                return k
    return None


@dataclass
class _Member:
    """One top-level member of an object literal."""

    key: str | None  # None: a spread element
    kind: str  # pair | method | shorthand | spread
    value_start: int
    value_end: int  # one past the value's last token
    parens: tuple[int, int] | None = None  # a method's parameter parentheses


def _skip_value(tokens: list, start: int, limit: int) -> int:
    """One past the last token of a value beginning at `start`: stops at a
    comma of the value's own nesting depth. `<` counts as a bracket opener so
    a comma inside `PropType<Record<string, number>>` does not end the value;
    an unmatched `>` never takes the depth below zero."""
    depth = 0
    k = start
    while k < limit:
        text = tokens[k].text
        if text in ("(", "[", "{") or (text == "<" and tokens[k - 1].kind in ("id", "str")):
            depth += 1
        elif text in (")", "]", "}") or text == ">" and depth:
            depth -= 1
        elif text == ">>" and depth:  # `Promise<X>>`: two closers in one token
            depth -= 2
        elif text == "," and depth == 0:
            break
        k += 1
    return k


def _object_members(tokens: list, open_idx: int, close_idx: int) -> list[_Member]:
    """The top-level members of the object literal whose braces are
    `tokens[open_idx]` and `tokens[close_idx]`."""
    members: list[_Member] = []
    k = open_idx + 1
    while k < close_idx:
        tok = tokens[k]
        if tok.text == ",":
            k += 1
            continue
        if tok.text == "...":
            start = k
            k = _skip_value(tokens, k + 1, close_idx)
            members.append(_Member(None, "spread", start, k))
            continue
        if tok.kind not in ("id", "str", "num"):
            k = _skip_value(tokens, k, close_idx)  # a computed key or a stray token
            continue
        key = tok.value if tok.kind == "str" else tok.text
        k += 1
        if k < close_idx and tokens[k].text == ":":
            start = k + 1
            k = _skip_value(tokens, start, close_idx)
            members.append(_Member(key, "pair", start, k))
        elif k < close_idx and tokens[k].text in ("(", "<"):
            # A method shorthand: parameters, a return type, then its body.
            parens = (k, _match(tokens, k, "(", ")")) if tokens[k].text == "(" else None
            brace = k
            while brace < close_idx and tokens[brace].text != "{":
                brace += 1
            body = _match(tokens, brace, "{", "}")
            k = _skip_value(tokens, (body + 1) if body is not None else brace, close_idx)
            members.append(_Member(key, "method", k, k, parens if parens and parens[1] is not None else None))
        else:
            members.append(_Member(key, "shorthand", k, k))
    return members


def _read_props_option(tokens: list, start: int, end: int, api: VueApi) -> list[VueProp] | None:
    if tokens[start].text == "{":
        props: list[VueProp] = []
        for member in _object_members(tokens, start, end - 1):
            if member.kind == "method":
                api.problems.append(f"props: `{member.key}` is a method — not a prop declaration this tool can read")
                continue
            if member.key is None or member.kind == "shorthand":
                api.problems.append(f"props: `{member.key or '…'}` is a {member.kind} property — its type and default are not readable here")
                continue
            if tokens[member.value_start].text == "{":
                inner = _object_members(tokens, member.value_start, member.value_end - 1)
                read = {m.key: tokens_text(tokens[m.value_start : m.value_end]) for m in inner if m.kind == "pair"}
                for key in ("type", "default"):
                    # A value that overran its prop would carry the next prop's
                    # keys inside it; that is a broken read, never a long type.
                    if re.search(r"[(,]\s*(type|default|required)\s*:", read.get(key, "")):
                        api.problems.append(f"props.`{member.key}`: its `{key}` runs into the next property — the value could not be delimited")
                props.append(VueProp(member.key, read.get("type") or None, read.get("default"), read.get("required", "").strip() == "true"))
            else:  # the shorthand `foo: Constructor` form
                props.append(VueProp(member.key, tokens_text(tokens[member.value_start : member.value_end]), None, False))
        return props
    if tokens[start].text == "[":
        api.notes.append("props is an array literal: the names are listed, types and defaults are not declared there")
        return [VueProp(tok.value, None, None, False) for tok in tokens[start:end] if tok.kind == "str"]
    api.problems.append(f"props is `{tokens_text(tokens[start:end])[:60]}`, not an object literal")
    return None


def _payload(tokens: list, start: int, end: int) -> str | None:
    """The payload of an emit handler: its parameters' type annotations
    (`any` for an unannotated parameter), None when it takes none."""
    k = start
    if k < end and tokens[k].text == "function":
        k += 1
        if k < end and tokens[k].kind == "id":  # a named function expression
            k += 1
    if k >= end:
        return None
    if tokens[k].text != "(":
        return "any"  # a single unparenthesised arrow parameter: `e => …`
    close = _match(tokens, k, "(", ")")
    if close is None:
        return None
    types: list[str] = []
    depth = 0
    param_start = k + 1
    for j in range(k + 1, close + 1):
        text = tokens[j].text
        if text in ("(", "[", "{", "<"):
            depth += 1
        elif text in (")", "]", "}") or text == ">" and depth:
            depth -= 1
        elif text == ">>" and depth:
            depth -= 2
        if (text == "," and depth == 0) or j == close:
            param = tokens[param_start:j]
            param_start = j + 1
            if not param:
                continue
            colon = next((c for c, tok in enumerate(param) if tok.text == ":"), None)
            types.append(tokens_text(param[colon + 1 :]) if colon is not None else "any")
    return ", ".join(types) or None


def _read_emits_option(tokens: list, start: int, end: int, api: VueApi) -> list[VueEmit] | None:
    if tokens[start].text == "{":
        emits: list[VueEmit] = []
        for member in _object_members(tokens, start, end - 1):
            if member.key is None:
                api.problems.append("emits: a spread element is not readable here")
                continue
            if member.kind == "method":
                if member.parens is None:
                    api.problems.append(f"emits.`{member.key}` is a method whose parameters could not be read")
                    emits.append(VueEmit(member.key, None))
                else:
                    emits.append(VueEmit(member.key, _payload(tokens, member.parens[0], member.parens[1] + 1)))
                continue
            if member.kind == "shorthand":
                api.problems.append(f"emits.`{member.key}` is a shorthand binding — its payload type is not readable here")
                emits.append(VueEmit(member.key, None))
                continue
            value = tokens[member.value_start]
            nxt = tokens[member.value_start + 1].text if member.value_start + 1 < member.value_end else ""
            if value.text == "[":
                for tok in tokens[member.value_start : member.value_end]:
                    if tok.kind == "str":
                        emits.append(VueEmit(tok.value, None))
            elif value.text == "null":
                # `null`: any handler is accepted, so no payload type is declared
                # — unless a cast states one (`null as Payload`).
                emits.append(VueEmit(member.key, tokens_text(tokens[member.value_start + 2 : member.value_end]) if nxt == "as" else None))
            elif value.text == "(" or (value.kind == "id" and nxt == "=>") or value.text == "function":
                emits.append(VueEmit(member.key, _payload(tokens, member.value_start, member.value_end)))
            else:
                api.problems.append(f"emits.`{member.key}` is `{tokens_text(tokens[member.value_start : member.value_end])[:40]}`, not a handler")
                emits.append(VueEmit(member.key, None))
        return emits
    if tokens[start].text == "[":
        api.notes.append("emits is an array literal: the event names are listed, payload types are not declared there")
        return [VueEmit(tok.value, None) for tok in tokens[start:end] if tok.kind == "str"]
    api.problems.append(f"emits is `{tokens_text(tokens[start:end])[:60]}`, not an object literal")
    return None


def read_vue_component(source: str, path: Path, binding: str) -> VueApi:
    """The `props` / `emits` of the `defineComponent({ … })` call the module
    exports as `binding` (`"default"`, or a named export's local identifier)."""
    api = VueApi(path)
    tokens = tokenize_ts(source)
    calls: list[tuple[int, int, str | None]] = []  # (options `{`, its `}`, the call's binding)
    for index in range(len(tokens) - 1):
        if tokens[index].text != "defineComponent" or tokens[index + 1].text not in ("(", "<"):
            continue
        brace = index + 2
        if tokens[index + 1].text == "<":
            angle = _match(tokens, index + 1, "<", ">")
            if angle is None:
                api.problems.append(f"line {tokens[index].line}: the generic arguments of `defineComponent<…>` do not close")
                continue
            brace = angle + 1
        if brace >= len(tokens) or tokens[brace].text != "{":
            continue
        close = _match(tokens, brace, "{", "}")
        if close is None:
            api.problems.append(f"line {tokens[index].line}: `defineComponent({{ … }}` never closes")
            continue
        local: str | None = None
        if tokens[index - 1].text == "=" and tokens[index - 2].kind == "id":
            local = tokens[index - 2].text  # `const X = defineComponent(…)` (exported here or further down)
        elif tokens[index - 1].text == "default" and tokens[index - 2].text == "export":
            local = "default"
        calls.append((brace, close, local))
    chosen = [call for call in calls if call[2] == binding]
    if not chosen and binding == "default":
        # `export { default as HkX } from "./HkX"` in the barrel: the page
        # documents HkX, but the module exports it NAMED and its default
        # aliases the same local at the bottom (`export default HkX`). The
        # module ships exactly one publicly exported component, so that one
        # is the component — resolved by the module's own `export default
        # <local>` alias, whatever the barrel chose to call it.
        alias = next(
            (
                tokens[i + 2].text
                for i in range(len(tokens) - 2)
                if tokens[i].text == "export" and tokens[i + 1].text == "default" and tokens[i + 2].kind == "id"
            ),
            None,
        )
        aliased = [call for call in calls if alias is not None and call[2] == alias]
        if len(aliased) == 1:
            chosen = aliased
    if not chosen:
        if len(calls) == 1:
            chosen = calls
        else:
            api.problems.append(
                (f"no `defineComponent` call is bound to `{binding}`" if calls else "the module has no `defineComponent({ … })` call")
                + (f" (bound: {', '.join(str(c[2]) for c in calls)})" if calls else "")
            )
            return api
    open_idx, close_idx, _ = chosen[0]
    seen: set[str] = set()
    for member in _object_members(tokens, open_idx, close_idx):
        if member.kind != "pair" or member.key not in ("props", "emits") or member.key in seen:
            continue
        seen.add(member.key)
        if member.key == "props":
            api.props = _read_props_option(tokens, member.value_start, member.value_end, api)
        else:
            api.emits = _read_emits_option(tokens, member.value_start, member.value_end, api)
    if api.props is None and "props" not in seen:
        api.props = []  # no `props` option: the component declares no props
    if api.emits is None and "emits" not in seen:
        api.emits = []
    return api


# ── the Rust side ───────────────────────────────────────────────────────────


@dataclass(frozen=True)
class RsToken:
    kind: str  # id | rawid | num | str | char | life | punct | doc
    text: str
    line: int
    col: int


_RS_PUNCT = (
    "..=",
    "...",
    "->",
    "=>",
    "::",
    "&&=",
    "||=",
    "<<=",
    ">>=",
    "==",
    "!=",
    "<=",
    ">=",
    "&&",
    "||",
    "<<",
    ">>",
    "..",
    "+=",
    "-=",
    "*=",
    "/=",
    "%=",
    "&=",
    "|=",
    "^=",
)
_RAW_STRING = re.compile(r'b?r(#*)"')


def _string_end(source: str, quote: int) -> int:
    """One past the closing quote of the string literal opening at `quote`."""
    k = quote + 1
    while k < len(source):
        if source[k] == "\\":
            k += 2
            continue
        if source[k] == '"':
            return k + 1
        k += 1
    return len(source)


def tokenize_rust(source: str) -> list[RsToken]:
    """Tokenize Rust source. Doc comments (`///`, `/** … *\u200b/`) are kept as
    `doc` tokens carrying their text; other comments are dropped; raw and
    byte strings, character literals and lifetimes are each one token."""
    tokens: list[RsToken] = []
    i = 0
    n = len(source)
    line = 1
    line_start = 0

    def emit(kind: str, end: int, text: str | None = None) -> None:
        tokens.append(RsToken(kind, source[i:end] if text is None else text, line, i - line_start + 1))

    def advance(end: int) -> None:
        nonlocal line, line_start, i
        if "\n" in source[i:end]:
            line += source.count("\n", i, end)
            line_start = source.rfind("\n", i, end) + 1
        i = end

    while i < n:
        ch = source[i]
        if ch == "\n":
            line += 1
            i += 1
            line_start = i
            continue
        if ch.isspace():
            i += 1
            continue
        if source.startswith("//", i):
            end = source.find("\n", i)
            end = n if end < 0 else end
            if source.startswith("///", i) and not source.startswith("////", i):
                emit("doc", end, source[i + 3 : end].strip())
            advance(end)
            continue
        if source.startswith("/*", i):
            depth = 0
            j = i
            while j < n:
                if source.startswith("/*", j):
                    depth += 1
                    j += 2
                elif source.startswith("*/", j):
                    depth -= 1
                    j += 2
                    if depth == 0:
                        break
                else:
                    j += 1
            if source.startswith("/**", i) and not source.startswith("/**/", i):
                emit("doc", j, source[i + 3 : j - 2].strip())
            advance(j)
            continue
        raw = _RAW_STRING.match(source, i)
        if raw and (ch == "r" or source[i + 1 : i + 2] == "r"):
            # A raw (optionally byte) string: ends at `"` + the same hashes.
            hashes = raw.group(1)
            body = i + len(raw.group(0))
            close = source.find('"' + hashes, body)
            end = n if close < 0 else close + 1 + len(hashes)
            emit("str", end)
            advance(end)
            continue
        if ch in 'b"' and (ch == '"' or source[i + 1 : i + 2] == '"'):
            end = _string_end(source, i + 1 if ch == "b" else i)
            emit("str", end)
            advance(end)
            continue
        if ch == "'":
            if i + 1 < n and source[i + 1] == "\\":
                close = source.find("'", i + 3)  # '\n', '\u{1F600}', '\''
                end = n if close < 0 else close + 1
                emit("char", end)
                advance(end)
                continue
            if i + 2 < n and source[i + 2] == "'":
                emit("char", i + 3)
                i += 3
                continue
            life = re.match(r"'[A-Za-z_][A-Za-z0-9_]*", source[i : i + 40])
            if life:
                emit("life", i + len(life.group(0)))
                i += len(life.group(0))
                continue
            i += 1
            continue
        if ch == "r" and source[i + 1 : i + 2] == "#" and i + 2 < n and (source[i + 2].isalpha() or source[i + 2] == "_"):
            end = i + 2
            while end < n and (source[end].isalnum() or source[end] == "_"):
                end += 1
            emit("rawid", end)
            i = end
            continue
        if ch.isdigit():
            end = i
            while end < n and (source[end].isalnum() or source[end] in "._"):
                end += 1
            emit("num", end)
            i = end
            continue
        if ch.isalpha() or ch == "_":
            end = i
            while end < n and (source[end].isalnum() or source[end] == "_" or ord(source[end]) > 127):
                end += 1
            emit("id", end)
            i = end
            continue
        for candidate in _RS_PUNCT:
            if source.startswith(candidate, i):
                emit("punct", i + len(candidate))
                i += len(candidate)
                break
        else:
            emit("punct", i + 1)
            i += 1
    return tokens


def _rs_close(tokens: list[RsToken], index: int, open_text: str, close_text: str) -> int | None:
    """Index of the token closing the bracket open at `index`, or None. When
    the closer is `>`, a `>>` token closes two levels at once."""
    depth = 0
    for k in range(index, len(tokens)):
        tok = tokens[k]
        if tok.text == open_text:
            depth += 1
        elif tok.text == close_text or (close_text == ">" and tok.text == ">>"):
            depth -= 2 if tok.text == ">>" else 1
            if depth <= 0:
                return k
    return None


def _rs_depth_step(tok: RsToken) -> int:
    """How a token moves the nesting depth inside a type or an expression.
    `>>` closes two generic arguments at once (`Option<HashMap<String, X>>`);
    `->` and `=>` are their own tokens and move nothing."""
    if tok.text in ("(", "[", "{") or (tok.text == "<" and tok.kind == "punct"):
        return 1
    if tok.text in (")", "]", "}", ">", ">="):
        return -1
    if tok.text == ">>":
        return -2
    return 0


def _rs_split(tokens: list[RsToken]) -> list[list[RsToken]]:
    """Split a token run at the commas of its own nesting depth."""
    out: list[list[RsToken]] = []
    current: list[RsToken] = []
    depth = 0
    for tok in tokens:
        depth = max(0, depth + _rs_depth_step(tok))  # never below zero: a `>` cannot open a list
        if tok.text == "," and depth == 0:
            if current:
                out.append(current)
            current = []
            continue
        current.append(tok)
    if current:
        out.append(current)
    return out


def _rs_attrs(tokens: list[RsToken], start: int, end: int) -> list[list[RsToken]]:
    """The attributes of a token run's leading `#[…]` lines, each without its
    brackets (`#[default(TOOLTIP)]` → `default ( TOOLTIP )`)."""
    attrs: list[list[RsToken]] = []
    k = start
    while k < end and tokens[k].kind == "doc":
        k += 1
    while k < end and tokens[k].text == "#":
        open_idx = k + 1
        if tokens[open_idx].text == "!":
            open_idx += 1
        close = _rs_close(tokens, open_idx, "[", "]")
        if close is None:
            break
        attrs.append(tokens[open_idx + 1 : close])
        k = close + 1
        while k < end and tokens[k].kind == "doc":
            k += 1
    return attrs


def _rs_docs(tokens: list[RsToken], start: int, end: int) -> str:
    return " ".join(tok.text for tok in tokens[start:end] if tok.kind == "doc")


def _after_attrs(tokens: list[RsToken]) -> int:
    """Index of the first token after a run's leading doc comments and
    `#[…]` attributes."""
    k = 0
    while k < len(tokens) and (tokens[k].kind == "doc" or tokens[k].text == "#"):
        if tokens[k].text == "#":
            open_idx = k + 1 + (1 if tokens[k + 1].text == "!" else 0)
            close = _rs_close(tokens, open_idx, "[", "]")
            if close is None:
                break
            k = close + 1
        else:
            k += 1
    return k


def _attr_default(attrs: list[list[RsToken]]) -> tuple[str | None, bool]:
    """`(explicit default expression, bare default flag)` read off a field's
    attributes: `#[default(expr)]` / `#[props(default = expr)]` is explicit,
    `#[default]` / `#[props(default)]` is bare."""
    explicit: str | None = None
    bare = False
    for attr in attrs:
        if not attr:
            continue
        if attr[0].text == "default":
            if len(attr) == 1:
                bare = True
            elif attr[1].text == "(" and len(attr) >= 4:
                explicit = tokens_text(attr[2:-1])
        elif attr[0].text == "props" and len(attr) >= 3 and attr[1].text == "(":
            for meta in _rs_split(attr[2:-1]):
                if meta and meta[0].text == "default":
                    if len(meta) == 1:
                        bare = True
                    elif len(meta) >= 3 and meta[1].text == "=":
                        explicit = tokens_text(meta[2:])
    return explicit, bare


@dataclass
class _RsField:
    name: str
    type_tokens: list[RsToken]
    doc: str
    default_attr: str | None
    bare_default: bool


@dataclass(frozen=True)
class RustProp:
    name: str
    type_text: str
    default_text: str | None  # None: required (an inline parameter without a default)
    description: str  # "" when the field has no doc comment


@dataclass
class RustApi:
    path: Path
    props: list[RustProp]
    problems: list[str] = field(default_factory=list)
    undocumented: list[str] = field(default_factory=list)  # fields without a doc comment
    # Fields whose default could only be written `Default::default()` (a
    # struct-typed field, an enum of another crate) — reported as a note.
    opaque_defaults: list[str] = field(default_factory=list)


class _Crate:
    """The Rust crate's sources: a definition index (where an enum, a struct
    or a const is declared) built on first use, and tokenizations cached per
    file — the component's own file plus whatever file a default refers to."""

    _DEFINITION = re.compile(r"^[ \t]*(?:pub(?:\([^)]*\))?[ \t]+)?(enum|struct|const)[ \t]+([A-Za-z_][A-Za-z0-9_]*)", re.MULTILINE)

    def __init__(self, root: Path):
        self.base = root / dc.RUST_COMPONENTS_SRC
        self._tokens: dict[Path, list[RsToken]] = {}
        self._sources: dict[Path, str] = {}
        self._paths: list[Path] | None = None
        self._definitions: dict[str, dict[str, list[Path]]] | None = None

    def paths(self) -> list[Path]:
        if self._paths is None:
            self._paths = sorted(self.base.rglob("*.rs"))
        return self._paths

    def source(self, path: Path) -> str:
        if path not in self._sources:
            self._sources[path] = path.read_text(encoding="utf-8")
        return self._sources[path]

    def tokens(self, path: Path) -> list[RsToken]:
        if path not in self._tokens:
            self._tokens[path] = tokenize_rust(self.source(path))
        return self._tokens[path]

    def definitions(self, kind: str, name: str, own: Path | None = None) -> list[Path]:
        """The files declaring a top-level `enum` / `struct` / `const` of that
        name — text-matched, so a hit is verified on its tokens by the caller —
        the component's own file first."""
        if self._definitions is None:
            self._definitions = {"enum": {}, "struct": {}, "const": {}}
            for path in self.paths():
                try:
                    text = self.source(path)
                except OSError:
                    continue
                for match in self._DEFINITION.finditer(text):
                    self._definitions[match.group(1)].setdefault(match.group(2), []).append(path)
        found = list(self._definitions[kind].get(name, []))
        if own in found:
            found.remove(own)
            found.insert(0, own)
        return found


_INT_TYPES = frozenset({"i8", "i16", "i32", "i64", "i128", "isize", "u8", "u16", "u32", "u64", "u128", "usize"})


def _enum_default(crate: _Crate, type_name: str, own: Path) -> str | None:
    """`Enum::Variant` of an enum's `#[default]` variant, or None. A path
    (`crate::theme::SchemeMode`) is looked up by its last segment."""
    short = type_name.rsplit("::", 1)[-1]
    for path in crate.definitions("enum", short, own):
        tokens = crate.tokens(path)
        for index in range(len(tokens) - 1):
            if tokens[index].text != "enum" or tokens[index + 1].text != short:
                continue
            open_idx = index + 2
            while open_idx < len(tokens) and tokens[open_idx].text != "{":
                open_idx += 1
            close = _rs_close(tokens, open_idx, "{", "}")
            if close is None:
                return None
            for variant in _rs_split(tokens[open_idx + 1 : close]):
                attrs = _rs_attrs(variant, 0, len(variant))
                k = _after_attrs(variant)
                if k < len(variant) and any(a and a[0].text == "default" and len(a) == 1 for a in attrs):
                    return f"{short}::{variant[k].text}"
    return None


def _const_value(crate: _Crate, name: str) -> str | None:
    """The literal a `const NAME: T = <value>;` of the crate is initialised to."""
    rx = re.compile(rf"\bconst\s+{re.escape(name)}\s*:\s*[^=;]+=\s*([^;]+);")
    for path in crate.definitions("const", name):
        match = rx.search(crate.source(path))
        if match:
            return " ".join(match.group(1).split())
    return None


def _type_default(crate: _Crate, type_text: str, own: Path) -> str | None:
    """What `Default::default()` yields for a type, as a readable literal."""
    if type_text.startswith("Option<") and type_text.endswith(">"):
        return "None"
    if type_text.startswith("Vec<") and type_text.endswith(">"):
        return "[]"
    if type_text == "String":
        return '""'
    if type_text == "bool":
        return "false"
    if type_text in ("f32", "f64"):
        return "0.0"
    if type_text in _INT_TYPES:
        return "0"
    if type_text in ("Element", "VNode"):
        return "(empty)"
    if type_text.startswith("(") and type_text.endswith(")") and "," in type_text:  # a tuple
        return "(" + ", ".join(_type_default(crate, part.strip(), own) or "Default::default()" for part in type_text[1:-1].split(",")) + ")"
    return _enum_default(crate, type_text, own)


def _field_default(crate: _Crate, name: str, type_text: str, explicit: str | None, bare: bool, form: str, manual: dict[str, str], own: Path) -> str | None:
    if explicit is not None:
        # A crate const stands for its value: `TOOLTIP_DEFAULT_DELAY_MS (300)`.
        value = _const_value(crate, explicit) if re.fullmatch(r"[A-Z][A-Z0-9_]*", explicit) else None
        return f"{explicit} ({value})" if value is not None else explicit
    if form == "inline":
        return _type_default(crate, type_text, own) if bare else None  # no default: a required parameter
    if form == "classic" and name in manual:
        return manual[name]
    return _type_default(crate, type_text, own) or "Default::default()"


def _manual_default(tokens: list[RsToken], struct_name: str) -> dict[str, str]:
    """`field → expression` of a hand-written `impl Default for XProps { fn
    default() -> Self { Self { … } } }`."""
    for index in range(len(tokens) - 3):
        if not (tokens[index].text == "impl" and tokens[index + 1].text == "Default" and tokens[index + 2].text == "for" and tokens[index + 3].text == struct_name):
            continue
        body = _rs_close(tokens, index + 4, "{", "}")
        if body is None:
            return {}
        # `Self { … }` the struct literal sits inside `fn default()`'s own
        # body; `-> Self {` (the return type) is the same two tokens at the
        # impl's depth — so only a `Self {` at depth 2 or deeper counts.
        depth = 0
        for k in range(index + 4, body + 1):
            depth += _rs_depth_step(tokens[k])
            if depth >= 2 and tokens[k].text == "Self" and tokens[k + 1].text == "{":
                close = _rs_close(tokens, k + 1, "{", "}")
                if close is None:
                    return {}
                out: dict[str, str] = {}
                for part in _rs_split(tokens[k + 2 : close]):
                    if len(part) >= 3 and part[1].text == ":":
                        out[part[0].text] = tokens_text(part[2:])
                    elif len(part) == 1 and part[0].kind == "id":
                        out[part[0].text] = part[0].text  # shorthand field init
                return out
    return {}


def _props_before(tokens: list[RsToken], index: int) -> int:
    """Where the attribute / doc-comment run that precedes the item at
    `index` begins (walking back over `#[…]` — which may span lines — and
    doc comments)."""
    k = index - 1
    # The item's own leading keywords (`pub`, `pub(crate)`) sit between the
    # keyword and its attributes.
    if k >= 0 and tokens[k].text in (")", "pub"):
        while k >= 0 and tokens[k].text not in ("pub", "#", ";", "}"):
            k -= 1
        if k >= 0 and tokens[k].text == "pub":
            k -= 1
    while k >= 0:
        if tokens[k].kind == "doc":
            k -= 1
            continue
        if tokens[k].text == "]":
            depth = 0
            while k >= 0:
                if tokens[k].text == "]":
                    depth += 1
                elif tokens[k].text == "[":
                    depth -= 1
                    if depth == 0:
                        break
                k -= 1
            if k > 0 and tokens[k - 1].text == "#":
                k -= 2
                continue
            break
        break
    return k + 1


def _props_struct(crate: _Crate, tokens: list[RsToken], struct_name: str, own: Path, api: RustApi) -> tuple[str, list[_RsField], dict[str, str]] | None:
    """`(form, fields, manual defaults)` of `struct XProps { … }`."""
    located: tuple[Path, list[RsToken]] | None = None
    for index in range(len(tokens) - 2):
        if tokens[index].text == "struct" and tokens[index + 1].text == struct_name and tokens[index + 2].text == "{":
            located = (own, tokens)
            attrs = _rs_attrs(tokens, _props_before(tokens, index), index)
            close = _rs_close(tokens, index + 2, "{", "}")
            if close is None:
                api.problems.append(f"line {tokens[index].line}: `struct {struct_name} {{ … }}` never closes")
                return None
            form = "classic" if any(a and a[0].text == "derive" and any(t.text == "Props" for t in a) for a in attrs) else "define_props"
            fields: list[_RsField] = []
            for part in _rs_split(tokens[index + 3 : close]):
                part_attrs = _rs_attrs(part, 0, len(part))
                k = _after_attrs(part)
                if k < len(part) and part[k].text == "pub":
                    k += 1
                    if k < len(part) and part[k].text == "(":
                        k = (_rs_close(part, k, "(", ")") or k) + 1
                if k + 1 >= len(part) or part[k + 1].text != ":":
                    if part:
                        api.problems.append(f"`{struct_name}`: a field this tool cannot read: `{tokens_text(part)[:40]}`")
                    continue
                explicit, bare = _attr_default(part_attrs)
                fields.append(_RsField(part[k].text, part[k + 2 :], _rs_docs(part, 0, len(part)), explicit, bare))
            return form, fields, _manual_default(tokens, struct_name) if form == "classic" else {}
    if located is None:
        for elsewhere in crate.definitions("struct", struct_name, own):
            found = _props_struct(crate, crate.tokens(elsewhere), struct_name, elsewhere, api)
            if found is not None:
                return found
    return None


def read_rust_component(root: Path, name: str, crate: _Crate | None = None) -> RustApi:
    """The props of the `#[component] pub fn <Name>` of the Rust crate: the
    fields of the props struct it takes, or its own parameters when it
    declares them inline."""
    crate = crate or _Crate(root)
    found = [item for item in rust_components(root).get(name, []) if item.component_attr]
    if not found:
        raise DocError(f"no `#[component] pub fn {name}(` under {dc.RUST_COMPONENTS_SRC}")
    path = found[0].path
    api = RustApi(path, [])
    tokens = crate.tokens(path)
    candidates = [k for k in range(1, len(tokens)) if tokens[k].text == name and tokens[k].kind == "id" and tokens[k - 1].text == "fn"]
    if len(candidates) > 1:  # the same fn name in two modules of one file: keep the `#[component]` one
        candidates = [k for k in candidates if any(a and a[0].text == "component" for a in _rs_attrs(tokens, _props_before(tokens, k - 1), k - 1))]
    if len(candidates) != 1:
        api.problems.append(f"`fn {name}` found {len(candidates)} times — the component cannot be told apart")
        return api
    k = candidates[0] + 1
    if tokens[k].text == "<":
        angle = _rs_close(tokens, k, "<", ">")
        if angle is None:
            api.problems.append(f"line {tokens[k].line}: the generic parameters of `fn {name}` do not close")
            return api
        k = angle + 1
    if tokens[k].text != "(":
        api.problems.append(f"`fn {name}` has no parameter list")
        return api
    close = _rs_close(tokens, k, "(", ")")
    if close is None:
        api.problems.append(f"line {tokens[k].line}: the parameters of `fn {name}` do not close")
        return api
    params = _rs_split(tokens[k + 1 : close])
    fields: list[_RsField]
    form = "inline"
    manual: dict[str, str] = {}
    struct_name = None
    if len(params) == 1 and params[0] and params[0][0].text == "props":
        struct_name = tokens_text(params[0][2 :]) if len(params[0]) > 2 else ""
    if struct_name and struct_name.endswith("Props"):
        located = _props_struct(crate, tokens, struct_name, path, api)
        if located is None:
            api.problems.append(f"`struct {struct_name}` not found in the crate")
            return api
        form, fields, manual = located
    else:
        fields = []
        for param in params:
            explicit, bare = _attr_default(_rs_attrs(param, 0, len(param)))
            k = _after_attrs(param)
            if k < len(param) and param[k].text == "pub":
                k += 1
            if k + 1 >= len(param) or param[k + 1].text != ":":
                api.problems.append(f"line {tokens[candidates[0]].line}: a parameter this tool cannot read: `{tokens_text(param)[:40]}`")
                continue
            fields.append(_RsField(param[k].text, param[k + 2 :], _rs_docs(param, 0, len(param)), explicit, bare))
    for item in fields:
        type_text = tokens_text(item.type_tokens)
        default = _field_default(crate, item.name, type_text, item.default_attr, item.bare_default, form, manual, path)
        api.props.append(RustProp(item.name, type_text, default, first_sentence(item.doc)))
        if not item.doc:
            api.undocumented.append(item.name)
        if default == "Default::default()":
            api.opaque_defaults.append(f"`{item.name}` (`{type_text}`)")
    return api


# ── the block ───────────────────────────────────────────────────────────────


def api_problems(root: Path, vue: VueApi | None, rust_parts: list[tuple[str, RustApi]]) -> list[str]:
    out: list[str] = []
    if vue is not None:
        out += [f"{rel(vue.path, root)}: {problem}" for problem in vue.problems]
    for name, rust in rust_parts:
        out += [f"{rel(rust.path, root)}: `{name}`: {problem}" for problem in rust.problems]
    return out


def render_block(locale: str, vue: VueApi | None, rust_parts: list[tuple[str, RustApi]], problems: list[str]) -> str:
    """The whole API block, markers included, in `locale`'s header words."""
    out: list[str] = [API_START, "## API", ""]
    if vue is not None:
        out += ["### Vue", ""]
        if vue.props:
            out += [f"**{word(locale, 'props')}**", ""]
            out += _table(
                [word(locale, k) for k in ("name", "type", "default", "required")],
                [
                    [
                        code_cell(p.name),
                        code_cell(p.type_text) if p.type_text else NONE_MARK,
                        code_cell(p.default_text) if p.default_text is not None else NONE_MARK,
                        CHECK_MARK if p.required else NONE_MARK,
                    ]
                    for p in vue.props
                ],
            ) + [""]
        if vue.emits:
            out += [f"**{word(locale, 'emits')}**", ""]
            out += _table(
                [word(locale, "event"), word(locale, "payload")],
                [[code_cell(e.name), code_cell(e.payload) if e.payload else NONE_MARK] for e in vue.emits],
            ) + [""]
    if rust_parts:
        out += ["### Rust", ""]
        for index, (name, rust) in enumerate(rust_parts):
            out += [f"**{word(locale, 'props')}** — `{name}`", ""]
            if rust.props:
                out += _table(
                    [word(locale, k) for k in ("prop", "type", "default", "description")],
                    [
                        [
                            code_cell(p.name),
                            code_cell(p.type_text),
                            code_cell(p.default_text) if p.default_text is not None else NONE_MARK,
                            markdown_text(p.description) if p.description else NONE_MARK,
                        ]
                        for p in rust.props
                    ],
                ) + [""]
            if index + 1 < len(rust_parts):
                out += [""]
    for problem in problems:
        out.append(f"<!-- api:unparsed {problem.replace('--', '- -')} -->")
    out.append(API_END)
    return "\n".join(out) + "\n"


def _markers(lines: list[str], path: Path) -> tuple[int, int]:
    start = [i for i, line in enumerate(lines) if line.strip() == API_START]
    end = [i for i, line in enumerate(lines) if line.strip() == API_END]
    if len(start) != 1 or len(end) != 1 or start[0] > end[0]:
        raise DocError(
            "needs exactly one `<!-- api:start -->` line before one `<!-- api:end -->` line (the generated API section lives between them)",
            path,
        )
    return start[0], end[0]


def splice(current: str, block: str, path: Path) -> str:
    """`current` with the API block (markers included) replaced by `block`;
    every byte outside the markers is preserved."""
    lines = current.split("\n")
    start, end = _markers(lines, path)
    eol = "\r" if lines[start].endswith("\r") else ""
    return "\n".join(lines[:start] + [line + eol for line in block.rstrip("\n").split("\n")] + lines[end + 1 :])


# ── commands ────────────────────────────────────────────────────────────────


def generate(root: Path, files: list[Path] | None = None, *, check_only: bool = False) -> int:
    site = load_site(root)
    barrel = barrel_exports(root)
    pages = dc.load_pages(root, site)
    slugs = sorted(pages[site.default])
    if files:
        wanted = set()
        for path in files:
            slug = dc.component_slug(path, root)
            if slug is None:
                print(f"error: {rel(path, root)} is not a component page (`docs/<locale>/components/<slug>.md`)")
                return 2
            wanted.add(slug)
        slugs = [slug for slug in slugs if slug in wanted]
    crate = _Crate(root)
    errors: list[str] = []
    notes: list[str] = []
    written = stale = 0
    for slug in slugs:
        page = pages[site.default][slug]
        fm = page.fm
        vue: VueApi | None = None
        rust_parts: list[tuple[str, RustApi]] = []
        vue_name = fm.get("vue")
        if vue_name is not None:
            export = (barrel.get(vue_name) or [None])[0]
            source = export.source_path(root) if export else None
            if export is None or source is None:
                errors.append(f"{rel(page.path, root)}: `component.vue` is `{vue_name}`: no barrel export with a resolvable source file")
            else:
                try:
                    vue = read_vue_component(source.read_text(encoding="utf-8"), source, export.local)
                    # A directory-style module (`foo/index.ts`) usually only
                    # re-exports; the component is declared beside it. When the
                    # entry yields a bare "no defineComponent" problem, follow
                    # the entry's own re-exports for the same local name.
                    if vue.problems and vue.problems == ["the module has no `defineComponent({ … })` call"]:
                        for follow in _follow_reexports(root, source, export.local):
                            try:
                                candidate = read_vue_component(follow.read_text(encoding="utf-8"), follow, export.local)
                            except OSError:
                                continue
                            if not candidate.problems:
                                vue = candidate
                                break
                except OSError as exc:
                    errors.append(f"{rel(page.path, root)}: cannot read {rel(source, root)}: {exc}")
        for part in [fm.get("rust")] + list(fm.get("rust_parts") or []):
            if part is None:
                continue
            try:
                api = read_rust_component(root, part, crate)
            except DocError as exc:
                errors.append(f"{rel(page.path, root)}: {exc.message}")
                continue
            if api.undocumented:
                notes.append(f"note: {rel(api.path, root)}: `{part}` fields without a doc comment ({len(api.undocumented)}): {', '.join(api.undocumented)}")
            if api.opaque_defaults:
                notes.append(f"note: {rel(api.path, root)}: `{part}` defaults shown as Default::default(): {', '.join(api.opaque_defaults)}")
            rust_parts.append((part, api))
        problems = api_problems(root, vue, rust_parts)
        errors.extend(problems)  # an unreadable shape is written AND reported: never a silently shorter table
        for source in ([vue] if vue is not None else []) + [rust for _name, rust in rust_parts]:
            notes.extend(f"note: {rel(source.path, root)}: {note}" for note in getattr(source, "notes", []))
        for locale in site.languages:
            target = pages[locale].get(slug)
            if target is None:
                continue
            try:
                text = target.path.read_text(encoding="utf-8")
                new_text = splice(text, render_block(locale, vue, rust_parts, problems), target.path)
            except (OSError, DocError) as exc:
                errors.append(f"{rel(target.path, root)}: {getattr(exc, 'message', str(exc))}")
                continue
            if new_text != text:
                if check_only:
                    errors.append(f"{rel(target.path, root)}: the API section is stale — run `python3 scripts/component_api.py generate`")
                    stale += 1
                else:
                    target.path.write_text(new_text, encoding="utf-8")
                    written += 1
    for line in errors:
        print(f"error: {line}")
    for line in notes:
        print(line)
    if errors:
        print(f"component_api: {'check' if check_only else 'generate'} FAILED — {len(errors)} error(s)")
        return 1
    print(
        f"component_api: {'check OK' if check_only else 'generate OK'} — {len(slugs)} page(s) in {site.default}, "
        f"{written} block(s) rewritten, {stale} stale"
    )
    return 0


def _follow_reexports(root: Path, entry: Path, local: str) -> list[Path]:
    """Files an entry module re-exports `local` (or `*`) from, in source order.

    Only used when the entry itself declares no component: a `foo/index.ts`
    that says `export { X } from "./X"` leaves the actual `defineComponent`
    call one hop away."""
    try:
        text = entry.read_text(encoding="utf-8")
    except OSError:
        return []
    out: list[Path] = []
    for match in re.finditer(r'export\s*(?:\*|\{[^}]*\})\s*from\s*"(\./[^"]+)"', text):
        spec = match.group(1)
        base = entry.parent / spec
        for candidate in (base, *(base.with_suffix(ext) for ext in (".ts", ".tsx"))):
            if candidate.is_file() and candidate not in out:
                out.append(candidate)
        if (base / "index.ts").is_file() and (base / "index.ts") not in out:
            out.append(base / "index.ts")
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate and check the API section of the component pages")
    parser.add_argument("command", choices=("generate", "check"))
    parser.add_argument("--files", nargs="*", type=Path, default=None, help="only these pages (every language's copy of each)")
    parser.add_argument("--root", type=Path, default=dc.repo_root(), help=argparse.SUPPRESS)
    args = parser.parse_args(argv)
    try:
        return generate(args.root, args.files, check_only=args.command == "check")
    except DocError as exc:
        print(f"error: {exc}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
