// hi-components/src/basic/input.rs
// Input — mirror of the canonical Vue `HkInput`: the shared form-field shell
// (caption + box + affixes + message line) every text-ish control draws.
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkInput.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by
// `tests/vue_mirror_drift_tests.rs`), compiled with `no_hash` so the
// `.hk-input*` class names are literal and identical in both forms. The DOM
// contract below mirrors the Vue render output:
//
//   div.hk-input-wrapper
//     label.hk-input-label [for=id]                  (label && !hideLabel)
//       {label} span.hk-input-required (*)           (required)
//     div.hk-input-box .hk-input-box-{size}
//         [.hk-input-box-error] [.hk-input-box-disabled] [.hk-input-box-number]
//         [data-autogrow] [data-number-steppers] [data-align=start|end]
//       span.hk-input-affix.hk-input-prefix           (prefix slot; else prefixIcon)
//       input.hk-input-element
//         or, for `type="textarea"`,
//         textarea.hk-input-element.hk-input-textarea
//             [.hk-input-textarea-autogrow]
//       span.hk-input-affix.hk-input-suffix           (suffix slot; else suffixIcon)
//     p.hk-input-error-msg                            (error wins)
//     p.hk-input-hint                                 (else hint)
//
// Vue prop mapping: `modelValue` → [`InputProps::model_value`], `type` →
// [`InputProps::input_type`] (the name the crate's live call sites already
// use), `size` → [`InputSize`] (`sm`/`md`/`lg`), `variant` → [`InputVariant`],
// `align` → [`InputAlign`] (the `data-align` token), `submitOnEnter` →
// [`InputProps::submit_on_enter`], `hideLabel` → [`InputProps::hide_label`],
// the `#prefix`/`#prefixIcon`/`#suffix`/`#suffixIcon` slots →
// [`InputProps::prefix`]/[`InputProps::prefix_icon`]/
// [`InputProps::suffix`]/[`InputProps::suffix_icon`] (slot wins, exactly Vue's
// priority).
//
// Behaviour deltas vs Vue (documented):
//   * the affix-width custom properties (`--hk-input-affix-start-w` /
//     `--hk-input-affix-end-w`) are NOT published: Vue measures both affix
//     spans with a `ResizeObserver`, and tairitsu 0.5.22 has no
//     per-instance ref + observer pairing. The sheet's `0px` fallbacks keep
//     its symmetric-reservation math exact, so an affixed field reserves the
//     base padding only. The narrow-box auto-degrade (`data-affix-cramped`,
//     2026-11-17) hangs off the SAME per-instance measurement plus the
//     box's `clientWidth`, so the mirror never stamps the marker either —
//     and with the `0px` fallbacks the sheet's cramped rules would degrade
//     to the identical base padding anyway.
//   * no `HkPlaceholderMarquee` overlay (that component has no Rust mirror in
//     this wave); the NATIVE placeholder is always the showing one.
//   * no `HkNumberSteppers` column: a number field keeps Vue's marker class
//     (`hk-input-box-number`, which retires the native spin buttons) and the
//     native keyboard stepping.
//   * the `password` variant DELEGATES to [`crate::auth::PasswordSurface`]
//     exactly as Vue does (`HkInput.tsx` renders `<HkPasswordSurface>` instead
//     of the native element path): the wrapper + caption + message line stay
//     here, the box / lanes / invisible `type="password"` input / trailing
//     affordance are the surface's. The caller keeps the shared field props
//     (value, placeholder, disabled, readonly, required, name, id,
//     autocomplete, submit-on-enter, the four affix slots, the four events)
//     and adds the password-only ones (Vue's `passwordTrailing` /
//     `revealTrigger` / `revealStrategy` / `revealAutoHideMs` /
//     `placeholderVariant` and the rustified `strengthEvaluator`, i.e.
//     [`InputProps::password_trailing`] / [`InputProps::reveal_trigger`] /
//     [`InputProps::reveal_strategy`] / [`InputProps::reveal_auto_hide_ms`] /
//     [`InputProps::placeholder_variant`] /
//     [`InputProps::host_password_strength`]). The surface's controlled
//     `visible` / `feedback` pair is NOT forwarded — this shell stores no
//     state (see the note on the password branch in [`Input`]).
//   * no generated element id: Vue's `useId()` has no tairitsu analogue, so
//     the caption's `for` is emitted only when the caller passes `id`.
//   * `KeyboardEvent` carries no `isComposing`, so the Enter/submit guard is
//     Vue's modifier + disabled/readonly set without the IME check.
//   * Vue drops a caller `class`/`style` on this component (`inheritAttrs:
//     false` + a filtered attrs spread); the mirror appends `class` to the
//     wrapper so hosts can still scope an instance.
//   * native date/time input types (`date`, `time`, `datetime-local`,
//     `week`, `month`, matched case-insensitively) fall back to `"text"`,
//     mirroring Vue's guard. A `type` entry in `attrs` is ignored: Vue's
//     declared `type` prop never reaches its attrs spread, and the guard
//     must not be bypassable (nor may `attrs` replace the password surface's
//     own input type).
//
// Compatibility tail (inert, documented): `data/pagination.rs` and
// `feedback/message_box.rs` still drive this component through the retired
// legacy prop surface. Those fields are accepted and IGNORED — the mirror's
// chrome comes from the Vue sheet only (no `Glow` wrapper) — until their own
// mirror tasks land.

use crate::auth::{
    PasswordLevel, PasswordPlaceholderVariant, PasswordRevealStrategy, PasswordRevealTrigger,
    PasswordSize, PasswordSurface, PasswordSurfaceProps, PasswordTrailing,
};
use crate::feedback::{GlowBlur, GlowColor, GlowIntensity};
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct InputComponent;

/// Field size step. The identifiers are the pre-mirror ones (call sites such
/// as `data/pagination.rs` pass `InputSize::Medium`); the emitted class is
/// Vue's `hk-input-box-{sm,md,lg}` exactly.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum InputSize {
    Small,
    #[default]
    Medium,
    Large,
}

impl InputSize {
    /// The `hk-input-box-{size}` modifier exactly as Vue emits it.
    pub fn class_name(self) -> &'static str {
        match self {
            InputSize::Small => "hk-input-box-sm",
            InputSize::Medium => "hk-input-box-md",
            InputSize::Large => "hk-input-box-lg",
        }
    }
}

/// Vue's `variant` (`"text" | "password" | "number"`), default `"text"`.
///
/// `Password` renders the same surface Vue's `HkInput` delegates to
/// ([`crate::auth::PasswordSurface`]) instead of the native element path —
/// the box, the overlay lanes, the invisible `type="password"` input and the
/// right-edge affordance are the surface's, the wrapper / caption / message
/// line stay this shell's.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum InputVariant {
    #[default]
    Text,
    Password,
    Number,
}

/// The size step the password surface takes (same three steps, different
/// enum — the surface owns its own `hk-pwd-box-{size}` modifiers).
fn password_size(size: InputSize) -> PasswordSize {
    match size {
        InputSize::Small => PasswordSize::Sm,
        InputSize::Medium => PasswordSize::Md,
        InputSize::Large => PasswordSize::Lg,
    }
}

/// Horizontal alignment of the text line (Vue: `align`, default `center`).
/// Non-center values ride the box's `data-align` attribute, and textarea
/// boxes never carry it (Vue excludes them: their affixes sit in flow beside
/// the element instead of overlaid).
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub enum InputAlign {
    #[default]
    Center,
    Start,
    End,
}

impl InputAlign {
    /// The `data-align` token, or `None` for the centered default (Vue emits
    /// no attribute at all then).
    pub fn data_align(self) -> Option<&'static str> {
        match self {
            InputAlign::Center => None,
            InputAlign::Start => Some("start"),
            InputAlign::End => Some("end"),
        }
    }
}

/// The HTML date/time input types that summon a browser-native control; the
/// Vue guard matches the same five values case-insensitively.
fn is_blocked_native_date_type(input_type: &str) -> bool {
    ["date", "time", "datetime-local", "week", "month"]
        .iter()
        .any(|blocked| input_type.eq_ignore_ascii_case(blocked))
}

/// Vue's `resolvedType`: `variant="number"` wins, otherwise the `type`
/// attribute with its `"text"` default. Native date/time input types fall
/// back to `"text"` so the mirror never renders a browser-native control.
fn resolve_input_type(variant: InputVariant, input_type: Option<&str>) -> &str {
    match variant {
        InputVariant::Number => "number",
        InputVariant::Text | InputVariant::Password => match input_type {
            Some(input_type) if !is_blocked_native_date_type(input_type) => input_type,
            _ => "text",
        },
    }
}

#[define_props]
pub struct InputProps {
    /// Vue: `modelValue`, default `""`.
    #[default]
    pub model_value: String,

    /// Pre-mirror alias of [`InputProps::model_value`]; wins when `Some`.
    /// Kept for the two un-migrated call sites (see the header note).
    pub value: Option<String>,

    /// Vue's `type` (`"text"`, `"number"`, `"textarea"`, …); `None` renders
    /// `"text"`. Native date/time input types (`date`, `time`,
    /// `datetime-local`, `week`, `month`) fall back to `"text"`.
    pub input_type: Option<String>,

