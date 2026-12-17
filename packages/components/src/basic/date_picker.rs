// hi-components/src/basic/date_picker.rs
// DatePicker — mirror of the canonical Vue `HkDatePicker`: the input-like
// trigger plus the calendar popout (day grid → month grid → year grid
// drill-down, month/year navigation, bounded days, Today footer).
//
// The stylesheet is the SAME sheet the Vue library ships
// (`packages/vue/src/components/HkDatePicker.scss`, vendored under
// `src/styles/vue-mirror/` and guarded by `tests/vue_mirror_drift_tests.rs`),
// compiled with `no_hash` so every `.hk-dp*` class name is literal and
// identical in both forms. Its `@use "./HkPickerPane"` target is mirrored too
// (`HkPickerPane.scss` = the shared fixed-size view stage + the
// `hk-picker-pane-*` keyframes this component's `data-dir` keys into).
//
// DOM contract (mirrors the Vue render output):
//
//   div.hk-dp [.is-disabled]                                (host class appended)
//     ── native branch (`native_on_mobile` + a mobile viewport) ──
//     input.hk-dp-native[type=date][value][min][max][disabled][aria-label]
//     ── custom branch ──
//     div.hk-dp-trigger.hk-dp-trigger-{sm|md} [.is-open]
//         [role=combobox][aria-haspopup=dialog][aria-expanded][aria-disabled]
//         [tabindex] [onclick] [onkeydown]
//       span.hk-dp-value [data-empty]                     {display | placeholder}
//       button.hk-dp-clear [type=button][tabindex=-1][aria-label]   (clearable && value && !disabled)
//         svg (the ✕ glyph)
//       span.hk-dp-icon
//         svg (the calendar glyph)
//     ── popup branch, only while open ──
//     div.hk-popover-panel.hk-dp-popover.hk-popover-bottom-start  (style: fixed geometry)
//       div.hk-dp-panel [.is-touch]
//         div.hk-dp-stage [data-dir=fwd|back]
//           div.hk-dp-pane
//             div.hk-dp-header
//               div.hk-dp-header-side [button.hk-dp-back] button.hk-dp-nav
//               div.hk-dp-title [button.hk-dp-title-btn]
//               div.hk-dp-header-side[data-side=right] > button.hk-dp-nav
//             ── days ──
//             div.hk-dp-weekdays > span.hk-dp-wd ×7
//             div.hk-dp-grid > button.hk-dp-cell
//                 [.is-out][.is-disabled][.is-selected][.is-today]
//                 [disabled][aria-label]
//             ── months / years ──
//             div.hk-dp-grid[data-variant=pick] > button.hk-dp-cell
//                 [data-variant=pick][.is-selected][.is-today]
//         div.hk-dp-footer > button.hk-btn.hk-btn-primary.hk-btn-sm
//
// State contract (the tairitsu 0.5.22 limit this wave works under): the Vue
// component keeps `open`, `viewYear`, `viewMonth`, `view`, `viewStack`,
// `drift` and `today` in local `ref`s. tairitsu has no per-instance component
// state — `use_signal` allocates a fresh signal per render and `use_state`
// shares ONE slot per component type — so the view refs are CONTROLLED here:
// [`DatePickerProps::view_state`] carries exactly Vue's five values and
// [`DatePickerProps::on_view_state_change`] emits the next one; every handler
// is a pure call on [`DatePickerViewState`] (`drill` / `back` / `shift_month`
// / `shift_year` / `pick_month` / `pick_year` / `reset` / `reanchored`), so
// the host stays a one-line reducer and the state machine is unit-testable.
// `open` is controlled too ([`DatePickerProps::on_open_change`]); `today` is
// an optional prop that falls back to the system time zone's today.
//
// Behaviour deltas vs Vue (documented):
//   * no `<Teleport>` and no popup-manager: the calendar renders in place
//     with the inline `position: fixed` geometry [`date_picker_popout_style`]
//     computes from the trigger rect (`anchor`), exactly the 6px
//     `bottom-start` placement Vue hard-codes for this picker. There is no
//     auto-flip and no viewport clamp — those need the MEASURED panel box,
//     and tairitsu 0.5.22 has no ref + measurement pairing; a trigger in the
//     bottom band should pass its own anchor.
//   * no mobile bottom sheet (`HPopover`'s `sheetOnMobile`): the sheet branch
//     is the popover's own chrome + history contract and is not mirrored in
//     this wave. The calendar keeps the `is-touch` enlargement marker when
//     the viewport is below 768px (Vue's `isTouch`), so the touch geometry
//     still applies.
//   * the panel reuses Vue's `.hk-popover-panel` chrome class (background,
//     border, shadow, padding): register the popover sheet alongside this one
//     — the crate's default `StyleRegistry` does — otherwise the panel keeps
//     only its own `.hk-dp-panel` box.
//   * the `<Transition name="hk-picker-pane">` view swap is instant: tairitsu
//     has no transition group, so the enter/leave classes are never applied
//     and Vue's focus-restore hook has no analogue. `data-dir` is still
//     emitted, so a host that adds the animation class animates the same
//     keyframes.
//   * the `modelValue` watcher (re-anchor the grid, drift back to the day
//     view) is the HOST's: [`DatePickerViewState::reanchored`] is exactly that
//     watcher, and [`DatePickerProps::on_view_state_change`] is how the host
//     writes the result back.
//   * `Intl.DateTimeFormat` does not exist on wasm32-wasip2: month and
//     weekday NAMES come from `hikari_i18n::dates` — a table generated from
//     CLDR, the same data `Intl` reads — and the segment order / separators
//     from a per-language table. See [`DateLocale`] for which CLDR context
//     (standalone vs format) each surface asks for.
//   * `min` / `max` compare as ISO day keys, exactly Vue's string comparison
//     (both props are normalized through the parser first, so an unparseable
//     bound drops out instead of pinning the whole grid).
//   * the trigger's Enter/Space/ArrowDown (open), Escape (close) and
//     Backspace/Delete (clear) keys are mirrored; the clear button keeps
//     Vue's `tabindex={-1}` and its keydown stop-propagation.
// Replaces the retired legacy `DatePicker` (a bare `<input type="date">` with
// an `hk-date-picker*` markup family, `format`/`readonly` props and no
// calendar at all).
//
// MIGRATION (this wave REPLACES the legacy Rust `DatePicker`): the old surface
// was `value/min/max/format/readonly/on_change/on_focus/on_blur`; the mirror is
// Vue's `DatePickerProps` — `model_value: Option<String>` (ISO `YYYY-MM-DD`),
// `placeholder`, `disabled`, `clearable`, `size`, `min`/`max` day keys,
// `locale`, `anchor`, `view_state`, and the `on_*` callbacks. Anything the old
// API exposed that Vue does not have is gone; hosts that need a formatter keep
// it on their side.

use hikari_i18n::dates::{DateVocabulary, date_vocabulary};
use hikari_i18n::{Language, t};
use hikari_icons::{Icon, MdiIcon};
use jiff::civil::Date;

use crate::basic::button::{Button, ButtonSize};
use crate::basic::date_tag::active_language;
use crate::platform;
use crate::prelude::*;
use crate::styled::StyledComponent;

pub struct DatePickerComponent;

/// The trigger rect the popout anchors against — the SAME rect contract the
/// anchored surfaces already share (`feedback::popover`), reused so the crate
/// keeps exactly one anchor shape.
pub type DatePickerAnchorRect = crate::feedback::PopoverAnchorRect;

// ── Vue's `ViewKind` ─────────────────────────────────────────────────────

/// Which grid the pane shows (Vue: `ViewKind`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum DatePickerView {
    #[default]
    Days,
    Months,
    Years,
}

impl DatePickerView {
    /// The Vue union token (`"days" | "months" | "years"`).
    pub fn token(self) -> &'static str {
        match self {
            DatePickerView::Days => "days",
            DatePickerView::Months => "months",
            DatePickerView::Years => "years",
        }
    }
}

/// The last view transition's direction (Vue's `drift` ref) — the
/// `hk-dp-stage[data-dir]` attribute the registered keyframes key off.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum DatePickerDrift {
    #[default]
    Fwd,
    Back,
}

impl DatePickerDrift {
    /// The Vue union token (`"fwd" | "back"`).
    pub fn token(self) -> &'static str {
        match self {
            DatePickerDrift::Fwd => "fwd",
            DatePickerDrift::Back => "back",
        }
    }
}

/// Trigger size step (Vue: `size`, default `"md"`).
#[derive(Clone, Copy, PartialEq, Eq, Debug, Default)]
pub enum DatePickerSize {
    Sm,
    #[default]
    Md,
}

impl DatePickerSize {
    /// The `hk-dp-trigger-{size}` modifier exactly as Vue emits it.
    pub fn class_name(self) -> &'static str {
        match self {
            DatePickerSize::Sm => "hk-dp-trigger-sm",
            DatePickerSize::Md => "hk-dp-trigger-md",
        }
    }
}

/// Vue's five view refs (`viewYear`, `viewMonth`, `view`, `viewStack`) plus
/// `drift`, bundled as ONE controlled value.
#[derive(Clone, PartialEq, Eq, Debug)]
pub struct DatePickerViewState {
    /// Vue: `viewYear`.
    pub year: i32,
    /// Vue: `viewMonth` (0-based inside Vue, 1-based here — the month number
    /// the ISO wire format uses).
    pub month: u32,
    /// Vue: `view`.
    pub view: DatePickerView,
    /// Vue: `viewStack`.
    pub stack: Vec<DatePickerView>,
    /// Vue: `drift`.
    pub drift: DatePickerDrift,
}

impl DatePickerViewState {
    /// Vue's initial state: the anchor date's month, the day view, an empty
    /// drill stack, forward drift.
    pub fn anchored(anchor: Date) -> Self {
        DatePickerViewState {
            year: date_picker_year(anchor),
            month: date_picker_month(anchor),
            view: DatePickerView::Days,
            stack: Vec::new(),
            drift: DatePickerDrift::Fwd,
        }
    }

    /// `resetView()` on a new anchor, KEEPING the drift direction — Vue's
    /// `toggle()` re-anchor (it only resets the drill, not `drift`).
    pub fn reset(self, anchor: Date) -> Self {
        DatePickerViewState {
            year: date_picker_year(anchor),
            month: date_picker_month(anchor),
            view: DatePickerView::Days,
            stack: Vec::new(),
            drift: self.drift,
        }
    }

