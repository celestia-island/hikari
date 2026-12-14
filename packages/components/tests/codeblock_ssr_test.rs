//! SSR contract for the Rust code-highlight card.
//!
//! lagrange renders its own `hi-code-highlight*` markup because the component
//! once emitted the code as an ATTRIBUTE (`code="…"`) instead of text, leaving
//! an empty `<code>` with only the gutter visible. These tests pin what the
//! documented SSR path (`VNode::render_to_html`) actually produces, so the
//! consumer can call the component instead of hand-writing the markup.

use hikari_components::basic::IconButtonSize;
use hikari_components::prelude::*;
use hikari_components::production::{CodeHighlight, CodeHighlightComponent, CodeHighlightProps};

fn render(node: Element) -> String {
    node.render_to_html()
}

fn card() -> String {
    render(CodeHighlight(CodeHighlightProps {
        language: "rust".to_string(),
        code: "fn main() {\n    println!(\"hi\");\n}".to_string(),
        ..Default::default()
    }))
}

/// The bodies of every rule whose selector is exactly `selector` in COMPILED
/// CSS (the card's sheet is the vendored `HkCodeHighlight.scss` mirror, so the
/// assertions read what the compiler emits, not the SCSS source). A selector
/// matches when nothing but whitespace sits between it and the rule's `{`;
/// anything else between them (a comma, another selector) means a different
/// rule, which keeps `.hk-code-highlight` from also matching
/// `.hk-code-highlight-header`.
fn compiled_rule_bodies<'a>(css: &'a str, selector: &str) -> Vec<&'a str> {
    let mut out = Vec::new();
    let mut search = 0usize;
    while let Some(found) = css[search..].find(selector) {
        let start = search + found;
        let after = &css[start + selector.len()..];
        search = start + selector.len();
        let Some(open) = after.find('{') else {
            continue;
        };
        if !after[..open].trim().is_empty() {
            continue;
        }
        let body = &after[open + 1..];
        let Some(close) = body.find('}') else {
            continue;
        };
        out.push(&body[..close]);
    }
    out
}

/// The `--code-syntax-*` declarations of a CSS fragment, name → value.
/// Comparing DECLARATIONS rather than bytes is what survives the compiler: the
/// sheet is compiled, so whitespace differs from the SCSS source while the
/// token values are the contract.
fn token_set(css: &str) -> std::collections::BTreeMap<String, String> {
    let mut out = std::collections::BTreeMap::new();
    let mut rest = css;
    while let Some(found) = rest.find("--code-syntax-") {
        rest = &rest[found..];
        let Some(colon) = rest.find(':') else { break };
        let name = rest[..colon].trim().to_string();
        let tail = &rest[colon + 1..];
        let end = tail.find(';').unwrap_or(tail.len());
        out.insert(name, tail[..end].trim().to_string());
        rest = &tail[end..];
    }
    out
}

/// MUT: emitting the source as an attribute instead of a text child never
/// passes — the text assertions here catch it (the empty-`<code>` defect).
#[test]
fn the_source_renders_as_text_not_an_attribute() {
    let html = card();
    // The source must sit BETWEEN the tags. "present somewhere" is not enough:
    // a bare identifier child renders as `<code code_text="…">` (an ATTRIBUTE
    // with an empty element), which passed a naive `contains` check — the
    // first version of this pin did exactly that and let the mutation through.
    let open = html
        .find("<code")
        .unwrap_or_else(|| panic!("no <code>: {html}"));
    let body_start = html[open..]
        .find('>')
        .map(|i| open + i + 1)
        .unwrap_or_else(|| panic!("unterminated <code>: {html}"));
    let body = &html[body_start..];
    assert!(
        body.starts_with("fn main()"),
        "source is not the <code> element's text: {body}"
    );
    // …and no `code*` attribute carries it instead.
    let tag = &html[open..body_start];
    assert!(
        !tag.contains("fn main"),
        "source smuggled into the <code> tag's attributes: {tag}"
    );
    // The element that carries it is the <code> inside <pre>.
    assert!(html.contains("<pre"), "no <pre>: {html}");
    assert!(html.contains("<code"), "no <code>: {html}");
}