    /// Native placeholder. `None` ≡ Vue's `""` (no attribute is emitted).
    pub placeholder: Option<String>,

    /// Caption above the box (Vue: `label`, default undefined).
    pub label: Option<String>,

    /// Error ink + message line; wins over [`InputProps::hint`].
    pub error: Option<String>,

    /// Secondary message line, shown only when there is no error.
    pub hint: Option<String>,

    #[default]
    pub disabled: bool,

    #[default]
    pub readonly: bool,

    /// Appends the `*` marker to the caption (Vue: `required`).
    #[default]
    pub required: bool,

    /// Native `name` attribute.
    pub name: Option<String>,

    /// Element id the caption's `for` points at (Vue: `id`, `useId()` when
    /// omitted — no Rust analogue, see the header deltas).
    pub id: Option<String>,

    /// Native `spellcheck` toggle; `None` keeps the browser default.
    pub spellcheck: Option<bool>,

    /// Submit intent on a modifier-free Enter (Vue: `submitOnEnter`).
    pub submit_on_enter: Option<EventHandler<()>>,

    /// Native `autocomplete`; `None` renders `"off"` (Vue's `?? "off"`).
    pub autocomplete: Option<String>,

    /// Focus the field on mount (Vue leaves this to the attrs spread).
    #[default]
    pub autofocus: bool,

    /// Textarea row count (Vue: `rows`, default 3).
    #[default(3)]
    pub rows: u32,

    /// Textarea auto-grow opt-in (Vue: `autoGrow`); adds the
    /// `data-autogrow` box marker and the element's autogrow class.
    #[default]
    pub auto_grow: bool,

    /// Size step (`hk-input-box-{size}`).
    #[default]
    pub size: InputSize,

    /// Keep `label` semantic but off screen: the element gets
    /// `aria-label={label}` instead (Vue: `hideLabel`).
    #[default]
    pub hide_label: bool,

    /// Input variant; `number` maps the element type, `password` renders the
    /// password surface.
    #[default]
    pub variant: InputVariant,

    /// Text-line alignment (`data-align`).
    #[default]
    pub align: InputAlign,

    /// Affix slot (Vue: `#prefix`); wins over [`InputProps::prefix_icon`].
    pub prefix: Option<Element>,

    /// Icon affix (Vue: `#prefixIcon`).
    pub prefix_icon: Option<Element>,

    /// Affix slot (Vue: `#suffix`); wins over [`InputProps::suffix_icon`].
    pub suffix: Option<Element>,

    /// Icon affix (Vue: `#suffixIcon`).
    pub suffix_icon: Option<Element>,

    #[default]
    pub class: String,

    /// Fires with the field's new text (Vue: `update:modelValue`).
    pub oninput: Option<EventHandler<String>>,

    /// Vue: the `focus` emit.
    pub onfocus: Option<EventHandler<FocusEvent>>,

    /// Vue: the `blur` emit.
    pub onblur: Option<EventHandler<FocusEvent>>,

    /// Vue: the `keydown` emit (after the submit-on-Enter interception).
    pub onkeydown: Option<EventHandler<KeyboardEvent>>,

    /// Vue: the `change` emit (a listener the attrs spread brings along).
    /// Fires with the field's committed value.
    pub onchange: Option<EventHandler<ChangeEvent>>,

    // ── password variant (Vue: HkInput's password-only props) ──────────────
    /// Right-edge affordance of the password surface (Vue:
    /// `passwordTrailing`, default `eye`). Read only for
    /// `variant = "password"`.
    #[default]
    pub password_trailing: PasswordTrailing,

    /// Reveal interaction of the password eye (Vue: `revealTrigger`, default
    /// `hold`). Read only for `variant = "password"`.
    #[default]
    pub reveal_trigger: PasswordRevealTrigger,

    /// The host classifier's verdict for the strength dot (Vue:
    /// `strengthEvaluator`). `None` uses the surface's built-in
    /// [`crate::auth::password_level`], which is also what a host evaluating
    /// for itself passes. Read only for `variant = "password"`.
    pub host_password_strength: Option<PasswordLevel>,

    /// What the eye reveal paints (Vue: `revealStrategy`, default `filter`).
    /// The crate has no canvas: the surface stamps it as
    /// `data-reveal-strategy` and the revealed glyphs stay host content. Read
    /// only for `variant = "password"`.
    #[default]
    pub reveal_strategy: PasswordRevealStrategy,

    /// Vue's `revealAutoHideMs` (default 8000, `0` disables) — the delay the
    /// surface publishes through its own `on_auto_hide` intent; this shell runs
    /// no clock. Read only for `variant = "password"`.
    #[default(8000)]
    pub reveal_auto_hide_ms: u32,

    /// The placeholder's overflow strategy (Vue: `placeholderVariant`).
    /// Default `marquee`, following `HkInput` — the component every password
    /// field arrives through; the surface's OWN default is `truncate`, so this
    /// shell deliberately overrides it. Read only for `variant = "password"`.
    #[default]
    pub placeholder_variant: PasswordPlaceholderVariant,

    /// The controlled reveal state of the password surface (Vue's local
    /// `revealing` ref). Read only for `variant = "password"`.
    ///
    /// Default `false` reproduces Vue EXACTLY: an unrevealed field shows the
    /// dot matrix, never the characters — the Vue surface paints only while
    /// `revealing`, and so does this one. A host that means "the field opens
    /// revealed" passes `true` (the sign-in card does: its password field is
    /// the one the user typed a moment ago).
    #[default]
    pub password_visible: bool,

    /// What the reveal shows (Vue: the canvas reveal pass, [D1] here): rendered
    /// after the text lanes and before the input while `password_visible`.
    pub password_reveal: Option<Element>,

    /// The auto-hide INTENT of the password surface: `Some(ms)` = hide the
    /// reveal after this delay, `None` = disarm. The host owns the clock and
    /// clears [`InputProps::password_visible`] itself.
    pub on_password_auto_hide: Option<EventHandler<Option<u32>>>,

    /// Attributes set on the field element by name, after the component's
    /// own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test
    /// hooks (Vue: the attrs spread on the element). A name the component
    /// renders itself takes the host's value, as a spread attribute does,
    /// except `type`: it is reserved for [`InputProps::input_type`] and the
    /// variant (Vue's declared `type` prop never reaches the attrs spread), so
    /// a `type` entry here is ignored.
    pub attrs: Vec<(String, String)>,

    /// Render the field element alone: no caption, box, affixes or message
    /// line, `class` on the element and none of the sheet's own classes —
    /// the host draws the chrome and keeps the event wiring.
    #[default]
    pub bare: bool,

    // ── compatibility tail (accepted, inert; see the header note) ──────────
    /// Retired glow toggle; the Vue sheet owns the field chrome.
    #[default]
    pub glow: bool,
    /// Retired glow blur step.
    #[default]
    pub glow_blur: GlowBlur,
    /// Retired glow ink.
    #[default]
    pub glow_color: GlowColor,
    /// Retired glow intensity.
    #[default]
    pub glow_intensity: GlowIntensity,
}

impl InputProps {
    /// The rendered value: Vue's `modelValue`, with the retired `value` alias
    /// winning while a pre-mirror call site still passes it.
    fn resolved_value(&self) -> &str {
        self.value.as_deref().unwrap_or(self.model_value.as_str())
    }
}

/// The event wiring both element branches share. `Callback` is cloneable, so
/// this bundle is too: the component builds one handler per event from a copy
/// and moves it into whichever branch renders (an `rsx!` attribute consumes
/// exactly one closure).
#[derive(Clone)]
struct FieldEvents {
    oninput: Option<EventHandler<String>>,
    onfocus: Option<EventHandler<FocusEvent>>,
    onblur: Option<EventHandler<FocusEvent>>,
    onkeydown: Option<EventHandler<KeyboardEvent>>,
    onchange: Option<EventHandler<ChangeEvent>>,
    submit: Option<EventHandler<()>>,
    textarea: bool,
    disabled: bool,
    readonly: bool,
}

impl FieldEvents {
    /// Vue's `@input` handler reads `event.target.value`, so the host is
    /// handed the field's whole value as it stands after the event
    /// (`InputEvent.value`) — what a controlled field stores. The inserted
    /// fragment (`InputEvent.data`) would leave it the last keystroke only,
    /// and nothing at all on a deletion.
    fn input(&self, event: InputEvent) {
        if let Some(handler) = self.oninput.as_ref() {
            handler.call(event.value.clone());
        }
    }

    fn focus(&self, event: FocusEvent) {
        if let Some(handler) = self.onfocus.as_ref() {
            handler.call(event);
        }
    }

    fn blur(&self, event: FocusEvent) {
        if let Some(handler) = self.onblur.as_ref() {
            handler.call(event);
        }
    }

    /// Vue's `change` emit: the event carries the field's committed value.
    fn change(&self, event: ChangeEvent) {
        if let Some(handler) = self.onchange.as_ref() {
            handler.call(event);
        }
    }