    /// Vue's `watch(() => props.modelValue)`: re-anchor, drift BACK, and
    /// reset the drill-down (an external model change is a reset, not a
    /// drill).
    pub fn reanchored(self, anchor: Date) -> Self {
        DatePickerViewState {
            drift: DatePickerDrift::Back,
            ..self.reset(anchor)
        }
    }

    /// Vue's `drillTo(next)`: forward drift, push the current view.
    pub fn drill(self, next: DatePickerView) -> Self {
        let mut stack = self.stack;
        stack.push(self.view);
        DatePickerViewState {
            view: next,
            stack,
            drift: DatePickerDrift::Fwd,
            ..self
        }
    }

    /// Vue's `goBack()`: back drift, pop the stack (falling back to the day
    /// view).
    pub fn back(self) -> Self {
        let mut stack = self.stack;
        let view = stack.pop().unwrap_or(DatePickerView::Days);
        DatePickerViewState {
            view,
            stack,
            drift: DatePickerDrift::Back,
            ..self
        }
    }

    /// Vue's `shiftMonth(delta)`.
    pub fn shifted_month(self, delta: i32) -> Self {
        let (year, month) = shift_month(self.year, clamp_month(self.month), delta);
        DatePickerViewState {
            year,
            month,
            ..self
        }
    }

    /// Vue's `shiftYear(delta)`.
    pub fn shifted_year(self, delta: i32) -> Self {
        DatePickerViewState {
            year: self.year + delta,
            ..self
        }
    }

    /// Vue's `pickMonth(i)`: set the month, then go back a view.
    pub fn picked_month(self, month: u32) -> Self {
        DatePickerViewState {
            month: clamp_month(month),
            ..self
        }
        .back()
    }

    /// Vue's `pickYear(y)`: set the year, then go back a view.
    pub fn picked_year(self, year: i32) -> Self {
        DatePickerViewState { year, ..self }.back()
    }

    /// The month clamped into 1..=12 — the render path normalizes a
    /// host-owned value through this so a bad month can never produce an
    /// empty grid.
    pub fn clamped(self) -> Self {
        DatePickerViewState {
            month: clamp_month(self.month),
            ..self
        }
    }
}

// ── pure date math (the calendar's whole algebra) ────────────────────────

/// `YYYY-MM-DD` → a calendar date, or `None`.
///
/// Mirrors Vue's `parseISODate`: the pattern is exactly
/// `^\d{4}-\d{2}-\d{2}$` (unpadded input is rejected, like the regex) and a
/// rollover such as `2026-02-31` is rejected too (Vue's parser validates the
/// normalized date instead of letting `new Date` roll it into March).
pub fn parse_iso_date(value: &str) -> Option<Date> {
    let bytes = value.as_bytes();
    if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
        return None;
    }
    let digits = |range: std::ops::Range<usize>| -> Option<u32> {
        let slice = value.get(range)?;
        if !slice.bytes().all(|byte| byte.is_ascii_digit()) {
            return None;
        }
        slice.parse::<u32>().ok()
    };
    let year = digits(0..4)? as i32;
    let month = digits(5..7)?;
    let day = digits(8..10)?;
    date_picker_date(year, month, day)
}

/// `(year, month, day)` in the OUT-OF-RANGE form chrono rejected, so the
/// accepted set is unchanged: chrono took `1..=9999` while `civil::Date`
/// spans `-9999..=9999`, and the wire format here is a 4-digit `YYYY`.
fn date_picker_date(year: i32, month: u32, day: u32) -> Option<Date> {
    if !(1..=9999).contains(&year) {
        return None;
    }
    let year = i16::try_from(year).ok()?;
    let month = i8::try_from(month).ok()?;
    let day = i8::try_from(day).ok()?;
    Date::new(year, month, day).ok()
}

/// `civil::Date::year()` is `i16`; the picker's view state and props carry
/// `i32`. One widening point, so the two never drift into an `as` at a call
/// site.
pub(crate) fn date_picker_year(date: Date) -> i32 {
    i32::from(date.year())
}

/// `civil::Weekday`'s Sunday-zero offset is `i8`; the CLDR vocabulary indexes
/// with `u32` (`Sun = 0`).
fn date_picker_sunday_offset(date: Date) -> u32 {
    u32::from(date.weekday().to_sunday_zero_offset().unsigned_abs())
}

/// `civil::Date::month()` is `i8` (always `1..=12`); the view state and the
/// CLDR vocabulary carry `u32`.
pub(crate) fn date_picker_month(date: Date) -> u32 {
    u32::from(date.month().unsigned_abs())
}

/// `Date` → the `YYYY-MM-DD` wire format (Vue: `toISODate`).
pub fn to_iso_date(date: Date) -> String {
    format!("{}-{:02}-{:02}", date.year(), date.month(), date.day())
}

/// Gregorian leap-year rule.
pub fn is_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

/// Days in one month of one year (1-based month).
pub fn days_in_month(year: i32, month: u32) -> u32 {
    match clamp_month(month) {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        _ => {
            if is_leap_year(year) {
                29
            } else {
                28
            }
        }
    }
}

/// Clamp a month number into 1..=12.
pub fn clamp_month(month: u32) -> u32 {
    month.clamp(1, 12)
}

/// Clamp a day into the month's real length (`2024-02-31` → 29).
pub fn clamp_day(year: i32, month: u32, day: u32) -> u32 {
    let month = clamp_month(month);
    day.clamp(1, days_in_month(year, month))
}

/// The first year of the 12-year block a year belongs to (Vue:
/// `viewYear - (viewYear % 12)`).
pub fn year_block_start(year: i32) -> i32 {
    year - year.rem_euclid(12)
}

/// Vue's `shiftMonth`: the first of the shifted month, normalized through the
/// calendar (December + 1 → January of the next year).
pub fn shift_month(year: i32, month: u32, delta: i32) -> (i32, u32) {
    let month_index = clamp_month(month) as i32 - 1 + delta;
    let year_delta = month_index.div_euclid(12);
    let month = month_index.rem_euclid(12) + 1;
    (year + year_delta, month as u32)
}

/// The number of cells a month grid always renders (6 rows × 7 columns).
pub const MONTH_GRID_CELLS: usize = 42;

/// The REAL calendar days of a month grid (6 rows × 7 columns), starting on
/// the locale's first weekday — Vue's `cells` computed, one to one.
///
/// This yields at most [`MONTH_GRID_CELLS`] days and can yield FEWER: the
/// accepted input range is `1..=9999`, but December 9999's trailing row runs
/// into 10000, which `civil::Date` cannot represent. The missing tail is
/// padded by the RENDER as inert out-of-range cells
/// ([`date_picker_pad_cells`]) — never by repeating a real date, which would
/// draw a duplicate day button.
///
/// Walking the date and stopping at the range edge (the shape this function
/// started with after the `chrono` -> `jiff` swap) is what shortened that
/// month to 34 cells: chrono allowed year 10000, jiff does not.
pub fn month_grid(year: i32, month: u32, first_weekday: u32) -> Vec<Date> {
    let Some(first) = date_picker_date(year, clamp_month(month), 1) else {
        return Vec::new();
    };
    // Vue: `(first.getDay() - firstDay + 7) % 7` days of leading slack.
    let lead =
        (i32::from(first.weekday().to_sunday_zero_offset()) + 7 - (first_weekday % 7) as i32) % 7;
    let mut cells = Vec::with_capacity(MONTH_GRID_CELLS);
    // One linear walk over the grid's columns: cell `i` is `first` shifted by
    // `i - lead`, so the first `lead` cells are the previous month's tail.
    for index in 0..MONTH_GRID_CELLS as i32 {
        let offset = index - lead;
        match first
            .checked_add(jiff::Span::new().days(i64::from(offset)))
            .ok()
        {
            Some(date) => cells.push(date),
            // Off the end of `civil::Date` (only past December 9999): stop
            // and let the render pad the remainder with inert cells.
            None => break,
        }
    }
    cells
}

/// How many inert cells the render must append to fill a 42-cell grid.
pub fn date_picker_pad_cells(real_cells: usize) -> usize {
    MONTH_GRID_CELLS.saturating_sub(real_cells)
}

/// The 42 day cells of a locale's month grid (Vue: the `cells` computed, one
/// to one). A thin adapter on purpose: the render asks the LOCALE for its
/// first weekday instead of passing a constant, and a test can pin that
/// choice without mounting the component.
pub fn locale_month_grid(locale: &DateLocale, year: i32, month: u32) -> Vec<Date> {
    month_grid(year, month, locale.first_weekday())
}

/// A month cell's label in the month picker — a BARE month, so the CLDR
/// STANDALONE short shape (a composed date would use the format one).
pub fn month_pick_label(locale: &DateLocale, month: u32) -> String {
    locale.month_short_standalone(month)
}

/// The day view's title month — a BARE month, so the CLDR STANDALONE long
/// shape. The year is a separate control, the same split Vue renders.
pub fn day_view_month_label(locale: &DateLocale, month: u32) -> String {
    locale.month_long_standalone(month)
}

/// Decide what a native `<input type=date>` `change` should emit.
///
/// Returns what the event should emit, or `None` when the event must NOT
/// touch the model:
/// - an EMPTY value is a legitimate CLEAR (ledger L127 resolved: tairitsu
///   0.5.26 implements the `html-input-element` value getter, so the wire
///   delivers the real committed value — `""` means the user emptied the
///   input, and the model is told). Redesign history: on ≤0.5.25 the wire
///   was value-blind and this branch was a no-emission guard;
/// - an out-of-range or malformed value re-syncs to the model (Vue writes the
///   element value back; the controlled mirror emits nothing and the host
///   re-renders the prop).
///
/// A valid, allowed date yields `Some(Some(iso))` for `on_value_change`.
pub fn native_change_emission(
    raw: &str,
    min_key: Option<&str>,
    max_key: Option<&str>,
) -> Option<Option<String>> {
    if raw.is_empty() {
        // tairitsu 0.5.26 delivers the real committed value: an empty `raw`
        // is the user's clear, not a blind wire artefact.
        return Some(None);
    }
    let day = parse_iso_date(raw)?;
    if is_disabled_day(day, min_key, max_key) {
        return None;
    }
    Some(Some(to_iso_date(day)))
}