/// The gutter, the header token and the language class are all present, so a
/// host that swaps to this component keeps the shape its CSS targets.
#[test]
fn the_card_renders_its_header_gutter_and_language_hooks() {
    let html = card();
    for needle in [
        "hk-code-highlight",
        "hk-code-highlight-header",
        "hk-code-highlight-language",
        "hk-code-highlight-content",
        "hk-code-highlight-line-numbers",
        "hk-code-highlight-code",
        "language-rust",
    ] {
        assert!(html.contains(needle), "missing {needle}: {html}");
    }
    // `card()`'s source is three lines ("fn main() {", the println, "}"), so
    // the gutter carries three cells — the count the assertion below pins.
    assert_eq!(
        html.matches("hk-code-highlight-line-number\"").count(),
        3,
        "gutter cells: {html}"
    );
}

/// The header slots a consumer needs (`label`, `label_extra`, `actions`,
/// `copy_as_icon`) render through the SSR path too — the reason lagrange had
/// to hand-write the header in the first place.
#[test]
fn the_header_slots_render_through_ssr() {
    let html = render(CodeHighlight(CodeHighlightProps {
        language: "mermaid".to_string(),
        label: Some("flowchart.mmd".to_string()),
        code: "graph TD; A-->B".to_string(),
        copy_as_icon: true,
        ..Default::default()
    }));
    assert!(
        html.contains("flowchart.mmd"),
        "custom label missing: {html}"
    );
    assert!(
        html.contains("hk-code-highlight-actions"),
        "actions cluster missing: {html}"
    );
    // The icon copy form is the family's IconButton, not a text button.
    assert!(
        html.contains("hk-icon-button"),
        "icon copy button missing: {html}"
    );
}

/// The icon face's SIZE is a host choice: the default stays the compact
/// 28px form (every existing embedding keeps its geometry byte-for-byte),
/// and a host whose neighbours render 32px corner controls (the docs code
/// cards beside the diagram cards' 32px ghost buttons) opts into S32 so the
/// two read as one family.
///
/// MUT: hard-coding S28 in the branch (ignoring the prop) turns the S32
/// assertion red; defaulting to S32 turns the default assertion red.
#[test]
fn the_copy_icon_size_follows_the_host() {
    let default = render(CodeHighlight(CodeHighlightProps {
        language: "toml".to_string(),
        code: "rustls = 1".to_string(),
        copy_as_icon: true,
        ..Default::default()
    }));
    assert!(
        default.contains("hk-icon-button-28"),
        "default icon size must stay compact 28: {default}"
    );
    assert!(
        !default.contains("hk-icon-button-32"),
        "default must not leak the 32px form: {default}"
    );

    let large = render(CodeHighlight(CodeHighlightProps {
        language: "toml".to_string(),
        code: "rustls = 1".to_string(),
        copy_as_icon: true,
        copy_icon_size: IconButtonSize::S32,
        ..Default::default()
    }));
    assert!(
        large.contains("hk-icon-button-32") && large.contains("hk-icon-button-ghost"),
        "explicit 32px icon size missing: {large}"
    );
    assert!(
        !large.contains("hk-icon-button-28"),
        "explicit 32px must not keep the 28px class: {large}"
    );
}

/// A host with its own highlighter keeps ITS spans: pre-highlighted markup
/// wins over the plain-text path, and the card still owns the chrome.
///
/// MUT: preferring `code` over `code_html` never passes — dropping the branch
/// renders the raw source and loses every token span, which this catches.
#[test]
fn pre_highlighted_markup_wins_over_plain_text() {
    let html = render(CodeHighlight(CodeHighlightProps {
        language: "rust".to_string(),
        code: "fn main() {}".to_string(),
        code_html: Some(
            "<span class=\"tok-kw\">fn</span> <span class=\"tok-fn\">main</span>".to_string(),
        ),
        copy_as_icon: true,
        ..Default::default()
    }));
    assert!(html.contains("tok-kw"), "highlight spans dropped: {html}");
    assert!(html.contains("tok-fn"), "highlight spans dropped: {html}");
    // The card's own chrome is still there.
    assert!(
        html.contains("hk-code-highlight-header"),
        "chrome lost: {html}"
    );
    assert!(
        html.contains("hk-code-highlight-line-numbers"),
        "gutter lost: {html}"
    );
}