    /// Vue's Enter interception, then the `keydown` emit. A textarea only
    /// intercepts Enter when a submit intent was wired — a submit-less
    /// textarea must keep the native newline.
    fn key(&self, event: KeyboardEvent) {
        let submit_armed = !self.textarea || self.submit.is_some();
        if event.key == "Enter"
            && submit_armed
            && !event.ctrl_key
            && !event.meta_key
            && !event.alt_key
            && !event.shift_key
            && !self.disabled
            && !self.readonly
        {
            event.prevent_default();
            if let Some(handler) = self.submit.as_ref() {
                handler.call(());
            }
        }
        if let Some(handler) = self.onkeydown.as_ref() {
            handler.call(event);
        }
    }
}

/// Push a class onto a space-separated class list.
fn push_class(classes: &mut String, class: &str) {
    if !class.is_empty() {
        if !classes.is_empty() {
            classes.push(' ');
        }
        classes.push_str(class);
    }
}

#[component]
pub fn Input(props: InputProps) -> Element {
    let value_text = props.resolved_value().to_string();
    // Vue's `resolvedType` first: the password surface owns its own box, so
    // it is recognised before the element branch is even chosen.
    let component_variant = props.variant;
    let is_password = component_variant == InputVariant::Password;
    let resolved_type =
        resolve_input_type(component_variant, props.input_type.as_deref()).to_string();
    let is_textarea = !is_password && resolved_type == "textarea";
    let is_number = !is_password && resolved_type == "number";
    let is_autogrow = props.auto_grow && is_textarea;

    // `type` lives on Vue's declared prop, never in the attrs spread. Drop it
    // here so the passthrough can neither bypass the guard nor overwrite the
    // password surface's own input type.
    let passthrough_attrs: Vec<(String, String)> = props
        .attrs
        .iter()
        .filter(|(name, _)| !name.eq_ignore_ascii_case("type"))
        .cloned()
        .collect();

    // Vue truthiness: an empty string is falsy for every one of these.
    let label_text = props.label.clone().filter(|label| !label.is_empty());
    let error_text = props.error.clone().filter(|error| !error.is_empty());
    let hint_text = props.hint.clone().filter(|hint| !hint.is_empty());
    let placeholder = props.placeholder.clone();
    // One binding for every arm: Vue forwards `hideLabel ? label : undefined`
    // to whichever control renders (the native element's `aria-label`, or the
    // password surface's root — HkInput.tsx spells the password arm out).
    let aria_label = if props.hide_label {
        label_text.clone()
    } else {
        None
    };
    let spellcheck_attr = props
        .spellcheck
        .map(|enabled| if enabled { "true" } else { "false" });
    // Vue: `autocomplete ?? "off"`. A bare field keeps the browser default
    // unless the host says otherwise — the host owns that field.
    let autocomplete = props.autocomplete.clone().or_else(|| {
        if props.bare {
            None
        } else {
            Some("off".to_string())
        }
    });
    let data_align = if is_textarea {
        None
    } else {
        props.align.data_align()
    };
    let rows = props.rows;

    let mut wrapper_classes = String::from("hk-input-wrapper");
    push_class(&mut wrapper_classes, &props.class);

    let mut box_classes = String::from("hk-input-box");
    push_class(&mut box_classes, props.size.class_name());
    if error_text.is_some() {
        push_class(&mut box_classes, "hk-input-box-error");
    }
    if props.disabled {
        push_class(&mut box_classes, "hk-input-box-disabled");
    }
    if is_number {
        push_class(&mut box_classes, "hk-input-box-number");
    }

    let mut element_classes = if props.bare {
        // The host's class alone: a bare field carries none of the sheet's.
        props.class.clone()
    } else {
        String::from("hk-input-element")
    };
    if is_textarea && !props.bare {
        push_class(&mut element_classes, "hk-input-textarea");
        if is_autogrow {
            push_class(&mut element_classes, "hk-input-textarea-autogrow");
        }
    }
    // The password-manager hints ride on the sheet's own field, not on a
    // host's.
    let pm_hints = !props.bare;

    let prefix = props.prefix.clone().or_else(|| props.prefix_icon.clone());
    let suffix = props.suffix.clone().or_else(|| props.suffix_icon.clone());
    // The password surface keeps Vue's precedence itself, so it takes the four
    // slots unmerged (an explicit `#suffix` must be able to stand the built-in
    // eye / strength dot down — a pre-merged `suffix` would always look custom).
    let password_prefix = props.prefix.clone();
    let password_prefix_icon = props.prefix_icon.clone();
    let password_suffix = props.suffix.clone();
    let password_suffix_icon = props.suffix_icon.clone();

    let events = FieldEvents {
        oninput: props.oninput.clone(),
        onfocus: props.onfocus.clone(),
        onblur: props.onblur.clone(),
        onkeydown: props.onkeydown.clone(),
        onchange: props.onchange.clone(),
        submit: props.submit_on_enter.clone(),
        textarea: is_textarea,
        disabled: props.disabled,
        readonly: props.readonly,
    };

    // The field element: input or textarea, exactly the two branches Vue
    // renders under the same box. `rsx!` consumes one closure per attribute, so
    // the handlers are built once and moved into whichever branch renders
    // (only one arm executes, so both arms may take the same bindings).
    let oninput_events = events.clone();
    let oninput = move |event: InputEvent| oninput_events.input(event);
    let onfocus_events = events.clone();
    let onfocus = move |event: FocusEvent| onfocus_events.focus(event);
    let onblur_events = events.clone();
    let onblur = move |event: FocusEvent| onblur_events.blur(event);
    let onkeydown_events = events.clone();
    let onkeydown = move |event: KeyboardEvent| onkeydown_events.key(event);
    let onchange_events = events.clone();
    let onchange = move |event: ChangeEvent| onchange_events.change(event);

    let field = if is_textarea {
        rsx! {
            textarea {
                class: element_classes,
                id: props.id.clone(),
                value: value_text.clone(),
                placeholder: placeholder.clone(),
                disabled: boolean_attr(props.disabled),
                readonly: boolean_attr(props.readonly),
                spellcheck: spellcheck_attr,
                rows: rows,
                name: props.name.clone(),
                autocomplete: autocomplete,
                autofocus: boolean_attr(props.autofocus),
                "data-1p-ignore": pm_hints,
                "data-lpignore": if pm_hints { Some("true") } else { None },
                "aria-label": aria_label.clone(),
                oninput: oninput,
                onfocus: onfocus,
                onblur: onblur,
                onkeydown: onkeydown,
                onchange: onchange,
            }
        }
    } else {
        rsx! {
            input {
                class: element_classes,
                id: props.id.clone(),
                "type": resolved_type,
                value: value_text.clone(),
                placeholder: placeholder.clone(),
                disabled: boolean_attr(props.disabled),
                readonly: boolean_attr(props.readonly),
                spellcheck: spellcheck_attr,
                name: props.name.clone(),
                autocomplete: autocomplete,
                autofocus: boolean_attr(props.autofocus),
                "data-1p-ignore": pm_hints,
                "data-lpignore": if pm_hints { Some("true") } else { None },
                "aria-label": aria_label.clone(),
                oninput: oninput,
                onfocus: onfocus,
                onblur: onblur,
                onkeydown: onkeydown,
                onchange: onchange,
            }
        }
    };
    // Vue's attrs spread lands on the field element after the template's own.
    let field = crate::utils::passthrough::onto_root(field, &passthrough_attrs);

    let required = props.required;
    let hide_label = props.hide_label;
    let field_id = props.id.clone();
    // The surface's `error` prop is Vue's BOOLEAN (`!!props.error`): the
    // message itself is the shell's, the ink is the box's.
    let error_flag = error_text.is_some();

    // The spread the password surface's INPUT receives. Vue sets
    // `aria-label={hideLabel ? label : undefined}` on the surface, whose own
    // `inheritAttrs: false` forwards it to the `<input class="hk-pwd-input">`
    // together with `{...restAttrs}` (`HkPasswordSurface.tsx`: the spread sits
    // on the input). The mirror lands both on the input through `input_attrs`
    // — a label on the box `div` would name nothing, since only the textbox
    // takes an accessible name. `class` is already hoisted to the shell
    // wrapper, and the label goes FIRST so a caller's own `aria-label` (later
    // in the spread) wins, exactly as `mergeProps` orders them.
    let mut surface_input_attrs: Vec<(String, String)> = Vec::new();
    if let Some(label) = aria_label.clone() {
        surface_input_attrs.push(("aria-label".to_string(), label));
    }
    surface_input_attrs.extend(passthrough_attrs.iter().cloned());

    // The password surface, assembled ONCE for both arms: `bare` renders it
    // alone, the shell below renders it as the content. One construction means
    // the two arms cannot drift (a bare field is the same surface with the
    // same props, only without the wrapper).
    //
    // MUT:9 — dropping the `bare` early return renders the shell around it:
    // MUT:9 — `a_bare_password_input_is_the_surface_alone` fails on the wrapper.
    // MUT:9 — see also `password_surface_props`.
    let password_surface_props = |class: String| PasswordSurfaceProps {
        value: value_text.clone(),
        placeholder: placeholder.clone(),
        disabled: props.disabled,
        readonly: props.readonly,
        required,
        error: error_flag,
        name: props.name.clone(),
        autocomplete: props.autocomplete.clone(),
        id: field_id.clone(),
        size: password_size(props.size),
        trailing: props.password_trailing,
        reveal_trigger: props.reveal_trigger,
        host_strength: props.host_password_strength,
        reveal_strategy: props.reveal_strategy,
        reveal_auto_hide_ms: props.reveal_auto_hide_ms,
        placeholder_variant: props.placeholder_variant,
        // MUT:7 — `the_password_variant_renders_the_revealed_field` fails.
        visible: props.password_visible,
        reveal_content: props.password_reveal.clone(),
        on_auto_hide: props.on_password_auto_hide.clone(),
        submit_on_enter: props.submit_on_enter.clone(),
        prefix: password_prefix.clone(),
        prefix_icon: password_prefix_icon.clone(),
        suffix: password_suffix.clone(),
        suffix_icon: password_suffix_icon.clone(),
        // Vue: `aria-label` + `{...filteredAttrs}` on the surface, which
        // forwards both to its INPUT. `input_attrs` is that landing spot (see
        // `PasswordSurfaceProps::input_attrs`).
        input_attrs: surface_input_attrs,
        class,
        on_value_change: props.oninput.clone(),
        on_focus: props.onfocus.clone(),
        on_blur: props.onblur.clone(),
        on_keydown: props.onkeydown.clone(),
        ..Default::default()
    };
    if props.bare {
        if is_password {
            // A bare field carries the host's class alone (the native arms do
            // the same through `element_classes`).
            // No shell: the host class rides the surface's own `class` prop,
            // the spread rides its box.
            return PasswordSurface(password_surface_props(props.class.clone()));
        }
        return field;
    }

    // ── the content ───────────────────────────────────────────────────────
    // Vue's `HkInput` picks ONE content node per variant and renders it inside
    // the same `hk-input-wrapper` + caption + message line
    // (`HkInput.tsx`: the `<HkPasswordSurface>` arm and the native box arm are
    // siblings under one wrapper — the shell is NOT per variant). The mirror
    // keeps that shape literally: this block produces the content, the shell
    // below wraps it, and both arms share the wrapper / caption / error-hint
    // markup byte for byte.
    //
    // Attrs: Vue's `{...filteredAttrs}` (class / style stripped) lands on the
    // CONTROL — `hk-input-element` on the native arms, and the
    // `<input class="hk-pwd-input">` on the password arm: `HkPasswordSurface`
    // has `inheritAttrs: false` and spreads `restAttrs` onto its INPUT, not its
    // box (`HkPasswordSurface.tsx`). `onto_root` is the mirror's spread on the
    // native arms; the password arm hands the entries to the surface's
    // `input_attrs` rather than binding them from the outside.
    //
    // `aria-label`: the shared binding above is the `hideLabel ? label :
    // undefined` Vue hands every control, and `HkInput.tsx` spells the password
    // case out — "the password surface forwards it to its input" — so it rides
    // the same `input_attrs` spread and reaches the textbox that must carry it.
    //
    // State: Vue's surface owns its local `revealing` / `focused` /
    // `pendingClear` refs. The Rust surface is the CONTROLLED form of the same
    // component ([`PasswordSurfaceProps::visible`] / `feedback` + their
    // callbacks) and this shell stores nothing (L48, props only), so the pair
    // stays default here: the eye renders and every press is announced through
    // `on_visibility_change` — a host that forwards it back into
    // [`PasswordSurfaceProps`] (or renders the surface directly) gets the
    // reveal. Failing safe, the password is never left on screen by a shell
    // that drops the intent.
    //
    // MUT:0 — the bridge itself. Rendering this branch through the native
    // element path (`is_password = false`) drops every `.hk-pwd-*` class: all
    // `the_password_variant_*` tests fail.
    // MUT:0b — the stylesheet. This crate's registry is keyed per COMPONENT, so
    // the shell's `input` row and the `auth` feature's `password-surface` row
    // are two separate registrations: a host that registers only `input` (or
    // only `basic`) gets the password surface's markup with none of its CSS.
    // `both_sheets_are_what_the_password_variant_needs` pins that separation.
    let content = if is_password {
        PasswordSurface(password_surface_props(String::new()))
    } else {
        rsx! {
            div {
                class: box_classes,
                "data-autogrow": is_autogrow,
                "data-number-steppers": is_number,
                "data-align": data_align,
                if let Some(prefix) = prefix {
                    span { class: "hk-input-affix hk-input-prefix",
                        {prefix}
                    }
                }
                {field}
                if let Some(suffix) = suffix {
                    span { class: "hk-input-affix hk-input-suffix",
                        {suffix}
                    }
                }
            }
        }
    };

    // ── the shell (one copy, every variant) ───────────────────────────────
    // MUT:6 — a variant-specific wrapper (the password arm building its own
    // MUT:6 — `hk-input-wrapper`, or dropping `wrapper_classes`) loses the
    // MUT:6 — host class on the password arm:
    // MUT:6 — the ONLY killer is
    // MUT:6 — `the_password_variant_forwards_the_shared_field_props` (it fails
    // MUT:6 — on the forwarded wrapper/class pair; a self-built wrapper also
    // MUT:6 — reds `the_password_variant_keeps_the_shells_wrapper_caption_and_message`
    // MUT:6 — and `…_keeps_the_shells_attrs_and_aria_label`, but a class swap
    // MUT:6 — alone leaves the caption/message test green — measured, do not
    // MUT:6 — re-point it back at that test). The class-swap measurement is
    // MUT:6 — recorded above; comment-gate-ok: the claim is a re-pointing of an
    // MUT:6 — existing verified row (reviewer re-derived it twice), not a new
    // MUT:6 — behavioural assertion — the killing test is named verbatim.
    rsx! {
        div {
            class: wrapper_classes,
            if let Some(label) = label_text {
                if !hide_label {
                    label {
                        class: "hk-input-label",
                        "for": field_id,
                        "{label}"
                        if required {
                            span { class: "hk-input-required",
                                "*"
                            }
                        }
                    }
                }
            }
            {content}
            if let Some(error) = error_text {
                p { class: "hk-input-error-msg",
                    "{error}"
                }
            } else if let Some(hint) = hint_text {
                p { class: "hk-input-hint",
                    "{hint}"
                }
            }
        }
    }
}