/// Is a day outside the inclusive `min` / `max` bounds? Both bounds are ISO
/// day keys (already normalized by the parser), and — exactly like Vue — the
/// comparison is a lexicographic string comparison, which is chronological
/// for zero-padded ISO dates.
pub fn is_disabled_day(day: Date, min_key: Option<&str>, max_key: Option<&str>) -> bool {
    let key = to_iso_date(day);
    if let Some(min_key) = min_key
        && key.as_str() < min_key
    {
        return true;
    }
    if let Some(max_key) = max_key
        && key.as_str() > max_key
    {
        return true;
    }
    false
}

/// The inline geometry that pins the `position: fixed` panel under its
/// trigger (Vue: the popup manager's `positionPanel` for the hard-coded
/// `bottom-start` placement, minus the measured flip/clamp pass).
pub fn date_picker_popout_style(anchor: DatePickerAnchorRect, offset: f64) -> String {
    format!(
        "position:fixed;left:{}px;top:{}px",
        anchor.x,
        anchor.y + anchor.height + offset
    )
}

// ── locale layer (the `Intl.DateTimeFormat` stand-in) ────────────────────

/// How a language writes a numeric date: the field order only.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum DateOrder {
    MonthDayYear,
    DayMonthYear,
    YearMonthDay,
}

/// The per-language date vocabulary the calendar needs.
///
/// Vue derives ALL of this from `Intl.DateTimeFormat` for the active locale
/// (month names, weekday names, header / display / aria-label shapes,
/// `Intl.Locale#weekInfo.firstDay`). wasm32-wasip2 has no `Intl`, so the
/// mirror splits the two halves:
///
///   * NAMES and FIRST WEEKDAY come from [`hikari_i18n::dates`] — a table
///     generated from CLDR (the same data `Intl` reads), frozen in the crate.
///     That replaced chrono's glibc `LC_TIME` mirror, which disagreed with
///     `Intl` in 154 cells across the eleven languages (leading spaces on nine
///     zh-Hant/ja/ko month abbreviations, genitive Russian months, Portuguese
///     abbreviations missing their dot, Arabic abbreviations collapsed to a
///     single letter) — the same locale rendered differently depending on
///     which half of the design system drew the calendar.
///   * ORDER and SEPARATORS come from the small per-language table this
///     module carries ([`DateOrder`] plus the CJK/Korean glue). That table is
///     an approximation of `Intl`'s `dateStyle: "medium"` / `{year, month}`
///     shapes, not a transcription: locales whose Intl form is numeric (de,
///     ja) or carries particles ("de", " г.") render the simplified shape
///     this crate has always rendered.
///
/// Context matters for the names: a header is a *standalone* month
/// ("октябрь 2024"), a composed date is the *format* shape ("6 октября
/// 2024"), and this type exposes one accessor per shape rather than letting a
/// call site pick the wrong one.
///
/// Digits stay Latin, which is what the bare `ar` tag resolves to
/// (`resolvedOptions().numberingSystem` is `latn`; only region tags such as
/// `ar-SA`/`ar-EG` select Arabic-Indic digits). No era / day-period suffix is
/// emitted.
#[derive(Clone, Copy, Debug)]
pub struct DateLocale {
    pub language: Language,
    /// The CLDR vocabulary: month / weekday names in both contexts, plus the
    /// locale's first weekday. `hikari_i18n::dates` owns the data.
    vocabulary: &'static DateVocabulary,
    pub order: DateOrder,
}

impl DateLocale {
    /// The locale's first weekday: 0 = Sunday … 6 = Saturday
    /// (`Intl.Locale#weekInfo.firstDay`, generated from CLDR).
    pub fn first_weekday(&self) -> u32 {
        self.vocabulary.first_weekday
    }

    /// Abbreviated month name standing on its own (a month picker cell, a
    /// chart axis marker): the CLDR *standalone* shape.
    pub fn month_short_standalone(&self, month: u32) -> String {
        self.vocabulary.month_short_standalone(month).to_string()
    }

    /// Full month name standing on its own — the calendar header
    /// ("октябрь 2024"): the CLDR *standalone* shape.
    pub fn month_long_standalone(&self, month: u32) -> String {
        self.vocabulary.month_long_standalone(month).to_string()
    }

    /// Abbreviated month name inside a composed date ("6 окт. 2024"): the
    /// CLDR *format* shape.
    pub fn month_short_format(&self, month: u32) -> String {
        self.vocabulary.month_short_format(month).to_string()
    }

    /// Full month name inside a composed date ("6 октября 2024"): the CLDR
    /// *format* shape.
    pub fn month_long_format(&self, month: u32) -> String {
        self.vocabulary.month_long_format(month).to_string()
    }

    /// The seven weekday labels of the grid's header row, rotated so the
    /// locale's first weekday comes first. `narrow` picks CLDR's narrow forms
    /// (`{weekday: "narrow"}`) over the abbreviations (`{weekday: "short"}`);
    /// the narrow forms are their own CLDR data, not the first letter of the
    /// abbreviation (Spanish Wednesday is `X`, not `m` — `m` collides with
    /// Tuesday).
    pub fn weekday_labels(&self, narrow: bool) -> Vec<String> {
        self.vocabulary
            .weekday_labels(narrow)
            .into_iter()
            .map(str::to_string)
            .collect()
    }

    /// The abbreviated weekday name of one weekday, `0 = Sunday … 6 = Saturday`
    /// — an INDEX, unlike its sibling [`Self::weekday_long`], which takes a
    /// date. Callers come from the heatmap rail, where the anchor is Monday.
    pub fn weekday_short(&self, weekday: u32) -> String {
        self.vocabulary.weekday_short(weekday).to_string()
    }

    /// The full weekday name of one date (Vue: `dateStyle: "full"`).
    pub fn weekday_long(&self, date: Date) -> String {
        self.vocabulary
            .weekday_long(date_picker_sunday_offset(date))
            .to_string()
    }

    /// The header title (Vue: `{year: "numeric", month: "long"}`).
    pub fn header_label(&self, year: i32, month: u32) -> String {
        let month = clamp_month(month);
        match self.language {
            Language::ChineseSimplified | Language::ChineseTraditional | Language::Japanese => {
                format!("{year}年{month}月")
            }
            Language::Korean => format!("{year}년 {month}월"),
            _ => format!("{} {year}", self.month_long_standalone(month)),
        }
    }

    /// The trigger's display text (Vue: `dateStyle: "medium"`).
    pub fn display_text(&self, date: Date) -> String {
        let month = self.month_short_format(date_picker_month(date));
        match self.language {
            Language::ChineseSimplified | Language::ChineseTraditional | Language::Japanese => {
                format!("{}年{}月{}日", date.year(), date.month(), date.day())
            }
            Language::Korean => format!("{}. {}. {}.", date.year(), date.month(), date.day()),
            _ => match self.order {
                DateOrder::MonthDayYear => {
                    format!("{month} {}, {}", date.day(), date.year())
                }
                DateOrder::DayMonthYear => {
                    format!("{} {month} {}", date.day(), date.year())
                }
                DateOrder::YearMonthDay => {
                    format!("{} {month} {}", date.year(), date.day())
                }
            },
        }
    }

    /// The MONTH + DAY medium text WITHOUT a year (Vue's `triggerDateTime`
    /// formatter: `{month: "short", day: "numeric"}`).
    pub fn short_text(&self, date: Date) -> String {
        let month = self.month_short_format(date_picker_month(date));
        match self.language {
            Language::ChineseSimplified | Language::ChineseTraditional | Language::Japanese => {
                format!("{}月{}日", date.month(), date.day())
            }
            Language::Korean => format!("{}월 {}일", date.month(), date.day()),
            _ => match self.order {
                DateOrder::MonthDayYear | DateOrder::YearMonthDay => {
                    format!("{month} {}", date.day())
                }
                DateOrder::DayMonthYear => format!("{} {month}", date.day()),
            },
        }
    }

    /// The day cell's `aria-label` (Vue: `dateStyle: "full"`).
    pub fn full_text(&self, date: Date) -> String {
        let weekday = self.weekday_long(date);
        let month = self.month_long_format(date_picker_month(date));
        match self.language {
            Language::ChineseSimplified | Language::ChineseTraditional | Language::Japanese => {
                format!(
                    "{}年{}月{}日{}",
                    date_picker_year(date),
                    date_picker_month(date),
                    date.day(),
                    weekday
                )
            }
            Language::Korean => format!(
                "{}년 {}월 {}일 {}",
                date_picker_year(date),
                date_picker_month(date),
                date.day(),
                weekday
            ),
            _ => match self.order {
                DateOrder::MonthDayYear => {
                    format!("{weekday}, {month} {}, {}", date.day(), date.year())
                }
                DateOrder::DayMonthYear => {
                    format!("{weekday} {} {month} {}", date.day(), date.year())
                }
                DateOrder::YearMonthDay => {
                    format!("{} {month} {weekday} {}", date.year(), date.day())
                }
            },
        }
    }
}

/// The locale snapshot of one hikari language.
pub fn date_locale(language: Language) -> DateLocale {
    // Only the SEGMENT ORDER lives here: it is grammar (which field first,
    // which glue character), not vocabulary. The names and the first weekday
    // come from the generated CLDR table, which is the single source the Vue
    // side's `Intl` shares.
    let order = match language {
        Language::English => DateOrder::MonthDayYear,
        Language::ChineseSimplified => DateOrder::YearMonthDay,
        Language::ChineseTraditional => DateOrder::YearMonthDay,
        Language::Japanese => DateOrder::YearMonthDay,
        Language::Korean => DateOrder::YearMonthDay,
        Language::French => DateOrder::DayMonthYear,
        Language::German => DateOrder::DayMonthYear,
        Language::Spanish => DateOrder::DayMonthYear,
        Language::Portuguese => DateOrder::DayMonthYear,
        Language::Russian => DateOrder::DayMonthYear,
        Language::Arabic => DateOrder::DayMonthYear,
        // `Language` is `#[non_exhaustive]`: a future variant compiles through
        // here and keeps the English order until its own row is added. No
        // in-tree test can reach this arm — an unlisted variant cannot be
        // constructed from outside the defining crate; the first language
        // added after this PR is its natural test.
        _ => DateOrder::MonthDayYear,
    };
    DateLocale {
        language,
        vocabulary: date_vocabulary(language),
        order,
    }
}