/// Embedded source panes suppress the WHOLE header and frame through component
/// props, not host CSS overrides. MUT:embedded-code-chrome — removing either
/// conditional never passes: the header (including a supplied host action and
/// the default-enabled copy control) returns, or data-framed stays true. The
/// two-sided pin proves those actions reappear with show_header=true while the
/// highlighted body and gutter remain intact in both modes.
#[test]
fn embedded_mode_omits_the_header_and_frame_but_keeps_the_code() {
    let html = render(CodeHighlight(CodeHighlightProps {
        language: "mermaid".to_string(),
        code: "graph TD\nA-->B".to_string(),
        code_html: Some("<span class=\"tok-kw\">graph</span> TD".to_string()),
        actions: Some(tairitsu_macros::rsx! {
            button { class: "host-pane-switch", "Preview" }
        }),
        show_header: false,
        framed: false,
        copyable: true,
        ..Default::default()
    }));
    for absent in [
        "hk-code-highlight-header",
        "hk-code-highlight-language",
        "hk-code-highlight-actions",
        "hk-code-highlight-copy",
        "host-pane-switch",
    ] {
        assert!(!html.contains(absent), "unexpected {absent}: {html}");
    }
    assert!(html.contains("data-framed=\"false\""), "frame flag: {html}");
    assert!(html.contains("hk-code-highlight-code"), "code body: {html}");
    assert!(
        html.contains("hk-code-highlight-line-numbers"),
        "gutter: {html}"
    );
    assert!(html.contains("tok-kw"), "highlight body: {html}");

    let standalone = render(CodeHighlight(CodeHighlightProps {
        language: "mermaid".to_string(),
        code: "graph TD\nA-->B".to_string(),
        code_html: Some("<span class=\"tok-kw\">graph</span> TD".to_string()),
        actions: Some(tairitsu_macros::rsx! {
            button { class: "host-pane-switch", "Preview" }
        }),
        show_header: true,
        copyable: true,
        ..Default::default()
    }));
    assert!(
        standalone.contains("data-framed=\"true\""),
        "default frame: {standalone}"
    );
    assert!(
        standalone.contains("hk-code-highlight-header"),
        "default header: {standalone}"
    );
    assert!(
        standalone.contains("host-pane-switch"),
        "host action: {standalone}"
    );
    assert!(
        standalone.contains("hk-code-highlight-copy"),
        "copy control: {standalone}"
    );
}

/// `wrap` is opt-in on both halves: the default card keeps every line on one
/// visual line inside the code column, which scrolls horizontally (the sheet
/// hides the platform bar, the scrolling stays), and the flag lands the
/// modifier class the sheet scopes its soft-wrap rule under.
///
/// MUT:wrap-class-rust — dropping the `add_if_raw` call in the Rust render reds
/// the wrapped arm by name; emitting the class unconditionally reds the
/// default arm (the two arms are what make the flag, not the class, the
/// subject).
#[test]
fn wrap_soft_wraps_long_lines_only_when_asked() {
    // A one-line install command: the shape the first consumer renders, and
    // the reason the flag exists at all.
    let long = "iwr -useb https://example.com/install.ps1 | iex".to_string();
    let plain = render(CodeHighlight(CodeHighlightProps {
        language: "powershell".to_string(),
        code: long.clone(),
        ..Default::default()
    }));
    assert!(
        !plain.contains("hk-code-highlight-wrap"),
        "wrap must stay off by default: {plain}"
    );

    let wrapped = render(CodeHighlight(CodeHighlightProps {
        language: "powershell".to_string(),
        code: long,
        wrap: true,
        ..Default::default()
    }));
    assert!(
        wrapped.contains("hk-code-highlight-wrap"),
        "the wrap modifier class is missing: {wrapped}"
    );
    // The modifier sits on the card ROOT, right after the base class — the
    // element the sheet's `.hk-code-highlight-wrap` rule scopes from.
    assert!(
        wrapped.contains("class=\"hk-code-highlight hk-code-highlight-wrap"),
        "the modifier must ride the card root: {wrapped}"
    );
}