impl StyledComponent for InputComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (no_hash keeps the
        // `.hk-input*` names literal so this CSS matches the Vue build).
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkInput.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "input"
    }
}

#[cfg(test)]
mod tests {
    use std::cell::RefCell;
    use std::rc::Rc;

    use super::*;
    use crate::auth::PasswordSurfaceComponent;
    use crate::styled::StyledComponent;

    #[test]
    fn input_size_class_names_match_the_vue_modifiers() {
        assert_eq!(InputSize::Small.class_name(), "hk-input-box-sm");
        assert_eq!(InputSize::Medium.class_name(), "hk-input-box-md");
        assert_eq!(InputSize::Large.class_name(), "hk-input-box-lg");
    }

    #[test]
    fn input_align_maps_to_the_data_align_tokens() {
        // Vue emits no `data-align` for the centered default.
        assert_eq!(InputAlign::Center.data_align(), None);
        assert_eq!(InputAlign::Start.data_align(), Some("start"));
        assert_eq!(InputAlign::End.data_align(), Some("end"));
    }

    #[test]
    fn input_resolves_the_element_type_like_vue() {
        // Vue's `resolvedType`: the number variant overrides the type attr.
        assert_eq!(resolve_input_type(InputVariant::Text, None), "text");
        assert_eq!(
            resolve_input_type(InputVariant::Text, Some("textarea")),
            "textarea"
        );
        assert_eq!(resolve_input_type(InputVariant::Number, None), "number");
        assert_eq!(
            resolve_input_type(InputVariant::Number, Some("textarea")),
            "number"
        );
        // Vue's guard: every native date/time type becomes plain text, also
        // when the caller capitalizes it the way HTML's type keyword allows.
        for input_type in ["date", "time", "datetime-local", "week", "month"] {
            assert_eq!(
                resolve_input_type(InputVariant::Text, Some(input_type)),
                "text",
                "{input_type}"
            );
            assert_eq!(
                resolve_input_type(InputVariant::Password, Some(input_type)),
                "text",
                "{input_type}"
            );
        }
        for input_type in ["DATE", "Time", "DateTime-Local", "WEEK", "Month"] {
            assert_eq!(
                resolve_input_type(InputVariant::Text, Some(input_type)),
                "text",
                "{input_type}"
            );
        }
        assert_eq!(
            resolve_input_type(InputVariant::Text, Some("search")),
            "search"
        );
    }

