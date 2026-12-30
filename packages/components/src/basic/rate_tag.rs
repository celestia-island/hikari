// packages/components/src/basic/rate_tag.rs
// RateTag — mirror of the canonical Vue `HkRateTag`: a transfer-rate
// readout as a segmented line - the bright `formatBytes` value (IEC byte
// scale, tabular-nums) followed by the muted "/s" unit pair.
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkRateTag.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by `tests/vue_mirror_drift_tests.rs`),
// compiled with `no_hash` so every `.hk-rate-tag*` class name is literal
// and identical in both forms. The DOM contract mirrors the Vue render
// output one-to-one:
//
//   span.hk-rate-tag
//     span.hk-rate-tag__value                     (the formatBytes figure)
//     span.hk-rate-tag__sep                       (the "/")
//     span.hk-rate-tag__unit                      (the "s")
//
// SHELL-LESS by design (same as Vue): no padding, background or radius -
// the wrapping chip owns the shell.
//
// Value contract: non-finite (NaN / ±Infinity) or negative input renders
// the deterministic "0 B" value; sub-one-byte rates floor the same way
// ("0.5 B/s" reads "0 B") - the shared formatBytes contract, not a local
// clamp.
//
// The byte figure is THE canonical formatter of the family
// (`attachment_strip_format_bytes`): bit-exact `js_to_fixed_1` mantissa
// scaling, so the Rust figure matches the Vue `toFixed(1)` output
// probe-for-probe (the 1177.6/1024 -> "1.1" class of cases included).

use crate::display::attachment_strip::attachment_strip_format_bytes;
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct RateTagComponent;

/// The Rust half of the Vue props surface: `bytesPerSecond` (Number,
/// required) and nothing else - the parity gate reads this struct against
/// the Vue props literal.
#[derive(Props, Clone, PartialEq)]
pub struct RateTagProps {
    /// Bytes per second; non-finite / negative renders the deterministic
    /// "0 B" value.
    pub bytes_per_second: f64,
}

#[component]
pub fn RateTag(props: RateTagProps) -> Element {
    let value = attachment_strip_format_bytes(props.bytes_per_second);

    rsx! {
        span { class: "hk-rate-tag",
            span { class: "hk-rate-tag__value", "{value}" }
            span { class: "hk-rate-tag__sep", "/" }
            span { class: "hk-rate-tag__unit", "s" }
        }
    }
}

impl StyledComponent for RateTagComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (`no_hash` keeps the
        // `.hk-rate-tag*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkRateTag.scss", no_hash }
            .0
    }

    fn name() -> &'static str {
        "rate-tag"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rate_tag_component_has_a_name_and_styles() {
        assert_eq!(RateTagComponent::name(), "rate-tag");
        let styles = RateTagComponent::styles();
        assert!(styles.contains(".hk-rate-tag"));
        assert!(styles.contains("tabular-nums"));
        // SHELL-LESS: no padding/background/radius DECLARATIONS on the root
        // rule (the sheet's provenance comment mentions the words - assert
        // on declarations, not words).
        assert!(!styles.contains("padding:"));
        assert!(!styles.contains("background:"));
        assert!(!styles.contains("border-radius:"));
    }

    /// The text content of the FIRST element carrying `class_marker`:
    /// everything after its open tag's `>` up to the next `<`. The mut lane
    /// delta2 probe showed bare `contains("/")` / `contains("s")` needles
    /// are vacuous - `</span>` contains `/` and `span` contains `s` - so the
    /// sep/unit TEXT contract must be read out of the tag body, not matched
    /// against the whole document.
    fn segment_text<'a>(html: &'a str, class_marker: &str) -> &'a str {
        let at = html
            .find(class_marker)
            .unwrap_or_else(|| panic!("missing {class_marker}: {html}"));
        let rest = &html[at..];
        let open = rest
            .find('>')
            .unwrap_or_else(|| panic!("no '>' after {class_marker}: {html}"));
        let body = &rest[open + 1..];
        let close = body
            .find('<')
            .unwrap_or_else(|| panic!("no '<' after {class_marker}: {html}"));
        &body[..close]
    }

    #[test]
    fn rate_tag_renders_the_vue_shell() {
        // The DOM contract, one-to-one with the Vue render output: the
        // three-segment shell whose segments CARRY the readout contract -
        // the value text, the "/" separator and the "s" unit.
        let html = RateTag(RateTagProps {
            bytes_per_second: 1024.0 * 1024.0 * 1.2,
        })
        .render_to_html();
        for needle in [
            "hk-rate-tag",
            "hk-rate-tag__value",
            "hk-rate-tag__sep",
            "hk-rate-tag__unit",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert_eq!(segment_text(&html, "hk-rate-tag__value"), "1.2 MiB");
        assert_eq!(segment_text(&html, "hk-rate-tag__sep"), "/");
        assert_eq!(segment_text(&html, "hk-rate-tag__unit"), "s");
    }

    #[test]
    fn value_segment_uses_the_shared_canonical_formatter() {
        // The IEC ladder, probed against the Vue figures.
        assert_eq!(attachment_strip_format_bytes(0.0), "0 B");
        assert_eq!(attachment_strip_format_bytes(-4.0), "0 B");
        assert_eq!(attachment_strip_format_bytes(512.0), "512 B");
        assert_eq!(attachment_strip_format_bytes(1536.0), "1.5 KiB");
        assert_eq!(attachment_strip_format_bytes(1177.6), "1.1 KiB");
        assert_eq!(
            attachment_strip_format_bytes(1024.0 * 1024.0 * 1.2),
            "1.2 MiB"
        );
        assert_eq!(
            attachment_strip_format_bytes(1024.0 * 1024.0 * 1024.0 * 3.0),
            "3.0 GiB"
        );
    }
}