/// `max_height` caps the content box with an inline `max-height` and NOTHING
/// else: the box's vertical scroller and its hidden native bar belong to the
/// sheet (`.hk-code-highlight-content`), because the native-scrollbar
/// contract scans sheet SOURCE and can never see an inline style. The inline
/// `overflow-y: auto` this replaced shipped a platform scrollbar on every
/// host that set the cap — exactly the invariant the contract exists for.
///
/// MUT:content-overflow-inline-rust — restoring `overflow-y: auto` to the
/// inline style reds the SECOND assertion (`!flat_html.contains("overflow-y")`)
/// and leaves the cap assertion above green, because `max-height` is still
/// written. Deleting the pair from the sheet reds the declaration assertions
/// below (and the Vue native-scrollbar contract with them).
#[test]
fn max_height_caps_the_content_box_without_an_inline_scroller() {
    let html = render(CodeHighlight(CodeHighlightProps {
        language: "rust".to_string(),
        code: "fn main() {}".to_string(),
        max_height: Some("12rem".to_string()),
        ..Default::default()
    }));
    // The SSR style attribute is emitted COMPACTED (`max-height:12rem`, no
    // space after the colon and no trailing semicolon), so compare with the
    // whitespace removed rather than against the formatted string.
    let flat_html = html.replace(' ', "");
    assert!(
        flat_html.contains("max-height:12rem"),
        "the cap must still ride the content box: {html}"
    );
    assert!(
        !flat_html.contains("overflow-y"),
        "the vertical scroller belongs to the sheet, not to an inline style: {html}"
    );

    // The sheet's half: the content box declares the scroller and suppresses
    // the native bar, so a host that sets the cap still paints no platform
    // bar — on this half OR on the Vue one (one canonical sheet).
    let sheet = CodeHighlightComponent::styles();
    let bodies = compiled_rule_bodies(sheet, ".hk-code-highlight-content");
    assert!(
        !bodies.is_empty(),
        "the sheet carries no .hk-code-highlight-content rule: {sheet}"
    );
    let flat = bodies[0].replace(' ', "");
    assert!(
        flat.contains("overflow-y:auto"),
        "the content box's vertical scroller must come from the sheet: {}",
        bodies[0]
    );
    assert!(
        flat.contains("scrollbar-width:none"),
        "the content box must hide the native bar: {}",
        bodies[0]
    );
    let webkit = compiled_rule_bodies(sheet, ".hk-code-highlight-content::-webkit-scrollbar");
    assert!(
        !webkit.is_empty() && webkit[0].replace(' ', "").contains("display:none"),
        "the webkit half of the suppression pair must ship: {sheet}"
    );
}