/// Today's calendar date in the SYSTEM time zone (Vue: `new Date()`,
/// refreshed on every open).
///
/// `ZonedDateTime::now()` resolves the host zone explicitly; the value matches
/// the old `Local::now()` on every target where a clock exists. On
/// `wasm32-unknown-unknown` it needs jiff's `js` feature — without it jiff
/// panics outright (see the workspace `jiff` declaration).
pub fn today_date() -> Date {
    jiff::ZonedDateTime::now().date()
}

// ── inline SVG (the two glyphs the Rust icon set does not carry) ─────────

/// lucide `calendar` — 15px, matching Vue's `size={15}`.
const CALENDAR_SVG: &str = r#"<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>"#;

/// lucide `x` — 14px, matching Vue's `size={14}` on the clear affordance.
const CLEAR_SVG: &str = r#"<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>"#;

/// lucide `arrow-left` — 15px, the header's back glyph. The Rust icon set has
/// no `ArrowLeft` (`MdiIcon` carries `ArrowRight` / `ArrowUp` only), so the
/// glyph travels as markup.
const ARROW_LEFT_SVG: &str = r#"<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>"#;

/// An SVG glyph's host element.
///
/// `dangerous_inner_html` SUPPRESSES an element's children (and an rsx `svg {}`
/// child lands in the HTML namespace in this host stack), so every inline SVG
/// rides a dedicated, childless `display:contents` host — the shape
/// `basic/fab.rs` established. `display:contents` keeps the wrapper out of
/// layout, so the glyph sits directly inside the styled box.
pub(crate) fn svg_host(svg: &'static str) -> VNode {
    VNode::Element(Box::new(
        VElement::new("div")
            .attr("style", "display:contents")
            .dangerous_inner_html(svg),
    ))
}

/// One header control: a `hk-dp-nav` chevron or the `hk-dp-back` arrow.
#[derive(Clone, Copy)]
pub(crate) enum DatePickerNavGlyph {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
}

pub(crate) fn date_picker_nav(
    class: &'static str,
    label: String,
    glyph: DatePickerNavGlyph,
    on_click: impl Fn(MouseEvent) + 'static,
) -> VNode {
    let glyph_node = match glyph {
        DatePickerNavGlyph::ArrowLeft => svg_host(ARROW_LEFT_SVG),
        DatePickerNavGlyph::ChevronLeft => rsx! {
            Icon { icon: MdiIcon::ChevronLeft, size: 16 }
        },
        DatePickerNavGlyph::ChevronRight => rsx! {
            Icon { icon: MdiIcon::ChevronRight, size: 16 }
        },
    };
    rsx! {
        button {
            class: class,
            "type": "button",
            "aria-label": label,
            onclick: on_click,
            {glyph_node}
        }
    }
}

// ── props ────────────────────────────────────────────────────────────────

#[define_props]
pub struct DatePickerProps {
    /// The selected date as an ISO `YYYY-MM-DD` string (Vue: `modelValue`,
    /// the native input's wire format, default `null`).
    pub model_value: Option<String>,

    /// Shown while the model is empty (Vue default: the translated
    /// "Pick a date").
    pub placeholder: Option<String>,

    #[default]
    pub disabled: bool,

    /// Vue default `true`: the ✕ affordance (and the Backspace/Delete path).
    #[default(true)]
    pub clearable: bool,

    #[default]
    pub size: DatePickerSize,

    /// Inclusive lower bound as an ISO date; earlier days render disabled.
    pub min: Option<String>,

    /// Inclusive upper bound as an ISO date; later days render disabled.
    pub max: Option<String>,

    /// Render the OS native `<input type="date">` on touch-sized viewports
    /// (Vue default `false` since 2026-10-11: no native controls anywhere).
    #[default]
    pub native_on_mobile: bool,

    // ── controlled state (Vue keeps all of these in local refs) ──────────
    /// Panel visibility (Vue: the local `open`).
    #[default]
    pub open: bool,

    /// Vue's `viewYear` / `viewMonth` / `view` / `viewStack` / `drift`.
    /// `None` derives the initial state from the model (or today), exactly
    /// Vue's `anchorDate` seed.
    pub view_state: Option<DatePickerViewState>,

    /// Vue's `today` ref (refresh it when opening so the today highlight and
    /// the footer button cannot go stale). `None` reads the system clock.
    pub today: Option<String>,

    /// The trigger rect the popout anchors against. Without it the panel
    /// keeps the fixed default position (Vue without an anchor).
    pub anchor: Option<DatePickerAnchorRect>,

    /// Gap between the trigger and the panel, in px (Vue hard-codes 6 here).
    #[default(6.0)]
    pub offset: f64,

    /// Appended to the root div, after `hk-dp`.
    #[default]
    pub class: String,

    /// Fires with the chosen ISO date, or `None` for a clear (Vue:
    /// `update:modelValue`).
    pub on_value_change: Option<EventHandler<Option<String>>>,

    /// Fires with the desired open state (Vue: Vue's local `open` writes).
    pub on_open_change: Option<EventHandler<bool>>,

    /// Fires with the next view state (the Rust-side stand-in for Vue's
    /// `viewYear` / `viewMonth` / `view` / `viewStack` / `drift` writes).
    pub on_view_state_change: Option<EventHandler<DatePickerViewState>>,
}

// ── the controlled event wiring ──────────────────────────────────────────

/// The controlled event wiring every layer shares: the current open flag, the
/// current view state, the bounds and the three callbacks, bundled so the
/// trigger, the header and the grids each build their closures from one
/// value.
#[derive(Clone)]
struct DatePickerWiring {
    disabled: bool,
    open: bool,
    state: DatePickerViewState,
    anchor_date: Date,
    today: Date,
    min_key: Option<String>,
    max_key: Option<String>,
    clearable: bool,
    has_value: bool,
    on_open_change: Option<EventHandler<bool>>,
    on_value_change: Option<EventHandler<Option<String>>>,
    on_view_state_change: Option<EventHandler<DatePickerViewState>>,
}

impl DatePickerWiring {
    fn request_open(&self, open: bool) {
        if let Some(handler) = self.on_open_change.as_ref() {
            handler.call(open);
        }
    }

    fn request_state(&self, state: DatePickerViewState) {
        if let Some(handler) = self.on_view_state_change.as_ref() {
            handler.call(state);
        }
    }

    fn request_value(&self, value: Option<String>) {
        if let Some(handler) = self.on_value_change.as_ref() {
            handler.call(value);
        }
    }

    /// Vue's `toggle()`: flip the panel, and on the opening edge re-anchor the
    /// grid to the model (the same arm that refreshes `today` in Vue — the
    /// host owns that value here).
    fn toggle(&self) {
        if self.disabled {
            return;
        }
        if self.open {
            self.request_open(false);
            return;
        }
        self.request_state(self.state.clone().reset(self.anchor_date));
        self.request_open(true);
    }

    /// Vue's `selectDay(d)`: reject a bounded day, emit the ISO key, close.
    fn commit_day(&self, day: Date) {
        if is_disabled_day(day, self.min_key.as_deref(), self.max_key.as_deref()) {
            return;
        }
        self.request_value(Some(to_iso_date(day)));
        self.request_open(false);
    }

    /// Vue's `jumpToday()`: re-anchor on today, reset the drill, select it.
    fn jump_today(&self) {
        if is_disabled_day(self.today, self.min_key.as_deref(), self.max_key.as_deref()) {
            return;
        }
        self.request_state(self.state.clone().reset(self.today));
        self.commit_day(self.today);
    }

    /// Vue's `onTriggerKeydown`, re-expressed in controlled terms.
    fn trigger_key(&self, event: KeyboardEvent) {
        if self.disabled {
            return;
        }
        match event.key.as_str() {
            "Enter" | " " | "ArrowDown" => {
                event.prevent_default();
                if !self.open {
                    self.toggle();
                }
            }
            "Escape" => {
                if self.open {
                    event.prevent_default();
                    self.request_open(false);
                }
            }
            // The keyboard path to the clear affordance (the ✕ is
            // mouse-oriented).
            "Backspace" | "Delete" if self.clearable && self.has_value => {
                event.prevent_default();
                self.request_value(None);
            }
            _ => {}
        }
    }
}

// ── the component ────────────────────────────────────────────────────────

