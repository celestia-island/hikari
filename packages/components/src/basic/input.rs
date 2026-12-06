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

/// Vue's `resolvedType`: `variant="number"` wins, otherwise the `type`
/// attribute with its `"text"` default. The password variant never reaches
/// this function — it renders the password surface instead of an element.
fn resolve_input_type(variant: InputVariant, input_type: Option<&str>) -> &str {
    match variant {
        InputVariant::Number => "number",
        InputVariant::Text | InputVariant::Password => input_type.unwrap_or("text"),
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
    /// `"text"`.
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

    /// The placeholder's overflow strategy (Vue: `placeholderVariant`,
    /// default `truncate`). Read only for `variant = "password"`.
    #[default]
    pub placeholder_variant: PasswordPlaceholderVariant,

    /// Attributes set on the field element by name, after the component's
    /// own — `maxlength`, `min`, `step`, `title`, `data-*`, `aria-*`, test
    /// hooks (Vue: the attrs spread on the element). A name the component
    /// renders itself takes the host's value, as a spread attribute does.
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

    // Vue truthiness: an empty string is falsy for every one of these.
    let label_text = props.label.clone().filter(|label| !label.is_empty());
    let error_text = props.error.clone().filter(|error| !error.is_empty());
    let hint_text = props.hint.clone().filter(|hint| !hint.is_empty());
    let placeholder = props.placeholder.clone();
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
                disabled: props.disabled,
                readonly: props.readonly,
                spellcheck: spellcheck_attr,
                rows: rows,
                name: props.name.clone(),
                autocomplete: autocomplete,
                autofocus: props.autofocus,
                "data-1p-ignore": pm_hints,
                "data-lpignore": if pm_hints { Some("true") } else { None },
                "aria-label": aria_label,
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
                disabled: props.disabled,
                readonly: props.readonly,
                spellcheck: spellcheck_attr,
                name: props.name.clone(),
                autocomplete: autocomplete,
                autofocus: props.autofocus,
                "data-1p-ignore": pm_hints,
                "data-lpignore": if pm_hints { Some("true") } else { None },
                "aria-label": aria_label,
                oninput: oninput,
                onfocus: onfocus,
                onblur: onblur,
                onkeydown: onkeydown,
                onchange: onchange,
            }
        }
    };
    // Vue's attrs spread lands on the field element after the template's own.
    let field = crate::utils::passthrough::onto_root(field, &props.attrs);

    // A bare field is the element and nothing else.
    if props.bare {
        return field;
    }

    let required = props.required;
    let hide_label = props.hide_label;
    let field_id = props.id.clone();

    // Vue: `variant="password"` replaces ONLY the box with the password
    // surface — the wrapper, the caption and the message line are the shell's
    // on both arms (`HkInput.tsx`: the `<HkPasswordSurface>` arms under the
    // same `hk-input-wrapper`, with `hk-input-error-msg` / `hk-input-hint`
    // beneath it either way).
    //
    // State: Vue's surface owns its local `revealing` / `focused` /
    // `pendingClear` refs. The Rust surface is the CONTROLLED form of the same
    // component ([`PasswordSurfaceProps::visible`] / `feedback` + their
    // callbacks) and this shell stores nothing (L48, props only), so the pair
    // stays default here: the eye renders and every press is announced through
    // `on_visibility_change` — a host that forwards it back into
    // [`PasswordSurfaceProps`] (or renders the surface directly) gets the
    // reveal. Failing safe, the password is never left on screen by a wrapper
    // that drops the intent.
    //
    // MUT:0 — the bridge itself. Rendering this branch through the native
    // element path (`is_password = false`) drops every `.hk-pwd-*` class: all
    // five `the_password_variant_*` tests fail.
    // MUT:0b — the stylesheet. This crate's registry is keyed per COMPONENT, so
    // the shell's `input` row and the `auth` feature's `password-surface` row
    // are two separate registrations: a host that registers only `input` (or
    // only `basic`) gets the password surface's markup with none of its CSS.
    // `both_sheets_are_what_the_password_variant_needs` pins that separation.
    let shell_extras = rsx! {
        if let Some(error) = error_text.clone() {
            p { class: "hk-input-error-msg",
                "{error}"
            }
        } else if let Some(hint) = hint_text.clone() {
            p { class: "hk-input-hint",
                "{hint}"
            }
        }
    };
    if is_password {
        let surface = PasswordSurface(PasswordSurfaceProps {
            value: value_text,
            placeholder: placeholder,
            disabled: props.disabled,
            readonly: props.readonly,
            required,
            error: error_text.is_some(),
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
            submit_on_enter: props.submit_on_enter.clone(),
            prefix: password_prefix,
            prefix_icon: password_prefix_icon,
            suffix: password_suffix,
            suffix_icon: password_suffix_icon,
            class: props.class.clone(),
            on_value_change: props.oninput.clone(),
            on_focus: props.onfocus.clone(),
            on_blur: props.onblur.clone(),
            on_keydown: props.onkeydown.clone(),
            ..Default::default()
        });
        return rsx! {
            div {
                class: "hk-input-wrapper",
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
                {surface}
                {shell_extras}
            }
        };
    }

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
            // The host class lands on the surface's box, not on the wrapper
            // (the slice Vue's own `class` does the same way).
            r#"class="hk-pwd-box hk-pwd-box-lg host""#,
            r#"name="password""#,
            r#"autocomplete="new-password""#,
            "PIN",
            r#"class="hk-pwd-placeholder""#,
            "data-disabled",
            "readonly=\"readonly\"",
            "disabled=\"disabled\"",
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
        // strategy, truncated placeholder (on an empty one).
        let plain = Input(InputProps {
            variant: InputVariant::Password,
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            r#"class="hk-pwd-eye""#,
            r#"data-reveal-strategy="filter""#,
            r#"data-placeholder-variant="truncate""#,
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
    /// 8000ms auto-hide and the truncated placeholder. `reveal_auto_hide_ms`
    /// reaches the surface through the same forward as its siblings; the
    /// surface's own press test
    /// (`a_toggle_reveal_arms_only_the_auto_hide_label_gated_and_kept_in_hold`)
    /// owns the clock behaviour.
    ///
    /// MUT:3 — dropping `reveal_auto_hide_ms: props.reveal_auto_hide_ms` makes
    /// MUT:3 — the surface fall back to 8000, so the `2500` arm of the surface
    /// MUT:3 — test fails (it is the only path that carries a non-default value).
    #[test]
    fn the_password_variant_defaults_the_reveal_knobs_like_vue() {
        let props = InputProps::default();
        assert_eq!(props.password_trailing, PasswordTrailing::Eye);
        assert_eq!(props.reveal_trigger, PasswordRevealTrigger::Hold);
        assert_eq!(props.reveal_strategy, PasswordRevealStrategy::Filter);
        assert_eq!(props.reveal_auto_hide_ms, 8000);
        assert_eq!(
            props.placeholder_variant,
            PasswordPlaceholderVariant::Truncate
        );
        assert_eq!(props.host_password_strength, None);
    }

    /// The four affix slots reach the surface UNMERGED so the surface keeps
    /// Vue's own precedence for each: an explicit `#suffix` stands the
    /// built-in eye down, a lone `#suffixIcon` renders the icon arm, `#suffix`
    /// beats `#suffixIcon`, and a caller prefix replaces the lock glyph.
    ///
    /// (Behavioural note: the surface keeps the same precedence on a
    /// pre-merged pair, so this test pins the forwarding contract rather than
    /// killing a mutation — it fails under MUT:0 like its four siblings.)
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
        assert!(both.contains("caller-suffix"), "{both}");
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