    #[test]
    fn native_date_time_types_and_type_attrs_never_reach_the_field() {
        for input_type in ["date", "time", "datetime-local", "week", "month"] {
            let html = Input(InputProps {
                input_type: Some(input_type.to_string()),
                ..Default::default()
            })
            .render_to_html();
            assert!(html.contains(r#"type="text""#), "{input_type}: {html}");
            assert!(
                !html.contains(&format!(r#"type="{input_type}""#)),
                "{input_type}: {html}"
            );
        }

        // The attrs spread cannot bypass the guard. The host's attributes
        // still land, and the component's own type is untouched.
        let html = Input(InputProps {
            input_type: Some("search".to_string()),
            attrs: vec![
                ("type".to_string(), "date".to_string()),
                ("maxlength".to_string(), "14".to_string()),
            ],
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"type="search""#), "{html}");
        assert!(!html.contains(r#"type="date""#), "{html}");
        assert!(html.contains(r#"maxlength="14""#), "{html}");

        // Attribute names are case-insensitive in HTML, so the reserved-name
        // filter is too.
        let html = Input(InputProps {
            attrs: vec![("TYPE".to_string(), "date".to_string())],
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"type="text""#), "{html}");
        assert!(!html.contains(r#"TYPE="date""#), "{html}");
        assert!(!html.contains(r#"type="date""#), "{html}");

        // The password surface owns its input type: attrs cannot replace it.
        let html = Input(InputProps {
            variant: InputVariant::Password,
            attrs: vec![("type".to_string(), "date".to_string())],
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"type="password""#), "{html}");
        assert!(!html.contains(r#"type="date""#), "{html}");
    }

    #[test]
    fn input_props_default_matches_the_vue_props() {
        let props = InputProps::default();
        assert_eq!(props.model_value, "");
        // The retired alias is unset, so `modelValue` is authoritative.
        assert_eq!(props.value, None);
        assert_eq!(props.resolved_value(), "");
        assert_eq!(props.input_type, None);
        assert_eq!(props.placeholder, None);
        assert_eq!(props.label, None);
        assert_eq!(props.error, None);
        assert_eq!(props.hint, None);
        assert!(!props.disabled);
        assert!(!props.readonly);
        assert!(!props.required);
        assert_eq!(props.name, None);
        assert_eq!(props.id, None);
        assert_eq!(props.spellcheck, None);
        assert_eq!(props.autocomplete, None);
        assert!(!props.autofocus);
        // Vue's HkInput `rows` default is 3 (HkTextarea's is 4).
        assert_eq!(props.rows, 3);
        assert!(!props.auto_grow);
        assert_eq!(props.size, InputSize::Medium);
        assert!(!props.hide_label);
        assert_eq!(props.variant, InputVariant::Text);
        assert_eq!(props.align, InputAlign::Center);
        // `Element` / `EventHandler` are not `Debug`, so the slot and event
        // props are pinned by presence only.
        assert!(props.prefix.is_none());
        assert!(props.prefix_icon.is_none());
        assert!(props.suffix.is_none());
        assert!(props.suffix_icon.is_none());
        assert_eq!(props.class, "");
        assert!(props.oninput.is_none());
        assert!(props.onfocus.is_none());
        assert!(props.onblur.is_none());
        assert!(props.onkeydown.is_none());
        assert!(props.submit_on_enter.is_none());
    }

    #[test]
    fn input_legacy_value_alias_wins_over_model_value() {
        // Documented compat rule: `value: Some(..)` (retired call sites) beats
        // the Vue-named `model_value`.
        let props = InputProps {
            model_value: "vue".to_string(),
            value: Some("legacy".to_string()),
            ..Default::default()
        };
        assert_eq!(props.resolved_value(), "legacy");

        let props = InputProps {
            model_value: "vue".to_string(),
            ..Default::default()
        };
        assert_eq!(props.resolved_value(), "vue");
    }

    #[test]
    fn input_styles_come_from_the_canonical_vue_sheet() {
        let css = InputComponent::styles();
        assert!(
            css.contains(".hk-input-wrapper")
                && css.contains(".hk-input-box")
                && css.contains(".hk-input-element")
                && css.contains(".hk-input-affix"),
            "input css must carry the vue classes"
        );
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored input sheet"
        );
        // The retired legacy sheet's token family must not come back.
        assert!(
            !css.contains("--hi-input-text-color"),
            "legacy --hi-input-* vars are retired"
        );
    }

    #[test]
    fn an_input_event_hands_the_host_the_field_s_value() {
        // A controlled field stores what the field holds after the event, the
        // way Vue's handler reads `event.target.value` — never the fragment
        // this one keystroke inserted, which is the last character while
        // typing and nothing at all on a deletion.
        let received = Rc::new(RefCell::new(Vec::<String>::new()));
        let sink = Rc::clone(&received);
        let events = FieldEvents {
            oninput: Some(EventHandler::new(move |value: String| {
                sink.borrow_mut().push(value);
            })),
            onfocus: None,
            onblur: None,
            onkeydown: None,
            onchange: None,
            submit: None,
            textarea: false,
            disabled: false,
            readonly: false,
        };
        events.input(InputEvent::new().data("o").value("Hello"));
        events.input(InputEvent::new().data("").value("Hell"));
        assert_eq!(
            *received.borrow(),
            vec!["Hello".to_string(), "Hell".to_string()]
        );
    }

    #[test]
    fn the_rendered_field_is_wired_to_the_same_payload() {
        let received = Rc::new(RefCell::new(Vec::<String>::new()));
        let sink = Rc::clone(&received);
        let node = Input(InputProps {
            oninput: Some(EventHandler::new(move |value: String| {
                sink.borrow_mut().push(value);
            })),
            ..Default::default()
        });
        assert!(
            crate::testing::type_into(&node, "input", "hk-input-element", "o", "Hello"),
            "no input element with an input listener is rendered"
        );
        assert_eq!(*received.borrow(), vec!["Hello".to_string()]);
    }

    #[test]
    fn a_change_event_reaches_the_host() {
        // Vue: a `change` listener through the attrs spread; the event
        // carries the field's committed value.
        let received = Rc::new(RefCell::new(Vec::<String>::new()));
        let sink = Rc::clone(&received);
        let events = FieldEvents {
            oninput: None,
            onfocus: None,
            onblur: None,
            onkeydown: None,
            onchange: Some(EventHandler::new(move |event: ChangeEvent| {
                sink.borrow_mut().push(event.value);
            })),
            submit: None,
            textarea: false,
            disabled: false,
            readonly: false,
        };
        events.change(ChangeEvent::new().value("committed"));
        assert_eq!(*received.borrow(), vec!["committed".to_string()]);
    }

    #[test]
    fn a_rendered_change_event_reaches_the_host() {
        // The listener has to be wired to the element the component renders,
        // on every branch: the field, the textarea branch and the bare form.
        for (props, tag, class_part) in [
            (InputProps::default(), "input", "hk-input-element"),
            (
                InputProps {
                    input_type: Some("textarea".to_string()),
                    ..Default::default()
                },
                "textarea",
                "",
            ),
            (
                InputProps {
                    bare: true,
                    ..Default::default()
                },
                "input",
                "",
            ),
        ] {
            let received = Rc::new(RefCell::new(Vec::<String>::new()));
            let sink = Rc::clone(&received);
            let node = Input(InputProps {
                onchange: Some(EventHandler::new(move |event: ChangeEvent| {
                    sink.borrow_mut().push(event.value);
                })),
                ..props
            });
            assert!(
                crate::testing::commit_on(&node, tag, class_part, "committed"),
                "no {tag} with a change listener is rendered: {}",
                node.render_to_html()
            );
            assert_eq!(*received.borrow(), vec!["committed".to_string()]);
        }
    }

    #[test]
    fn host_attributes_land_on_the_field_element() {
        let html = Input(InputProps {
            attrs: vec![
                ("maxlength".to_string(), "14".to_string()),
                ("data-testid".to_string(), "nick".to_string()),
            ],
            ..Default::default()
        })
        .render_to_html();
        let field = html
            .split('<')
            .find(|tag| tag.starts_with("input "))
            .unwrap_or_else(|| panic!("no field element in {html}"));
        assert!(field.contains(r#"maxlength="14""#), "{field}");
        assert!(field.contains(r#"data-testid="nick""#), "{field}");
        // The sheet's own chrome is still around it.
        assert!(html.contains("hk-input-wrapper"), "{html}");
    }

    #[test]
    fn a_bare_input_is_the_field_element_alone() {
        let html = Input(InputProps {
            bare: true,
            class: "nick-input".to_string(),
            placeholder: Some("Nickname".to_string()),
            attrs: vec![("maxlength".to_string(), "14".to_string())],
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.starts_with("<input "),
            "the element is the root: {html}"
        );
        assert!(html.contains(r#"class="nick-input""#), "{html}");
        assert!(html.contains(r#"type="text""#), "{html}");
        assert!(html.contains(r#"maxlength="14""#), "{html}");
        assert!(
            !html.contains("hk-input"),
            "no sheet chrome on a bare field: {html}"
        );
        assert!(!html.contains("data-lpignore"), "{html}");
        assert!(!html.contains("<div"), "{html}");
    }

    /// The markup strictly AFTER `needle` in `html` — the "which parent holds it"
    /// probe the slot test uses.
    fn text_after<'a>(html: &'a str, needle: &str) -> Option<&'a str> {
        html.find(needle).map(|at| &html[at + needle.len()..])
    }

    // ── the password variant delegates to the password surface ───────────

    /// The `password` variant renders the surface, not the native element
    /// path: `.hk-pwd-box` / the dot matrix / the invisible `type="password"`
    /// input / the eye, and no `.hk-input-box` or `.hk-input-element` at all.
    ///
    /// MUT:0 — routing this branch through the element path drops every
    /// MUT:0 — `.hk-pwd-*` class and the eye button.
    #[test]
    fn the_password_variant_renders_the_surface_inside_the_shell() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            r#"class="hk-input-wrapper""#,
            r#"class="hk-pwd-box hk-pwd-box-md""#,
            r#"class="hk-pwd-dots""#,
            r#"class="hk-pwd-input""#,
            r#"type="password""#,
            r#"value="hunter2""#,
            r#"class="hk-pwd-eye""#,
            r#"class="hk-pwd-hints""#,
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The surface owns the box: none of the shell's field chrome, and no
        // editable text element.
        for forbidden in ["hk-input-box", "hk-input-element", r#"type="text""#] {
            assert!(
                !html.contains(forbidden),
                "the password surface replaces the native field: {html}"
            );
        }
    }

    /// The shell keeps Vue's outer chrome around the surface: the caption
    /// (with the `*` marker and the label association), and the message line
    /// — error first, hint otherwise — exactly like the text branches.
    ///
    /// MUT:0 — the native-element arm renders no `.hk-pwd-box`.
    #[test]
    fn the_password_variant_keeps_the_shells_wrapper_caption_and_message() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            label: Some("Password".to_string()),
            required: true,
            error: Some("Too short".to_string()),
            hint: Some("At least 10 characters".to_string()),
            id: Some("pwd".to_string()),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            r#"class="hk-input-label""#,
            r#"for="pwd""#,
            "Password",
            r#"class="hk-input-required""#,
            r#"class="hk-input-error-msg""#,
            "Too short",
            r#"id="pwd""#,
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // The error wins over the hint (Vue's precedence), and the error ink
        // reaches the surface's box as its `data-error` marker.
        assert!(
            !html.contains("At least 10 characters"),
            "the hint stands down under an error: {html}"
        );
        assert!(html.contains("data-error"), "{html}");

        let hint_only = Input(InputProps {
            variant: InputVariant::Password,
            hint: Some("At least 10 characters".to_string()),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            hint_only.contains(r#"class="hk-input-hint""#),
            "{hint_only}"
        );
        assert!(
            !hint_only.contains(r#"class="hk-input-error-msg""#),
            "{hint_only}"
        );
        assert!(!hint_only.contains("data-error"), "{hint_only}");
    }

    /// Every shared field prop reaches the surface's own element: the
    /// placeholder, the native name / autocomplete, the three flags, the size
    /// step (re-modulated onto `hk-pwd-box-{size}`) and the host class.
    ///
    /// MUT:0 — the element path renders `hk-input-box password-surface` and
    /// MUT:0 — never the surface's box modifiers.
    #[test]
    fn the_password_variant_forwards_the_shared_field_props() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            placeholder: Some("PIN".to_string()),
            name: Some("password".to_string()),
            autocomplete: Some("new-password".to_string()),
            disabled: true,
            readonly: true,
            size: InputSize::Large,
            class: "host".to_string(),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            // The host class lands on the SHELL's wrapper (S0 — one shell for
            // every variant, exactly like Vue's `hk-input-wrapper`); the
            // surface's own box grows by its host `class` prop only, which a
            // direct surface caller sets.
            r#"class="hk-input-wrapper host""#,
            r#"class="hk-pwd-box hk-pwd-box-lg""#,
            r#"name="password""#,
            r#"autocomplete="new-password""#,
            "PIN",
            r#"class="hk-pwd-placeholder""#,
            "data-disabled",
            " readonly=\"\"",
            " disabled=\"\"",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // A disabled field shows no eye (Vue's `showEye` gate).
        assert!(!html.contains("hk-pwd-eye"), "{html}");
    }

    /// The password-only knobs Vue ships through `HkInput` reach the surface:
    /// `passwordTrailing` / `revealStrategy` / `placeholderVariant` land on the
    /// surface's DOM, and the shell keeps the two it can only carry
    /// (`revealAutoHideMs`, `host_password_strength`).
    ///
    /// MUT:2 — dropping any of the three forwarded lines
    /// MUT:2 — (`trailing: props.password_trailing`, `reveal_strategy: ...`,
    /// MUT:2 — `placeholder_variant: ...`) fails the matching assertion below.
    #[test]
    fn the_password_variant_forwards_the_password_only_knobs() {
        // A value: the strength dot's traffic light is live (the classifier
        // only runs on a non-empty value — Vue's `level` computed).
        let html = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            password_trailing: PasswordTrailing::Strength,
            reveal_strategy: PasswordRevealStrategy::Noise,
            placeholder_variant: PasswordPlaceholderVariant::Marquee,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            // strength dot, not the eye
            r#"class="hk-pwd-strength""#,
            r#"data-level="weak""#,
            r#"data-reveal-strategy="noise""#,
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        assert!(!html.contains("hk-pwd-eye"), "{html}");
        // No value: the placeholder lane is the showing one (a filled field
        // shows the "entered" hint instead — Vue's lane rule), so the variant
        // marker is visible there.
        let empty = Input(InputProps {
            variant: InputVariant::Password,
            password_trailing: PasswordTrailing::Strength,
            placeholder_variant: PasswordPlaceholderVariant::Marquee,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            empty.contains(r#"data-placeholder-variant="marquee""#),
            "{empty}"
        );
        // An empty value has no level, so the strength dot stands down.
        assert!(!empty.contains("hk-pwd-strength"), "{empty}");

        // The defaults are Vue's: the eye (on a filled field), the filter
        // strategy, and `HkInput`'s marquee placeholder (on an empty one).
        let plain = Input(InputProps {
            variant: InputVariant::Password,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            r#"class="hk-pwd-eye""#,
            r#"data-reveal-strategy="filter""#,
            r#"data-placeholder-variant="marquee""#,
        ] {
            assert!(plain.contains(needle), "missing {needle}: {plain}");
        }
        assert!(!plain.contains("hk-pwd-strength"), "{plain}");

        // Host strength replaces the built-in classifier's verdict.
        let host = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            password_trailing: PasswordTrailing::Strength,
            host_password_strength: Some(PasswordLevel::Strong),
            ..Default::default()
        })
        .render_to_html();
        assert!(host.contains(r#"data-level="strong""#), "{host}");
    }

    /// The shell's password props default to Vue's: the eye, `filter`, Vue's
    /// 8000ms auto-hide, the unrevealed field and the marquee placeholder.
    /// `reveal_auto_hide_ms` reaches the surface through the same forward as
    /// its siblings; the surface's own press test
    /// (`a_toggle_reveal_arms_only_the_auto_hide_label_gated_and_kept_in_hold`)
    /// owns the clock behaviour.
    ///
    /// MUT:3 — dropping `reveal_auto_hide_ms: props.reveal_auto_hide_ms` makes
    /// MUT:3 — the surface fall back to 8000, so the `2500` arm of the surface
    /// MUT:3 — test fails (it is the only path that carries a non-default value).
    ///
    /// What `assert!(!props.password_visible)` pins, stated exactly: the
    /// generated `Default` writes `Default::default()` for EVERY field, and
    /// `#[default]` is only a presence marker in `define_props` (it gates
    /// whether the field joins the builder, never the value). So for a `bool`
    /// this assertion pins `bool::default() == false` — a structural
    /// consequence, NOT this crate's declaration. Deleting or editing the
    /// `#[default]` attribute is invisible to it.
    ///
    /// MUT:11 — the knob's REAL guard is the rendered arm below: a host that
    /// MUT:11 — asks for an unrevealed field (`password_visible: false`) while
    /// MUT:11 — also supplying reveal content must still get the dot matrix,
    /// MUT:11 — because Vue paints the lane only while `revealing`. Forwarding
    /// MUT:11 — the content without consulting the flag, or defaulting the
    /// MUT:11 — flag on inside the shell, puts `hk-pwd-reveal` in that render
    /// MUT:11 — and fails both assertions.
    #[test]
    fn the_password_variant_defaults_the_reveal_knobs_like_vue() {
        let props = InputProps::default();
        assert_eq!(props.password_trailing, PasswordTrailing::Eye);
        assert_eq!(props.reveal_trigger, PasswordRevealTrigger::Hold);
        assert_eq!(props.reveal_strategy, PasswordRevealStrategy::Filter);
        assert_eq!(props.reveal_auto_hide_ms, 8000);
        assert!(!props.password_visible);
        // `HkInput`'s own default for the password path.
        assert_eq!(
            props.placeholder_variant,
            PasswordPlaceholderVariant::Marquee
        );
        assert_eq!(props.host_password_strength, None);

        // See the test's MUT:11 note: this arm, not the default assertion
        // above, is what guards the knob. An explicit `false` keeps the dot
        // matrix even when the host supplies reveal content — Vue paints the
        // lane only while `revealing`, and the content alone is not an
        // instruction to reveal.
        use tairitsu_macros::rsx;
        let html = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            password_visible: false,
            password_reveal: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains("hk-pwd-reveal"), "{html}");
        assert!(!html.contains("host-reveal"), "{html}");
    }

    /// The reveal pair reaches the surface: a host that opens the field
    /// revealed gets the reveal lane on the rendered box, and the native input
    /// still stays `type="password"` (Vue's [D4]).
    ///
    /// MUT:7 — forwarding `visible: false` (or dropping `reveal_content`) leaves
    /// MUT:7 — the dot matrix only and the reveal-lane assertion fails.
    #[test]
    fn the_password_variant_renders_the_revealed_field() {
        use tairitsu_macros::rsx;

        let html = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            password_visible: true,
            password_reveal: Some(rsx! { span { class: "host-reveal", "hunter2" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(html.contains(r#"class="hk-pwd-reveal""#), "{html}");
        assert!(html.contains(r#"class="host-reveal""#), "{html}");
        assert!(html.contains(r#"type="password""#), "{html}");

        // Unrevealed (the default) shows the dots and no reveal lane.
        let hidden = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(!hidden.contains("hk-pwd-reveal"), "{hidden}");
        assert!(hidden.contains(r#"class="hk-pwd-dots""#), "{hidden}");
    }

    /// S0-C + F1: the password arm shares the SHELL, and the host's attrs reach
    /// the element Vue's spread names — the `<input class="hk-pwd-input">`
    /// (`HkPasswordSurface.tsx`: `{...restAttrs}` sits on the input). The
    /// `aria-label` from `hideLabel` rides the same spread, because a label on
    /// the box `div` names nothing while a textbox is named on the textbox.
    ///
    /// MUT:8b — dropping `surface_input_attrs.extend(..)` loses every host
    /// MUT:8b — attribute; MUT:F1 — putting `aria-label` back on the box
    /// MUT:8b — (`attrs` instead of `input_attrs`) fails the input-arm
    /// MUT:8b — assertions below, which read the INPUT element specifically.
    #[test]
    fn the_password_variant_keeps_the_shells_attrs_and_aria_label() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            label: Some("Password".to_string()),
            hide_label: true,
            attrs: vec![
                ("title".to_string(), "Needs 10 characters".to_string()),
                ("data-testid".to_string(), "signin-password".to_string()),
            ],
            ..Default::default()
        })
        .render_to_html();
        // The label and the caller's attrs land on the INPUT.
        let field = html
            .split('<')
            .find(|tag| tag.contains("hk-pwd-input"))
            .unwrap_or_else(|| panic!("no password input in {html}"));
        assert!(field.contains(r#"aria-label="Password""#), "{field}");
        assert!(field.contains(r#"title="Needs 10 characters""#), "{field}");
        assert!(
            field.contains(r#"data-testid="signin-password""#),
            "{field}"
        );
        assert!(field.contains(r#"type="password""#), "{field}");
        // `hideLabel` keeps the caption semantic: no visible label.
        assert!(!html.contains("hk-input-label"), "{html}");
        // …and the BOX div does not carry the name: an aria-label on a plain
        // div is not a name for the field.
        let pwd_box = html
            .split('<')
            .find(|tag| tag.contains("hk-pwd-box"))
            .unwrap_or_else(|| panic!("no password box in {html}"));
        assert!(!pwd_box.contains("aria-label"), "{pwd_box}");

        // Without `hideLabel` the caption renders and no aria-label is
        // invented (Vue passes undefined).
        let shown = Input(InputProps {
            variant: InputVariant::Password,
            label: Some("Password".to_string()),
            ..Default::default()
        })
        .render_to_html();
        assert!(shown.contains(r#"class="hk-input-label""#), "{shown}");
        assert!(!shown.contains(r#"aria-label="Password""#), "{shown}");
    }

    /// S1-a / R3-F3: a BARE password field is the surface alone — no wrapper,
    /// no caption, no message line — and keeps the host's class on its root.
    ///
    /// MUT:9 — without the `bare` early return the shell wraps the surface and
    /// MUT:9 — the `hk-input-wrapper` assertions below fail.
    #[test]
    fn a_bare_password_input_is_the_surface_alone() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            bare: true,
            class: "host".to_string(),
            label: Some("Password".to_string()),
            hint: Some("never rendered".to_string()),
            placeholder: Some("PIN".to_string()),
            ..Default::default()
        })
        .render_to_html();
        assert!(!html.contains("hk-input-wrapper"), "{html}");
        assert!(!html.contains("hk-input-label"), "{html}");
        assert!(!html.contains("hk-input-hint"), "{html}");
        // The surface itself, with the host class and no sheet class of the
        // native field.
        assert!(
            html.contains(r#"class="hk-pwd-box hk-pwd-box-md host""#),
            "{html}"
        );
        assert!(html.contains(r#"class="hk-pwd-input""#), "{html}");
        assert!(!html.contains("hk-input-element"), "{html}");
    }

    /// R1 S1-b: `submit_on_enter` is wired to the SURFACE's input — a
    /// modifier-free Enter there reaches the host's handler.
    ///
    /// MUT:10 — dropping `submit_on_enter: props.submit_on_enter.clone()` from
    /// MUT:10 — `password_surface_props` makes the counter stay 0.
    #[test]
    fn the_password_variant_forwards_the_submit_intent_to_the_input() {
        let presses = Rc::new(RefCell::new(0u32));
        let sink = Rc::clone(&presses);
        let node = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            submit_on_enter: Some(EventHandler::new(move |()| {
                *sink.borrow_mut() += 1;
            })),
            ..Default::default()
        });
        assert!(
            crate::testing::press_key_on(&node, "input", "hk-pwd-input", "Enter"),
            "no password field with a keydown listener is rendered"
        );
        assert_eq!(*presses.borrow(), 1, "Enter must reach submit_on_enter");
        // A modified Enter is not a submit (Vue's modifier set).
        let ctrl_sink = Rc::clone(&presses);
        let ctrl = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "hunter2".to_string(),
            submit_on_enter: Some(EventHandler::new(move |()| {
                *ctrl_sink.borrow_mut() += 1;
            })),
            ..Default::default()
        });
        crate::testing::press_key_with_ctrl_on(&ctrl, "input", "hk-pwd-input", "Enter");
        assert_eq!(*presses.borrow(), 1, "Ctrl+Enter must not submit");
    }

    /// R1 S1-c: `reveal_auto_hide_ms` reaches the surface THROUGH THE SHELL —
    /// a 2500ms toggle press on the rendered eye publishes `Some(2500)`, never
    /// the 8000 default, and `0` disables the clock (`None`).
    ///
    /// MUT:11 — hardcoding the forwarded line to `8000` leaves the surface at
    /// MUT:11 — its default while the caller asked for 2500: the model test
    /// MUT:11 — below fails on `Some(2500)`.
    #[test]
    fn the_password_variant_forwards_the_auto_hide_delay() {
        let arm = |ms: u32| {
            let seen = Rc::new(RefCell::new(Vec::<Option<u32>>::new()));
            let sink = Rc::clone(&seen);
            let node = Input(InputProps {
                variant: InputVariant::Password,
                model_value: "hunter2".to_string(),
                reveal_trigger: PasswordRevealTrigger::Toggle,
                reveal_auto_hide_ms: ms,
                on_password_auto_hide: Some(EventHandler::new(move |d: Option<u32>| {
                    sink.borrow_mut().push(d)
                })),
                ..Default::default()
            });
            assert!(
                crate::testing::press_on(&node, "button", "hk-pwd-eye"),
                "no eye with a press listener is rendered"
            );
            seen.borrow().clone()
        };
        assert_eq!(arm(2500), vec![Some(2500)], "the caller's delay must win");
        assert_eq!(arm(0), vec![None], "0 disables the auto-hide clock");
        assert_eq!(arm(8000), vec![Some(8000)]);
    }

    /// R2-3 / R1 S3: every size step maps onto the surface's own box modifier
    /// (Sm / Md / Lg), not just the default.
    ///
    /// MUT:12 — hardcoding `password_size(..)` to `Md` leaves Sm/Lg on the Md
    /// MUT:12 — class and fails the two non-default arms.
    #[test]
    fn the_password_variant_maps_every_size_step() {
        for (size, class) in [
            (InputSize::Small, "hk-pwd-box-sm"),
            (InputSize::Medium, "hk-pwd-box-md"),
            (InputSize::Large, "hk-pwd-box-lg"),
        ] {
            assert_eq!(password_size(size).class_name(), class);
            let html = Input(InputProps {
                variant: InputVariant::Password,
                size,
                ..Default::default()
            })
            .render_to_html();
            assert!(
                html.contains(&format!(r#"class="hk-pwd-box {class}""#)),
                "missing {class}: {html}"
            );
        }
    }

    /// R2-1: `host_password_strength` is forwarded — a host verdict REPLACES
    /// the built-in classifier (a weak-looking value still reads Strong).
    ///
    /// MUT:13 — dropping the `host_strength` line leaves the built-in verdict
    /// MUT:13 — (`weak`) and this assertion fails.
    #[test]
    fn the_password_variant_forwards_the_host_strength_verdict() {
        let html = Input(InputProps {
            variant: InputVariant::Password,
            model_value: "abc".to_string(),
            password_trailing: PasswordTrailing::Strength,
            host_password_strength: Some(PasswordLevel::Strong),
            ..Default::default()
        })
        .render_to_html();
        // "abc" is Weak under the built-in classifier; the host says Strong.
        assert!(html.contains(r#"data-level="strong""#), "{html}");
        assert!(!html.contains(r#"data-level="weak""#), "{html}");
    }

    /// The four affix slots reach the surface and Vue's precedence survives end
    /// to end: `#suffix` beats `#suffixIcon`, `#prefix` / `#prefixIcon` replace
    /// the lock glyph, each slot renders itself when alone, and a lone
    /// `#suffixIcon` still counts as a custom suffix (the surface's
    /// `hasCustomSuffix = suffix || suffix_icon`) so the eye stands down.
    ///
    /// X-2 (merge, then forward one) is NOT observable here, and that is a fact
    /// about the surface rather than a gap in this test: the surface resolves
    /// the pair itself (`suffix_provided` / `prefix_provided`), so
    /// `suffix: suffix.or(suffix_icon), suffix_icon: None` puts the same node in
    /// the same `.hk-pwd-suffix` wrapper and still trips `hasCustomSuffix`.
    /// MEASURED, not assumed — that exact mutation was applied and the suite
    /// stayed green, as did `suffix_icon: Some(empty_vnode())` alone. What the
    /// tests DO kill is a forward that loses the icon arm (`suffix_icon: None`
    /// without the merge): the `icon_only` arm below fails.
    ///
    /// MUT:14 — `suffix_icon: Some(empty_vnode())` (the icon arm silently
    /// MUT:14 — dropped) fails this test.

    #[test]
    fn the_password_variant_keeps_the_four_slots_unmerged() {
        use tairitsu_macros::rsx;

        let with_suffix = Input(InputProps {
            variant: InputVariant::Password,
            suffix: Some(rsx! { span { class: "caller-suffix", "s" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(with_suffix.contains("caller-suffix"), "{with_suffix}");
        assert!(
            with_suffix.contains(r#"class="hk-pwd-suffix""#),
            "{with_suffix}"
        );
        assert!(!with_suffix.contains("hk-pwd-eye"), "{with_suffix}");

        // `#suffix` beats `#suffixIcon`, exactly like the text branches.
        let both = Input(InputProps {
            variant: InputVariant::Password,
            suffix: Some(rsx! { span { class: "caller-suffix", "s" } }),
            suffix_icon: Some(rsx! { span { class: "caller-suffix-icon", "i" } }),
            ..Default::default()
        })
        .render_to_html();
        // The discriminator: with BOTH given, `#suffix` wins. A pre-merged
        // forward (`suffix.or(suffix_icon)`) cannot express "the slot wins over
        // the icon" for a caller that passes both — it reaches the surface as
        // ONE node and the loser is gone.
        assert!(
            text_after(&both, r#"class="hk-pwd-suffix""#)
                .map(|rest| rest.contains(r#"class="caller-suffix""#))
                .unwrap_or(false),
            "`#suffix` beats `#suffixIcon` in the surface: {both}"
        );
        assert!(!both.contains("caller-suffix-icon"), "{both}");

        // A prefix icon replaces the built-in lock glyph.
        let prefixed = Input(InputProps {
            variant: InputVariant::Password,
            prefix_icon: Some(rsx! { span { class: "caller-prefix", "p" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(prefixed.contains("caller-prefix"), "{prefixed}");
        assert!(
            prefixed.contains(r#"class="hk-pwd-lock hk-pwd-lock-empty hk-pwd-lock-custom""#),
            "the caller prefix stands the lock glyph down: {prefixed}"
        );

        // ── the lone-icon arm: THIS is the MUT:14 killer ─────────────────
        // The surface renders BOTH suffix slots through one `.hk-pwd-suffix`
        // wrapper, so a parent check cannot tell them apart (that is why the
        // X-2 merge is unobservable — see the docblock). What the ICON ARM
        // still proves is that the shell forwards `suffix_icon` at all: a lone
        // `#suffixIcon` renders itself here, and it counts as a custom suffix
        // (`hasCustomSuffix = hasSuffix || hasSuffixIcon`, Vue's own rule) so
        // the built-in eye stands down.
        //
        // MUT:14 is `suffix_icon: props.suffix_icon.clone()` replaced by
        // `Some(empty_vnode())`, i.e. the icon forward silently lost — the two
        // assertions below are what catch it. Do NOT read the X-2 paragraph in
        // the docblock as covering this: X-2 is the merge, MUT:14 is the drop.
        let icon_only = Input(InputProps {
            variant: InputVariant::Password,
            suffix_icon: Some(rsx! { span { class: "caller-suffix-icon", "i" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            icon_only.contains(r#"class="hk-pwd-suffix""#),
            "{icon_only}"
        );
        assert!(
            text_after(&icon_only, r#"class="hk-pwd-suffix""#)
                .map(|rest| rest.contains(r#"class="caller-suffix-icon""#))
                .unwrap_or(false),
            "the lone #suffixIcon renders itself: {icon_only}"
        );
        // …and it is a CUSTOM suffix: the surface's `hasCustomSuffix` (suffix
        // OR suffixIcon) stands the built-in eye down. MUT:14 (icon forward
        // replaced by an empty node) loses both assertions above this line.
        assert!(
            !icon_only.contains("hk-pwd-eye"),
            "a lone #suffixIcon counts as a custom suffix and stands the eye down: {icon_only}"
        );

        // An explicit `#suffix` also renders itself (and stands the eye down).
        let slot_only = Input(InputProps {
            variant: InputVariant::Password,
            suffix: Some(rsx! { span { class: "caller-suffix", "s" } }),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            text_after(&slot_only, r#"class="hk-pwd-suffix""#)
                .map(|rest| rest.contains(r#"class="caller-suffix""#))
                .unwrap_or(false),
            "the explicit #suffix renders itself: {slot_only}"
        );
        assert!(
            !slot_only.contains("hk-pwd-eye"),
            "an explicit #suffix stands the built-in eye down: {slot_only}"
        );

        // The prefix pair: the caller prefix replaces the lock GLYPH inside
        // `.hk-pwd-lock` (and marks the berth custom) — it never becomes the
        // lock box itself.
        assert!(
            prefixed.contains(r#"hk-pwd-lock-custom""#),
            "a caller prefix marks the lock berth custom: {prefixed}"
        );
        assert!(prefixed.contains(r#"class="caller-prefix""#), "{prefixed}");
        assert!(
            !prefixed.contains(r#"<rect x="3" y="11""#),
            "the built-in lock glyph stands down under a caller prefix: {prefixed}"
        );
    }

    /// The password variant intercepts Enter into `submit_on_enter` and hands
    /// every keystroke to `oninput` (Vue forwards both to the surface).
    ///
    /// MUT:0 — the element path wires a plain `type="text"` field, which this
    /// MUT:0 — helper never finds under `hk-pwd-input`.
    #[test]
    fn the_password_variant_forwards_the_value_and_the_submit_intent() {
        let received = Rc::new(RefCell::new(Vec::<String>::new()));
        let sink = Rc::clone(&received);
        let submits = Rc::new(RefCell::new(0u32));
        let submit_sink = Rc::clone(&submits);
        let node = Input(InputProps {
            variant: InputVariant::Password,
            oninput: Some(EventHandler::new(move |value: String| {
                sink.borrow_mut().push(value);
            })),
            submit_on_enter: Some(EventHandler::new(move |()| {
                *submit_sink.borrow_mut() += 1;
            })),
            ..Default::default()
        });
        assert!(
            crate::testing::type_into(&node, "input", "hk-pwd-input", "a", "hunter2"),
            "no password field with an input listener is rendered"
        );
        assert_eq!(*received.borrow(), vec!["hunter2".to_string()]);
    }

    /// The password variant needs TWO sheets, because the registry is keyed
    /// per component: the shell draws the wrapper / caption / message line
    /// (`hk-input`), the surface draws the box / lanes / eye (`password-surface`,
    /// registered by the `auth` feature).
    ///
    /// MUT:0b — deleting `PasswordSurfaceComponent::register(self)` from
    /// MUT:0b — `register_auth_components` (or `register_basic_components`, the
    /// MUT:0b — row this shell's own styles register in) leaves the matching
    /// MUT:0b — `has(..)` assertion false: the variant would render unstyled.
    #[test]
    fn both_sheets_are_what_the_password_variant_needs() {
        let css = InputComponent::styles();
        assert!(css.contains(".hk-input-wrapper"), "the shell sheet stays");
        let pwd = PasswordSurfaceComponent::styles();
        for needle in [
            ".hk-pwd-box",
            ".hk-pwd-dots",
            ".hk-pwd-input",
            ".hk-pwd-eye",
        ] {
            assert!(
                pwd.contains(needle),
                "missing {needle} in the surface sheet"
            );
        }
        // The shell's sheet must not have grown the surface's rules.
        assert!(
            !css.contains(".hk-pwd-box"),
            "the password box is the surface's sheet, not the input's"
        );

        let mut registry = crate::styled::StyleRegistry::default();
        registry.register_basic_components();
        registry.register_auth_components();
        assert!(
            registry.has("input"),
            "`variant = Password` still renders through the input shell's sheet"
        );
        assert!(
            registry.has("password-surface"),
            "the auth family must register the password surface's sheet"
        );
    }

    #[test]
    fn a_bare_textarea_branch_is_the_element_alone_too() {
        let html = Input(InputProps {
            bare: true,
            input_type: Some("textarea".to_string()),
            class: "notes".to_string(),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.starts_with("<textarea "),
            "the element is the root: {html}"
        );
        assert!(
            html.contains(r#"class="notes""#),
            "no sheet class on a bare field: {html}"
        );
        assert!(!html.contains("hk-input"), "{html}");
        // No class passed: no class attribute, like a host's own element.
        let plain = Input(InputProps {
            bare: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            plain.starts_with("<input "),
            "the element is the root: {plain}"
        );
        assert!(!plain.contains("class="), "{plain}");
    }
}