#[component]
pub fn DatePicker(props: DatePickerProps) -> Element {
    let locale = date_locale(active_language());
    let selected = props.model_value.as_deref().and_then(parse_iso_date);
    let today = props
        .today
        .as_deref()
        .and_then(parse_iso_date)
        .unwrap_or_else(today_date);
    let anchor_date = selected.unwrap_or(today);
    let state = props
        .view_state
        .clone()
        .unwrap_or_else(|| DatePickerViewState::anchored(anchor_date))
        .clamped();
    let view_year = state.year;
    let view_month = state.month;
    let has_value = selected.is_some();
    let disabled = props.disabled;

    // Vue normalizes both bounds through the parser, so an unparseable bound
    // drops out instead of pinning the grid.
    let min_key = props
        .min
        .as_deref()
        .and_then(parse_iso_date)
        .map(to_iso_date);
    let max_key = props
        .max
        .as_deref()
        .and_then(parse_iso_date)
        .map(to_iso_date);

    let mut root_classes = String::from("hk-dp");
    if disabled {
        root_classes.push_str(" is-disabled");
    }
    if !props.class.is_empty() {
        root_classes.push(' ');
        root_classes.push_str(&props.class);
    }

    let is_mobile = platform::inner_width() < 768;
    let use_native = props.native_on_mobile && is_mobile;
    let is_touch = is_mobile && !use_native;

    let pick_date_label = t("hikari::datePicker.pickDate", "Pick a date");

    // ── native mobile branch ─────────────────────────────────────────
    if use_native {
        let native_value = props.model_value.clone().unwrap_or_default();
        let native_min = props.min.clone();
        let native_max = props.max.clone();
        let on_value_change = props.on_value_change.clone();
        let on_native_change = move |event: ChangeEvent| {
            // tairitsu 0.5.26 delivers the real committed value (ledger L127
            // resolved): "" is a genuine clear and flows through
            // `native_change_emission` as an emission, exactly like Vue.
            if let Some(emission) =
                native_change_emission(&event.value, min_key.as_deref(), max_key.as_deref())
                && let Some(handler) = on_value_change.as_ref()
            {
                handler.call(emission);
            }
        };
        let native_label = pick_date_label.clone();
        return rsx! {
            div { class: root_classes,
                input {
                    class: "hk-dp-native",
                    "type": "date",
                    value: native_value,
                    min: native_min,
                    max: native_max,
                    disabled: boolean_attr(disabled),
                    "aria-label": native_label,
                    onchange: on_native_change,
                }
            }
        };
    }

    // ── shared wiring ────────────────────────────────────────────────
    let wiring = DatePickerWiring {
        disabled,
        open: props.open,
        state: state.clone(),
        anchor_date,
        today,
        min_key: min_key.clone(),
        max_key: max_key.clone(),
        clearable: props.clearable,
        has_value,
        on_open_change: props.on_open_change.clone(),
        on_value_change: props.on_value_change.clone(),
        on_view_state_change: props.on_view_state_change.clone(),
    };

    // ── the opened calendar ──────────────────────────────────────────
    let layer = if props.open {
        let header = build_header(&wiring, &locale, view_year, view_month);
        let content = build_content(
            &wiring, &locale, view_year, view_month, selected, today, is_touch,
        );
        let jump_wiring = wiring.clone();
        let today_label = t("hikari::datePicker.today", "Today");
        let today_disabled =
            is_disabled_day(today, wiring.min_key.as_deref(), wiring.max_key.as_deref());
        let geometry = match props.anchor {
            Some(anchor) => date_picker_popout_style(anchor, props.offset),
            None => String::new(),
        };
        let mut panel_body_classes = String::from("hk-dp-panel");
        if is_touch {
            panel_body_classes.push_str(" is-touch");
        }
        Some(rsx! {
            div {
                class: "hk-popover-panel hk-dp-popover hk-popover-bottom-start",
                style: geometry,
                div { class: panel_body_classes,
                    div { class: "hk-dp-stage", "data-dir": state.drift.token(),
                        div { class: "hk-dp-pane",
                            {header}
                            {content}
                        }
                    }
                    div { class: "hk-dp-footer",
                        Button {
                            size: ButtonSize::Sm,
                            disabled: today_disabled,
                            onclick: Some(EventHandler::new(move |_event: MouseEvent| {
                                jump_wiring.jump_today();
                            })),
                            children: VNode::Text(VText::new(&today_label)),
                        }
                    }
                }
            }
        })
    } else {
        None
    };

    // ── trigger ──────────────────────────────────────────────────────
    let trigger_click_wiring = wiring.clone();
    let trigger_click = move |_event: MouseEvent| trigger_click_wiring.toggle();
    let trigger_key_wiring = wiring.clone();
    let trigger_keydown = move |event: KeyboardEvent| trigger_key_wiring.trigger_key(event);

    let display_text = match selected {
        Some(day) => locale.display_text(day),
        None => props
            .placeholder
            .clone()
            .unwrap_or_else(|| t("hikari::datePicker.placeholder", "Pick a date")),
    };

    let mut trigger_classes = String::from("hk-dp-trigger ");
    trigger_classes.push_str(props.size.class_name());
    if props.open {
        trigger_classes.push_str(" is-open");
    }

    let clear_wiring = wiring.clone();
    let clear_label = t("hikari::datePicker.clear", "Clear date");
    let clear_click = move |event: MouseEvent| {
        // Vue's `onClear` stops the trigger's own toggle from firing.
        event.stop_propagation();
        clear_wiring.request_value(None);
    };
    let clear_keydown = move |event: KeyboardEvent| event.stop_propagation();
    let show_clear = props.clearable && has_value && !disabled;
    let aria_disabled = if disabled {
        Some("true".to_string())
    } else {
        None
    };
    let aria_expanded = if props.open { "true" } else { "false" };
    let tabindex = if disabled { -1 } else { 0 };
    let value_empty = !has_value;

    rsx! {
        div { class: root_classes,
            div {
                class: trigger_classes,
                "role": "combobox",
                "aria-haspopup": "dialog",
                "aria-expanded": aria_expanded,
                "aria-disabled": aria_disabled,
                "tabindex": tabindex,
                onclick: trigger_click,
                onkeydown: trigger_keydown,
                span {
                    class: "hk-dp-value",
                    "data-empty": value_empty,
                    {display_text}
                }
                if show_clear {
                    button {
                        class: "hk-dp-clear",
                        "type": "button",
                        "tabindex": -1,
                        "aria-label": clear_label,
                        onclick: clear_click,
                        onkeydown: clear_keydown,
                        {svg_host(CLEAR_SVG)}
                    }
                }
                span { class: "hk-dp-icon",
                    {svg_host(CALENDAR_SVG)}
                }
            }
            if let Some(layer) = layer {
                {layer}
            }
        }
    }
}

/// The pane's header: the same three-column skeleton in every view (Vue's
/// `renderHeader`).
fn build_header(
    wiring: &DatePickerWiring,
    locale: &DateLocale,
    view_year: i32,
    view_month: u32,
) -> VNode {
    let state = &wiring.state;
    let back_label = t("hikari::datePicker.back", "Back");

    match state.view {
        DatePickerView::Years => {
            let start = year_block_start(view_year);
            let title = format!("{start}–{}", start + 11);
            let back_wiring = wiring.clone();
            let prev_wiring = wiring.clone();
            let next_wiring = wiring.clone();
            rsx! {
                div { class: "hk-dp-header",
                    div { class: "hk-dp-header-side",
                        {date_picker_nav(
                            "hk-dp-back",
                            back_label,
                            DatePickerNavGlyph::ArrowLeft,
                            move |_event: MouseEvent| back_wiring.request_state(back_wiring.state.clone().back()),
                        )}
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.prevYears", "Previous years"),
                            DatePickerNavGlyph::ChevronLeft,
                            move |_event: MouseEvent| prev_wiring.request_state(prev_wiring.state.clone().shifted_year(-12)),
                        )}
                    }
                    div { class: "hk-dp-title", {title} }
                    div { class: "hk-dp-header-side", "data-side": "right",
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.nextYears", "Next years"),
                            DatePickerNavGlyph::ChevronRight,
                            move |_event: MouseEvent| next_wiring.request_state(next_wiring.state.clone().shifted_year(12)),
                        )}
                    }
                }
            }
        }
        DatePickerView::Months => {
            let drill_wiring = wiring.clone();
            let back_wiring = wiring.clone();
            let prev_wiring = wiring.clone();
            let next_wiring = wiring.clone();
            rsx! {
                div { class: "hk-dp-header",
                    div { class: "hk-dp-header-side",
                        {date_picker_nav(
                            "hk-dp-back",
                            back_label,
                            DatePickerNavGlyph::ArrowLeft,
                            move |_event: MouseEvent| back_wiring.request_state(back_wiring.state.clone().back()),
                        )}
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.prevYear", "Previous year"),
                            DatePickerNavGlyph::ChevronLeft,
                            move |_event: MouseEvent| prev_wiring.request_state(prev_wiring.state.clone().shifted_year(-1)),
                        )}
                    }
                    div { class: "hk-dp-title",
                        button {
                            class: "hk-dp-title-btn",
                            "type": "button",
                            onclick: move |_event: MouseEvent| {
                                drill_wiring.request_state(drill_wiring.state.clone().drill(DatePickerView::Years));
                            },
                            {view_year.to_string()}
                        }
                    }
                    div { class: "hk-dp-header-side", "data-side": "right",
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.nextYear", "Next year"),
                            DatePickerNavGlyph::ChevronRight,
                            move |_event: MouseEvent| next_wiring.request_state(next_wiring.state.clone().shifted_year(1)),
                        )}
                    }
                }
            }
        }
        DatePickerView::Days => {
            let drill_wiring = wiring.clone();
            let prev_wiring = wiring.clone();
            let next_wiring = wiring.clone();
            let title = locale.header_label(view_year, view_month);
            rsx! {
                div { class: "hk-dp-header",
                    div { class: "hk-dp-header-side",
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.prevMonth", "Previous month"),
                            DatePickerNavGlyph::ChevronLeft,
                            move |_event: MouseEvent| prev_wiring.request_state(prev_wiring.state.clone().shifted_month(-1)),
                        )}
                    }
                    div { class: "hk-dp-title",
                        button {
                            class: "hk-dp-title-btn",
                            "type": "button",
                            onclick: move |_event: MouseEvent| {
                                drill_wiring.request_state(drill_wiring.state.clone().drill(DatePickerView::Months));
                            },
                            {title}
                        }
                    }
                    div { class: "hk-dp-header-side", "data-side": "right",
                        {date_picker_nav(
                            "hk-dp-nav",
                            t("hikari::datePicker.nextMonth", "Next month"),
                            DatePickerNavGlyph::ChevronRight,
                            move |_event: MouseEvent| next_wiring.request_state(next_wiring.state.clone().shifted_month(1)),
                        )}
                    }
                }
            }
        }
    }
}