/// Every palette the page documents must actually reach the DOM as its own
/// `data-palette` value. The historical SSR file never pinned this, so a
/// palette could have been dropped (or two palettes collapsed onto one
/// attribute) with every other test green — the docs page names all six and a
/// reader whose `palette` choice silently renders another set has no way to
/// tell.
///
/// MUT: dropping a palette, re-pointing one arm at another palette's value, or
/// making `data_attr` ignore its receiver reds this by the palette's name.
#[test]
fn every_palette_publishes_its_own_data_attribute() {
    use hikari_components::production::CodePalette;

    let cases = [
        (CodePalette::TokyoNight, "tokyonight"),
        (CodePalette::Catppuccin, "catppuccin"),
        (CodePalette::Gruvbox, "gruvbox"),
        (CodePalette::Nord, "nord"),
        (CodePalette::OneDark, "onedark"),
        (CodePalette::GithubLight, "github-light"),
    ];
    let mut seen: Vec<&str> = Vec::new();
    for (palette, expected) in cases {
        let html = render(CodeHighlight(CodeHighlightProps {
            language: "rust".to_string(),
            code: "fn main() {}".to_string(),
            palette: palette.clone(),
            ..Default::default()
        }));
        assert!(
            html.contains(&format!("data-palette=\"{expected}\"")),
            "palette {expected} did not reach the DOM: {html}"
        );
        // …and the CSS variable set the attribute selects ships with the card,
        // value for value: `CodePalette::css_vars()` is public API that
        // documents itself as the definition of that set, while the card paints
        // from its own sheet. Two copies of one token table drift silently — a
        // host emitting `css_vars()` would then style a card whose own sheet
        // says something else — so the pair is pinned together here. The
        // comparison is on the DECLARATIONS, not on bytes: the sheet is
        // compiled (the vendored `HkCodeHighlight.scss` mirror), and the
        // compiler normalises whitespace and unquotes attribute selectors, so
        // a byte comparison would red on formatting while saying nothing about
        // the token values.
        // MUT:palette-token-drift — re-pointing an arm of `css_vars()` at
        // another palette's set reds the equality below by that palette's name.
        let sheet = CodeHighlightComponent::styles();
        let selector = format!(".hk-code-highlight[data-palette={expected}]");
        let bodies = compiled_rule_bodies(sheet, &selector);
        assert!(
            !bodies.is_empty(),
            "the sheet carries no token set for {selector}: {sheet}"
        );
        let vars = palette.css_vars().trim();
        let scoped = format!(".hk-code-highlight[data-palette=\"{expected}\"]");
        assert!(
            vars.starts_with(&scoped),
            "CodePalette::css_vars() answers with another palette's set: {selector}"
        );
        let api_tokens = token_set(vars);
        assert_eq!(
            api_tokens.len(),
            12,
            "the {expected} set publishes twelve --code-syntax tokens"
        );
        for body in bodies {
            assert_eq!(
                token_set(body),
                api_tokens,
                "CodePalette::css_vars() and the card's sheet disagree for {selector}"
            );
        }
        seen.push(expected);
    }
    assert_eq!(seen.len(), 6, "the page documents six palettes");
    // The default is TokyoNight, and it is the value the docs page quotes.
    let default_html = render(CodeHighlight(CodeHighlightProps {
        language: "rust".to_string(),
        code: "fn main() {}".to_string(),
        ..Default::default()
    }));
    assert!(
        default_html.contains("data-palette=\"tokyonight\""),
        "the default palette is not tokyonight: {default_html}"
    );
}
/// The card's sheet is registered into every `register_all()` host's bundle,
/// so every rule in it is document-wide CSS. Both highlighting vocabularies
/// (Prism `.token-*` and syntect `.comment`/`.string`/`.keyword`/…) use BARE
/// class names, and the historical sheet emitted 52 un-namespaced selector
/// items plus a `:root` token block — a host that never rendered a card still
/// got rules painting its own `.label`, `.tag` and `.number` elements with the
/// code card's token colours, and a document-wide `--code-syntax-*` override.
/// MUT:sheet-scoping-root — a host that never renders a card gains no rules.
///
/// The sheet's selector lists span SEVERAL LINES (a Prism/syntect group names
/// four or five selectors before its `{`). A line-based reader sees only the
/// LAST line of each such group — measured on this sheet: 36 selector items
/// parsed, 37 invisible — so un-scoping `.token-prolog` (the second line of
/// the `.token-comment` group) survived a line-based version of this guard.
/// This walks BRACES and collects the whole pre-`{` preamble, so a selector
/// is judged no matter how many lines it is spelled across.
///
/// MUT:sheet-scoping — un-scoping any single selector, including one that sits
/// on a continuation line, reds this by that selector's own name; restoring the
/// `:root` block reds it too.
fn sheet_selector_items(sheet: &str) -> Vec<String> {
    // Strip block comments first: their prose contains ':' and words that
    // would otherwise be read as part of a selector.
    let mut code = String::with_capacity(sheet.len());
    let bytes = sheet.as_bytes();
    let mut idx = 0usize;
    while idx < bytes.len() {
        if bytes[idx] == b'/' && idx + 1 < bytes.len() && bytes[idx + 1] == b'*' {
            idx += 2;
            while idx + 1 < bytes.len() && !(bytes[idx] == b'*' && bytes[idx + 1] == b'/') {
                idx += 1;
            }
            idx += 2;
            continue;
        }
        code.push(bytes[idx] as char);
        idx += 1;
    }

    let mut items: Vec<String> = Vec::new();
    let mut preamble = String::new();
    let mut depth = 0usize;
    for ch in code.chars() {
        match ch {
            '{' => {
                for part in preamble.split(',') {
                    let part = part.trim();
                    // At-rule preludes (`@media (max-width: 600px)`, `@supports`)
                    // are not selectors: they never paint anything themselves,
                    // and the rules INSIDE them are collected by this same arm
                    // after the at-rule's own `{`. Without this skip a correct
                    // scoped edit wrapped in `@media` would red here and blame
                    // the at-rule.
                    // MUT:at-rule-probe — a scoped rule inside `@media` stays green;
                    // MUT:at-rule-inner-unscoped — an unscoped rule inside it still reds.
                    if part.is_empty() || part.starts_with('@') {
                        continue;
                    }
                    items.push(part.to_string());
                }
                preamble.clear();
                depth += 1;
            }
            '}' => {
                preamble.clear();
                depth = depth.saturating_sub(1);
            }
            // A declaration ends at ';': anything accumulated there is a
            // property value, never a selector. At rules (`@media`) keep their
            // own preamble, which is why the brace arm above is what collects.
            // MUT:semi-arm — `the_walker_clears_its_preamble_at_a_semicolon_semicolon_terminated_at_rule`
            // deletes this arm and reds: the `@import` prelude would otherwise
            // swallow the next selector.
            ';' => preamble.clear(),
            _ => {
                // Nested declarations: once inside a rule, only a nested
                // block's own preamble matters, and it starts after the last
                // '}' or '{', which the two arms above already reset.
                let _ = depth;
                preamble.push(ch);
            }
        }
    }
    items
}