/// The pane's body: the day grid (with its weekday row) or the month/year
/// pick grid (Vue's `renderContent`).
#[allow(clippy::too_many_arguments)]
fn build_content(
    wiring: &DatePickerWiring,
    locale: &DateLocale,
    view_year: i32,
    view_month: u32,
    selected: Option<Date>,
    today: Date,
    _is_touch: bool,
) -> VNode {
    match wiring.state.view {
        DatePickerView::Months => {
            let mut cells: Vec<VNode> = Vec::with_capacity(12);
            for month in 1..=12u32 {
                let is_selected = selected.is_some_and(|day| {
                    date_picker_year(day) == view_year && date_picker_month(day) == month
                });
                let is_today =
                    date_picker_year(today) == view_year && date_picker_month(today) == month;
                let mut class = String::from("hk-dp-cell");
                if is_selected {
                    class.push_str(" is-selected");
                }
                if is_today {
                    class.push_str(" is-today");
                }
                let label = month_pick_label(locale, month);
                let cell_wiring = wiring.clone();
                cells.push(rsx! {
                    button {
                        class: class,
                        "type": "button",
                        "data-variant": "pick",
                        onclick: move |_event: MouseEvent| {
                            cell_wiring.request_state(cell_wiring.state.clone().picked_month(month));
                        },
                        {label}
                    }
                });
            }
            rsx! {
                div { class: "hk-dp-grid", "data-variant": "pick",
                    {VNode::Fragment(cells)}
                }
            }
        }
        DatePickerView::Years => {
            let start = year_block_start(view_year);
            let mut cells: Vec<VNode> = Vec::with_capacity(12);
            for offset in 0..12 {
                let year = start + offset;
                let is_selected = selected.is_some_and(|day| date_picker_year(day) == year);
                let is_today = date_picker_year(today) == year;
                let mut class = String::from("hk-dp-cell");
                if is_selected {
                    class.push_str(" is-selected");
                }
                if is_today {
                    class.push_str(" is-today");
                }
                let cell_wiring = wiring.clone();
                cells.push(rsx! {
                    button {
                        class: class,
                        "type": "button",
                        "data-variant": "pick",
                        onclick: move |_event: MouseEvent| {
                            cell_wiring.request_state(cell_wiring.state.clone().picked_year(year));
                        },
                        {year}
                    }
                });
            }
            rsx! {
                div { class: "hk-dp-grid", "data-variant": "pick",
                    {VNode::Fragment(cells)}
                }
            }
        }
        DatePickerView::Days => {
            let weekday_labels = locale.weekday_labels(true);
            let weekdays: Vec<VNode> = weekday_labels
                .into_iter()
                .map(|label| {
                    rsx! {
                        span { class: "hk-dp-wd", {label} }
                    }
                })
                .collect();

            let cells = locale_month_grid(locale, view_year, view_month);
            let pad_cells = date_picker_pad_cells(cells.len());
            let mut day_buttons: Vec<VNode> = Vec::with_capacity(cells.len() + pad_cells);
            for day in cells {
                let out_of_month =
                    date_picker_month(day) != view_month || date_picker_year(day) != view_year;
                let day_disabled =
                    is_disabled_day(day, wiring.min_key.as_deref(), wiring.max_key.as_deref());
                let is_selected = selected == Some(day);
                let is_today = day == today;
                let mut class = String::from("hk-dp-cell");
                if out_of_month {
                    class.push_str(" is-out");
                }
                if day_disabled {
                    class.push_str(" is-disabled");
                }
                if is_selected {
                    class.push_str(" is-selected");
                }
                if is_today {
                    class.push_str(" is-today");
                }
                let aria_label = locale.full_text(day);
                let cell_wiring = wiring.clone();
                day_buttons.push(rsx! {
                    button {
                        class: class,
                        "type": "button",
                        disabled: boolean_attr(day_disabled),
                        "aria-label": aria_label,
                        onclick: move |_event: MouseEvent| cell_wiring.commit_day(day),
                        {u32::from(day.day().unsigned_abs())}
                    }
                });
            }
            // Past December 9999 the calendar has no representable day, so the
            // grid's final row is filled with inert out-of-month cells rather
            // than left ragged (or, worse, repeated real dates).
            for _ in 0..pad_cells {
                day_buttons.push(rsx! {
                    div { class: "hk-dp-cell is-out" }
                });
            }

            rsx! {
                div { class: "hk-dp-weekdays",
                    {VNode::Fragment(weekdays)}
                }
                div { class: "hk-dp-grid",
                    {VNode::Fragment(day_buttons)}
                }
            }
        }
    }
}