/// The `';'` arm of the walker, held by a fixture the shipped sheet cannot
/// express: the card's own sheet has no `;`-terminated at-rule, so deleting
/// the arm leaves THIS sheet's 73 items byte-identical (measured) and no
/// production assertion could notice.
///
/// With the arm, `@import url("x.css");` contributes no item and the `;` resets
/// the preamble, so the next selector is read on its own. Without it the
/// at-rule's prelude stays in the buffer and the `@` skip swallows the
/// selector that follows — the walker silently loses a rule, which is the
/// failure direction that hides an unscoped selector instead of reporting one.
///
/// MUT:semi-arm — delete `';' => preamble.clear()` and this reds on the
/// missing `.label` item.
#[test]
fn the_walker_clears_its_preamble_at_a_semicolon_semicolon_terminated_at_rule() {
    let fixture =
        "@import url(\"x.css\");\n.label { color: red }\n.hk-code-highlight .ok { color: blue }\n";
    assert_eq!(
        sheet_selector_items(fixture),
        vec![".label".to_string(), ".hk-code-highlight .ok".to_string()],
        "a ';'-terminated at-rule must emit no item and must not swallow the next selector"
    );
}

#[test]
fn the_registered_sheet_paints_only_inside_the_card() {
    let sheet = CodeHighlightComponent::styles();
    let items = sheet_selector_items(sheet);

    // Known-positive floor: the walk must see the entire sheet, not a corner of
    // it. comment-gate-ok: measured count of the shipped sheet; the floor below only bounds it from below (>= 70)
    // The sheet carries 73 items today (52 un-namespaced ones + `:root` before
    // the scoping change; one dead rule has since been removed).
    assert!(
        items.len() >= 70,
        "the selector walk found only {} items — the brace walk is broken, so an empty result would \
         prove nothing (the sheet carries 73, measured)",
        items.len()
    );

    let unscoped: Vec<&str> = items
        .iter()
        .filter(|item| !item.starts_with(".hk-code-highlight"))
        .map(|item| item.as_str())
        .collect();
    assert!(
        unscoped.is_empty(),
        "the registered sheet contains selectors that paint outside the card: {unscoped:?}"
    );

    // The default token set lives on the card root, never on `:root`.
    // MUT:sheet-scoping-root — restoring the `:root` block reds the assert below.
    assert!(
        !sheet.contains(":root"),
        "the sheet still declares document-wide custom properties on :root"
    );
    // …and the default (TokyoNight) set sits on a `.hk-code-highlight` rule
    // itself. The card root declares the twelve tokens, so a host that renders
    // no card inherits none of them, and a card with no `data-palette` value
    // still paints readable tokens. The compiled sheet carries several
    // `.hk-code-highlight` rules, so the pin is the one that carries the token
    // block, not the first rule the walk meets.
    // MUT:sheet-default-token-root — moving the default block onto another
    // selector (or deleting it) reds the two asserts below.
    let root_with_tokens = compiled_rule_bodies(sheet, ".hk-code-highlight")
        .into_iter()
        .find(|body| body.contains("--code-syntax-comment:"))
        .unwrap_or_else(|| {
            panic!("no .hk-code-highlight rule declares the default token set: {sheet}")
        });
    let default_tokens = token_set(root_with_tokens);
    assert_eq!(
        default_tokens.len(),
        12,
        "the default set on the card root publishes twelve tokens: {default_tokens:?}"
    );
    assert_eq!(
        default_tokens
            .get("--code-syntax-comment")
            .map(String::as_str),
        Some("#565f89"),
        "the root's default set is the TokyoNight one: {default_tokens:?}"
    );
    assert!(
        sheet.matches(".hk-code-highlight").count() > 40,
        "the sheet lost its scoped rules (found {} mentions)",
        sheet.matches(".hk-code-highlight").count()
    );
}