impl StyledComponent for DatePickerComponent {
    fn styles() -> &'static str {
        // The canonical Vue sheet, compiled verbatim (`no_hash` keeps the
        // `.hk-dp*` names literal so this CSS matches the Vue build). Its
        // `@use "./HkPickerPane"` resolves against the mirrored partial.
        tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkDatePicker.scss", no_hash }.0
    }

    fn name() -> &'static str {
        "date-picker"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn date(year: i32, month: u32, day: u32) -> Date {
        Date::new(year as i16, month as i8, day as i8).expect("valid test date")
    }

    // LEDGER L127 RESOLVED: an empty committed value is a REAL clear —
    // tairitsu 0.5.26 delivers it and the pure fn emits `Some(None)`, so the
    // host clears the model exactly like Vue. A regression to suppression
    // here would strand the mobile-native clear.
    #[test]
    fn native_change_emission_emits_the_empty_clear() {
        assert_eq!(
            native_change_emission("", None, None),
            Some(None),
            "an empty committed value clears the model"
        );
        assert_eq!(
            native_change_emission("", Some("2026-01-01"), None),
            Some(None),
            "the clear applies even with bounds"
        );
    }

    #[test]
    fn native_change_emission_still_parses_real_values() {
        assert_eq!(
            native_change_emission("2026-03-09", None, None),
            Some(Some("2026-03-09".to_owned()))
        );
    }

    #[test]
    fn native_change_emission_still_rejects_garbage_and_out_of_range() {
        assert_eq!(native_change_emission("not-a-date", None, None), None);
        assert_eq!(
            native_change_emission("2026-03-09", Some("2026-04-01"), None),
            None
        );
    }

    fn anchor() -> DatePickerAnchorRect {
        DatePickerAnchorRect {
            x: 100.0,
            y: 50.0,
            width: 40.0,
            height: 20.0,
        }
    }

    /// The drill path Vue's picker has (days → months → years), as the
    /// controlled state the host would hold.
    fn state_with_view(view: DatePickerView) -> DatePickerViewState {
        let seeded = DatePickerViewState::anchored(date(2024, 10, 6));
        match view {
            DatePickerView::Days => seeded,
            DatePickerView::Months => seeded.drill(DatePickerView::Months),
            DatePickerView::Years => seeded
                .drill(DatePickerView::Months)
                .drill(DatePickerView::Years),
        }
    }

    #[test]
    fn date_picker_props_default_matches_the_vue_props() {
        let props = DatePickerProps::default();
        assert_eq!(props.model_value, None);
        assert_eq!(props.placeholder, None);
        assert!(!props.disabled);
        assert!(props.clearable);
        assert_eq!(props.size, DatePickerSize::Md);
        assert_eq!(props.min, None);
        assert_eq!(props.max, None);
        assert!(!props.native_on_mobile);
        assert!(!props.open);
        assert!(props.view_state.is_none());
        assert!(props.today.is_none());
        assert!(props.anchor.is_none());
        assert_eq!(props.offset, 6.0);
        assert_eq!(props.class, "");
        assert!(props.on_value_change.is_none());
        assert!(props.on_open_change.is_none());
        assert!(props.on_view_state_change.is_none());
    }

    #[test]
    fn date_picker_size_and_view_tokens_match_vue() {
        assert_eq!(DatePickerSize::Sm.class_name(), "hk-dp-trigger-sm");
        assert_eq!(DatePickerSize::Md.class_name(), "hk-dp-trigger-md");
        assert_eq!(DatePickerView::Days.token(), "days");
        assert_eq!(DatePickerView::Months.token(), "months");
        assert_eq!(DatePickerView::Years.token(), "years");
        assert_eq!(DatePickerDrift::Fwd.token(), "fwd");
        assert_eq!(DatePickerDrift::Back.token(), "back");
    }

    #[test]
    fn date_picker_parses_and_formats_the_iso_wire_format() {
        assert_eq!(parse_iso_date("2024-10-06"), Some(date(2024, 10, 6)));
        assert_eq!(to_iso_date(date(2024, 10, 6)), "2024-10-06");
        // Single-digit figures are padded on the way out…
        assert_eq!(to_iso_date(date(987, 1, 6)), "987-01-06");
        // …and rejected on the way in (Vue's `^\d{4}-\d{2}-\d{2}$`).
        assert_eq!(parse_iso_date("2024-1-6"), None);
        assert_eq!(parse_iso_date("2024-10-06T00:00"), None);
        assert_eq!(parse_iso_date(""), None);
        // Rollovers are rejected instead of normalized into the next month.
        assert_eq!(parse_iso_date("2026-02-31"), None);
        assert_eq!(parse_iso_date("2026-13-01"), None);
        assert_eq!(parse_iso_date("2026-00-10"), None);
    }

    #[test]
    fn date_picker_month_lengths_and_clamping() {
        assert_eq!(days_in_month(2024, 2), 29);
        assert_eq!(days_in_month(2023, 2), 28);
        assert_eq!(days_in_month(2000, 2), 29);
        assert_eq!(days_in_month(1900, 2), 28);
        assert_eq!(days_in_month(2024, 4), 30);
        assert_eq!(days_in_month(2024, 12), 31);
        assert!(is_leap_year(2024) && !is_leap_year(2023));
        // Illegal month/day values are clamped, never silently wrapped.
        assert_eq!(clamp_month(0), 1);
        assert_eq!(clamp_month(13), 12);
        assert_eq!(clamp_day(2024, 2, 31), 29);
        assert_eq!(clamp_day(2023, 2, 0), 1);
        assert_eq!(clamp_day(2024, 4, 31), 30);
    }

    #[test]
    fn date_picker_month_and_year_arithmetic() {
        // Vue's shiftMonth normalizes through the calendar.
        assert_eq!(shift_month(2024, 1, -1), (2023, 12));
        assert_eq!(shift_month(2024, 12, 1), (2025, 1));
        assert_eq!(shift_month(2024, 10, 0), (2024, 10));
        assert_eq!(shift_month(2024, 6, -18), (2022, 12));
        // The 12-year block a year sits in (Vue: `year - year % 12`).
        assert_eq!(year_block_start(2024), 2016);
        assert_eq!(year_block_start(2016), 2016);
        assert_eq!(year_block_start(2023), 2016);
        // Vue: `viewYear - (viewYear % 12)` → 2027 - 11 = 2016.
        assert_eq!(year_block_start(2027), 2016);
    }

    #[test]
    fn date_picker_grid_starts_on_the_locale_weekday() {
        // 2024-02-01 is a Thursday.
        let sunday_first = month_grid(2024, 2, 0);
        assert_eq!(sunday_first.len(), 42);
        assert_eq!(sunday_first[0], date(2024, 1, 28)); // a Sunday
        assert_eq!(sunday_first[4], date(2024, 2, 1));
        assert_eq!(sunday_first[41], date(2024, 3, 9));
        // Monday-first locales shift the whole grid by one day.
        let monday_first = month_grid(2024, 2, 1);
        assert_eq!(monday_first[0], date(2024, 1, 29));
        assert_eq!(monday_first[3], date(2024, 2, 1));
        // A month that starts on the locale's first weekday has no slack.
        // 2024-09-01 is a Sunday.
        let september = month_grid(2024, 9, 0);
        assert_eq!(september[0], date(2024, 9, 1));
        // Every month of a leap year fills exactly six rows.
        for month in 1..=12u32 {
            assert_eq!(month_grid(2024, month, 0).len(), 42, "month {month}");
        }
    }

    /// The grid is 42 cells at the range edges, and never repeats a real day.
    ///
    /// Two separate regressions meet here. First: December 9999's trailing row
    /// runs into 10000, which `civil::Date` cannot represent, so `month_grid`
    /// yields FEWER real days there — chrono allowed year 10000 and produced a
    /// full 6x7 (measured: 42 cells), jiff cannot, so the render pads the row
    /// with inert cells. Second, and the reason this test checks uniqueness:
    /// a padding scheme that substitutes the anchor date for unrepresentable
    /// cells still returns 42 cells but repeats a real one — measured 42 cells
    /// with **34 unique** cells on Sunday-first (8 duplicates) and **33 unique**
    /// on Monday-first (9 duplicates), because the two locales leave a
    /// different number of REAL cells inside the grid. ("34 cells" is the
    /// whole row: 3 of them are the previous month's tail, 31 are December's.)
    /// The grid must never duplicate, whatever the count.
    #[test]
    fn date_picker_grid_pads_at_the_range_edges_without_repeating_days() {
        for (year, month) in [(9999, 12u32), (9999, 1), (1, 1), (1, 12), (9999, 2)] {
            // Both locale orders: the leading slack differs, and so does the
            // number of representable cells the grid can hold.
            for first_weekday in [0u32, 1] {
                let cells = month_grid(year, month, first_weekday);
                let label = format!("grid({year}-{month:02}, fw={first_weekday})");
                let unique: std::collections::BTreeSet<_> = cells.iter().copied().collect();
                assert_eq!(
                    unique.len(),
                    cells.len(),
                    "{label} repeats a real day: {cells:?}"
                );
                assert!(
                    cells.len() <= MONTH_GRID_CELLS,
                    "{label} must never exceed the grid size"
                );
                // The month's own first day is in the grid and the leading
                // slack is under one week.
                let first = date(year, month, 1);
                let start = cells.iter().position(|cell| *cell == first);
                assert!(start.is_some(), "{label} must contain its 1st");
                assert!(
                    start.unwrap() < 7,
                    "{label} leading slack must be under one week"
                );
            }
        }
        // The edge really does under-fill, and the render is what pads it.
        let december_9999 = month_grid(9999, 12, 0);
        assert_eq!(december_9999.len(), 34);
        assert_eq!(date_picker_pad_cells(december_9999.len()), 8);
        assert_eq!(
            december_9999.len() + date_picker_pad_cells(december_9999.len()),
            MONTH_GRID_CELLS
        );
        // The last representable day is still in it; nothing past it is.
        assert_eq!(december_9999.last().copied(), Some(date(9999, 12, 31)));
        // An ordinary month fills the grid itself, so the padding stays zero
        // and the edge path cannot have replaced the normal one. 2024-03-01
        // is a Friday: a Sunday-first grid opens on 2024-02-25 and its 42nd
        // cell is 2024-04-06.
        let march = month_grid(2024, 3, 0);
        assert_eq!(march.len(), MONTH_GRID_CELLS);
        assert_eq!(date_picker_pad_cells(march.len()), 0);
        assert_eq!(march[0], date(2024, 2, 25));
        assert_eq!(march[41], date(2024, 4, 6));
    }

    /// `parse_iso_date` keeps the `1..=9999` range the picker's other paths
    /// enforce, so year `0` (which `civil::Date` can represent) cannot enter
    /// through the ISO wire.
    #[test]
    fn date_picker_parse_iso_date_rejects_the_year_zero_the_range_excludes() {
        assert_eq!(parse_iso_date("2024-10-06"), Some(date(2024, 10, 6)));
        assert_eq!(parse_iso_date("0001-01-01"), Some(date(1, 1, 1)));
        assert_eq!(parse_iso_date("9999-12-31"), Some(date(9999, 12, 31)));
        // `civil::Date` itself would take both of these.
        assert_eq!(parse_iso_date("0000-01-01"), None);
        // Width and separators are unchanged.
        assert_eq!(parse_iso_date("2024-1-6"), None);
        assert_eq!(parse_iso_date("2024-02-31"), None);
    }

    #[test]
    fn date_picker_bounds_compare_as_iso_day_keys() {
        let day = date(2024, 10, 6);
        assert!(!is_disabled_day(day, None, None));
        assert!(!is_disabled_day(
            day,
            Some("2024-10-06"),
            Some("2024-10-06")
        ));
        assert!(is_disabled_day(day, Some("2024-10-07"), None));
        assert!(!is_disabled_day(day, Some("2024-10-05"), None));
        assert!(is_disabled_day(day, None, Some("2024-10-05")));
        assert!(!is_disabled_day(day, None, Some("2024-10-07")));
        // The year boundary is where a naive comparison breaks.
        assert!(is_disabled_day(
            date(2023, 12, 31),
            Some("2024-01-01"),
            None
        ));
        assert!(is_disabled_day(date(2025, 1, 1), None, Some("2024-12-31")));
    }

    #[test]
    fn date_picker_view_state_mirrors_the_vue_refs() {
        let seeded = DatePickerViewState::anchored(date(2024, 10, 6));
        assert_eq!((seeded.year, seeded.month), (2024, 10));
        assert_eq!(seeded.view, DatePickerView::Days);
        assert!(seeded.stack.is_empty());
        assert_eq!(seeded.drift, DatePickerDrift::Fwd);

        // days → months → years, and back again pops the stack.
        let drilled = seeded.clone().drill(DatePickerView::Months);
        assert_eq!(drilled.view, DatePickerView::Months);
        assert_eq!(drilled.stack, vec![DatePickerView::Days]);
        assert_eq!(drilled.drift, DatePickerDrift::Fwd);
        let drilled = drilled.drill(DatePickerView::Years);
        assert_eq!(
            drilled.stack,
            vec![DatePickerView::Days, DatePickerView::Months]
        );
        let back = drilled.clone().back();
        assert_eq!(back.view, DatePickerView::Months);
        assert_eq!(back.drift, DatePickerDrift::Back);
        let back = back.back();
        assert_eq!(back.view, DatePickerView::Days);
        // One more back stays on the day view.
        assert_eq!(back.back().view, DatePickerView::Days);

        // Navigation.
        assert_eq!(seeded.clone().shifted_month(-1).month, 9);
        let december = DatePickerViewState::anchored(date(2024, 12, 6)).shifted_month(1);
        assert_eq!((december.year, december.month), (2025, 1));
        assert_eq!(seeded.clone().shifted_year(-1).year, 2023);

        // Picking a month/year lands back on the parent view.
        let picked = seeded
            .clone()
            .drill(DatePickerView::Months)
            .drill(DatePickerView::Years)
            .picked_year(2019);
        assert_eq!(picked.year, 2019);
        assert_eq!(picked.view, DatePickerView::Months);
        let picked = picked.picked_month(3);
        assert_eq!(picked.month, 3);
        assert_eq!(picked.view, DatePickerView::Days);

        // `reset` keeps the drift, `reanchored` forces it back.
        let back_drift = seeded.clone().back();
        let reset = back_drift.clone().reset(date(2020, 1, 1));
        assert_eq!((reset.year, reset.month), (2020, 1));
        assert_eq!(reset.drift, DatePickerDrift::Back);
        let reanchored = seeded.reanchored(date(2020, 1, 1));
        assert_eq!(reanchored.drift, DatePickerDrift::Back);
        assert_eq!(reanchored.view, DatePickerView::Days);
        // A host-owned month outside 1..=12 is clamped on the render path.
        let clamped = DatePickerViewState {
            month: 42,
            ..DatePickerViewState::anchored(date(2024, 10, 6))
        }
        .clamped();
        assert_eq!(clamped.month, 12);
    }

    #[test]
    fn date_picker_popout_geometry_is_bottom_start() {
        assert_eq!(
            date_picker_popout_style(anchor(), 6.0),
            "position:fixed;left:100px;top:76px"
        );
        assert_eq!(
            date_picker_popout_style(anchor(), 0.0),
            "position:fixed;left:100px;top:70px"
        );
    }

    #[test]
    fn date_picker_locale_names_and_shapes() {
        let english = date_locale(Language::English);
        assert_eq!(english.first_weekday(), 0);
        assert_eq!(english.month_short_standalone(10), "Oct");
        assert_eq!(english.month_long_standalone(10), "October");
        // In a composed date English keeps the same shapes.
        assert_eq!(english.month_short_format(10), "Oct");
        assert_eq!(english.month_long_format(10), "October");
        assert_eq!(english.header_label(2024, 10), "October 2024");
        assert_eq!(english.display_text(date(2024, 10, 6)), "Oct 6, 2024");
        assert_eq!(
            english.full_text(date(2024, 10, 6)),
            "Sunday, October 6, 2024"
        );
        // Narrow weekday labels, Sunday first (Vue's `weekday: "narrow"`).
        assert_eq!(
            english.weekday_labels(true),
            vec!["S", "M", "T", "W", "T", "F", "S"]
        );

        // zh-Hans: year first, no separators inside the header. The grid is
        // MONDAY-first — CLDR says so, and the Vue side reads the same value
        // from `Intl.Locale#weekInfo`, so this used to disagree with Vue.
        let chinese = date_locale(Language::ChineseSimplified);
        assert_eq!(chinese.first_weekday(), 1);
        assert_eq!(chinese.weekday_labels(false)[0], "周一");
        assert_eq!(chinese.header_label(2024, 10), "2024年10月");
        assert_eq!(chinese.display_text(date(2024, 10, 6)), "2024年10月6日");
        assert!(
            chinese
                .full_text(date(2024, 10, 6))
                .starts_with("2024年10月6日")
        );

        // fr: Monday-first, day-first date. Narrow names are CLDR's, so they
        // are upper case (`L` for lundi) — glibc gave lower case.
        let french = date_locale(Language::French);
        assert_eq!(french.first_weekday(), 1);
        assert_eq!(french.weekday_labels(true)[0], "L");
        assert_eq!(french.display_text(date(2024, 10, 6)), "6 oct. 2024");

        // ko: dotted medium form.
        let korean = date_locale(Language::Korean);
        assert_eq!(korean.display_text(date(2024, 10, 6)), "2024. 10. 6.");

        // ru: day-first, and the abbreviation carries CLDR's dot ("окт." —
        // glibc gave the bare "окт"). The header uses the STANDALONE month
        // while a composed date uses the FORMAT one: "октябрь 2024" vs
        // "6 октября 2024" — glibc only had the genitive, which is what made
        // the header read "октября 2024".
        let russian = date_locale(Language::Russian);
        assert_eq!(russian.display_text(date(2024, 10, 6)), "6 окт. 2024");
        assert_eq!(russian.header_label(2024, 10), "октябрь 2024");
        assert!(russian.full_text(date(2024, 10, 6)).contains("октября"));

        // es: CLDR's narrow Wednesday is `X` (disambiguated from `M` martes),
        // not the first letter of the abbreviation.
        let spanish = date_locale(Language::Spanish);
        assert_eq!(spanish.weekday_labels(true)[2], "X");
    }

    /// The RENDER asks the locale for these shapes — the adapter unit tests
    /// pin the choice, this pins that the render actually calls them. The
    /// thread-local i18n context is set for this test thread only (libtest
    /// gives each test its own thread), so the German names cannot leak into
    /// the English cases around it.
    #[test]
    fn date_picker_renders_the_months_view_in_the_active_locale() {
        hikari_i18n::provide_i18n(hikari_i18n::Language::German, hikari_i18n::I18nKeys::new());
        let html = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(
                DatePickerViewState::anchored(date(2024, 10, 6)).drill(DatePickerView::Months),
            ),
            ..Default::default()
        })
        .render_to_html();
        // Standalone short months: the cell for January is "Jan", never the
        // in-date "Jan." — a bypassed adapter would print the latter.
        assert!(
            html.contains(">Jan<"),
            "German month cell must use the standalone shape"
        );
        assert!(
            !html.contains(">Jan.<"),
            "the in-date shape must not reach the month grid"
        );

        // The day grid asks the locale for its first weekday: zh-Hans is
        // Monday-first, so October 2024 opens on 2024-09-30, not 09-29.
        hikari_i18n::provide_i18n(
            hikari_i18n::Language::ChineseSimplified,
            hikari_i18n::I18nKeys::new(),
        );
        let grid = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(DatePickerViewState::anchored(date(2024, 10, 6))),
            ..Default::default()
        })
        .render_to_html();
        // Each cell carries the day's full date as its aria-label, so the
        // grid's opening cell is observable: Monday-first opens on 2024-09-30
        // and therefore contains no 2024-09-29 cell at all.
        assert!(
            grid.contains("2024年9月30日"),
            "zh-Hans grid contains its Monday-first opening cell"
        );
        assert!(
            !grid.contains("2024年9月29日"),
            "a Sunday-first grid would start on 2024-09-29"
        );

        // The weekday row asks for the NARROW shape (Vue's `{weekday:narrow}`).
        // English makes that observable: narrow is "S,M,T,W,T,F,S", short is
        // "Sun,Mon,…".
        hikari_i18n::provide_i18n(hikari_i18n::Language::English, hikari_i18n::I18nKeys::new());
        let english_grid = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(DatePickerViewState::anchored(date(2024, 10, 6))),
            ..Default::default()
        })
        .render_to_html();
        assert!(
            english_grid.contains("hk-dp-wd"),
            "the date picker renders a weekday row"
        );
        assert!(
            !english_grid.contains(">Sun<"),
            "the date picker row is narrow, not short"
        );
    }

    #[test]
    fn date_picker_renders_the_closed_trigger() {
        let html = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            "hk-dp",
            "hk-dp-trigger",
            "hk-dp-trigger-md",
            "hk-dp-value",
            "hk-dp-clear",
            "hk-dp-icon",
            "role=\"combobox\"",
            "aria-haspopup=\"dialog\"",
            "aria-expanded=\"false\"",
            "tabindex=\"0\"",
            "Oct 6, 2024",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // A closed picker has no calendar in the tree.
        assert!(!html.contains("hk-dp-panel"), "{html}");
        assert!(!html.contains("hk-dp-cell"), "{html}");
    }

    #[test]
    fn date_picker_renders_the_open_calendar() {
        let html = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            anchor: Some(anchor()),
            ..Default::default()
        })
        .render_to_html();
        for needle in [
            // The panel chain (Vue's `.hk-dp-popover.hk-popover-panel` pair).
            "hk-popover-panel",
            "hk-dp-popover",
            "hk-popover-bottom-start",
            "position:fixed;left:100px;top:76px",
            "hk-dp-panel",
            "hk-dp-stage",
            "data-dir=\"fwd\"",
            "hk-dp-pane",
            // The day view: header + weekday row + the six-row grid.
            "hk-dp-header",
            "hk-dp-header-side",
            "hk-dp-title-btn",
            "hk-dp-weekdays",
            "hk-dp-wd",
            "hk-dp-grid",
            "hk-dp-cell",
            "hk-dp-footer",
            "hk-btn",
        ] {
            assert!(html.contains(needle), "missing {needle}: {html}");
        }
        // 42 day cells + one selected cell + one today cell.
        assert_eq!(html.matches("hk-dp-cell").count(), 42, "{html}");
        assert_eq!(html.matches("is-selected").count(), 1, "{html}");
        // The selected day carries its full-date aria-label.
        assert!(html.contains("Sunday, October 6, 2024"), "{html}");
    }

    #[test]
    fn date_picker_renders_the_month_and_year_grids() {
        let months = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(state_with_view(DatePickerView::Months)),
            ..Default::default()
        })
        .render_to_html();
        assert!(months.contains("hk-dp-grid"), "{months}");
        // One pick grid + its twelve month cells.
        assert_eq!(months.matches("data-variant=\"pick\"").count(), 13);
        assert!(months.contains("is-selected"), "{months}");
        // The month view's header drills into the year grid.
        assert!(months.contains("hk-dp-back"), "{months}");

        let years = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(state_with_view(DatePickerView::Years)),
            ..Default::default()
        })
        .render_to_html();
        // The 12-year block around 2024 is 2016 … 2027, rendered as a dash
        // separated title.
        assert!(years.contains("2016–2027"), "{years}");
        assert_eq!(years.matches("data-variant=\"pick\"").count(), 13);
    }

    /// The RENDER pads the short grid — deleting the pad loop must be visible.
    ///
    /// `month_grid` honestly returns 34 real days for December 9999, and the
    /// grid is only 42 cells wide because the render appends inert cells.
    /// Tested at the helper level only (the pad-count assertion), deleting the
    /// render loop left the whole suite green — the user-visible 34-versus-42
    /// difference had no observer. This asserts on the rendered HTML.
    #[test]
    fn date_picker_render_pads_the_range_edge_grid_to_six_rows() {
        let edge = DatePicker(DatePickerProps {
            model_value: Some("9999-12-31".to_string()),
            open: true,
            view_state: Some(DatePickerViewState::anchored(date(9999, 12, 1))),
            ..Default::default()
        })
        .render_to_html();
        // 42 cells wide. Of those, 34 are REAL cells: the 3 previous-month
        // cells a Sunday-first start needs, plus December's 31 days. The
        // 8-cell shortfall is padded inert.
        assert_eq!(
            edge.matches("hk-dp-cell").count(),
            42,
            "the range-edge grid must render 42 cells"
        );
        // A real day is a `<button>`; the padded shortfall is a `<div>` with
        // no day and no handler. Counting buttons is what separates "padded"
        // from "repeated": the duplicate-day version rendered 42 BUTTONS.
        assert_eq!(
            edge.matches("hk-dp-cell").count()
                - edge.matches("<div class=\"hk-dp-cell is-out\"").count(),
            34,
            "34 real day buttons + 8 inert cells"
        );
        assert!(
            edge.contains("<div class=\"hk-dp-cell is-out\""),
            "the shortfall must be inert out-of-range cells, not buttons"
        );
        // An ordinary month pads nothing, so the pad cannot be unconditional.
        let ordinary = DatePicker(DatePickerProps {
            model_value: Some("2024-10-06".to_string()),
            open: true,
            view_state: Some(DatePickerViewState::anchored(date(2024, 10, 6))),
            ..Default::default()
        })
        .render_to_html();
        assert_eq!(
            ordinary.matches("hk-dp-cell").count(),
            42,
            "an ordinary month is 42 cells from real days alone"
        );
        assert!(
            !ordinary.contains("<div class=\"hk-dp-cell is-out\""),
            "an ordinary month must not render inert cells"
        );
    }

    #[test]
    fn date_picker_styles_come_from_the_canonical_vue_sheet() {
        let css = DatePickerComponent::styles();
        for needle in [
            ".hk-dp-trigger",
            ".hk-dp-value",
            ".hk-dp-panel",
            ".hk-dp-header",
            ".hk-dp-grid",
            ".hk-dp-cell",
            ".hk-dp-footer",
            // The shared pane partial's stage rules.
            ".hk-dp-stage",
            ".hk-dp-pane",
            "@keyframes hk-picker-pane-fwd-in",
        ] {
            assert!(css.contains(needle), "missing {needle} in date-picker css");
        }
        assert!(
            !css.contains("CSS generation failed"),
            "scss compilation failed for the mirrored date-picker sheet"
        );
        // The retired legacy markup family must not come back.
        assert!(!css.contains(".hk-date-picker"), "legacy classes retired");
    }

    /// Wave B1 hybrid decision, PINNED (see search_input's twin): the date
    /// clear is tabindex=-1 with its own keydown stop-propagation (a stray
    /// keypress must not reach the field's picker key handler), so it
    /// deliberately stays a BARE button styled through the standard channel
    /// vars. Migrating it onto HkIconButton changes a keyboard contract.
    #[test]
    fn date_clear_stays_a_bare_button_by_contract() {
        let html = DatePicker(DatePickerProps {
            model_value: Some("2026-11-06".to_string()),
            clearable: true,
            ..Default::default()
        })
        .render_to_html();
        assert!(
            html.contains(r#"class="hk-dp-clear""#),
            "the clear must stay a bare button (see the wave-B1 hybrid note): {html}"
        );
        assert!(html.contains(r#"tabindex="-1""#), "{html}");
        assert!(html.contains(r#"type="button""#), "{html}");
        assert!(!html.contains("hk-icon-button"), "{html}");
    }
}
