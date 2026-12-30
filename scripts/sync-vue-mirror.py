#!/usr/bin/env python3
"""Sync the Rust-side vendored mirrors of the canonical Vue component sheets.

The Hikari design system ships two forms of the same components: the Vue 3
library (`packages/vue`, canonical) and the Rust/WASM crate
(`packages/components`, built on tairitsu). Both must render from the SAME
stylesheet source, so the Rust crate carries byte-identical vendored copies
of the Vue sheets under `packages/components/src/styles/vue-mirror/`:

    packages/vue/src/tokens.scss
        -> packages/components/src/styles/vue-mirror/tokens.scss
    packages/vue/src/styles/polyfill.scss
        -> packages/components/src/styles/vue-mirror/styles/_polyfill.scss
    packages/vue/src/components/<Sheet>.scss
        -> packages/components/src/styles/vue-mirror/components/<Sheet>.scss

Each mirror keeps one provenance header (everything up to and including the
"do not hand-edit here." marker line); the body must match the upstream
byte-for-byte. Edit the UPSTREAM Vue sheet, then run this script — never
hand-edit a mirror.

Compile constraint: a mirrored sheet must stay parseable by the grass
compiler (the Rust form compiles this very file). Modern CSS the parser lacks
therefore cannot live in a mirrored sheet — use an equivalent literally
compilable value in the canonical sheet and note it in the PR. Known blockers:
  * `calc(infinity * 1s)`            → a finite step-end duration;
  * relative `oklch(from ... min/max(l, ...) c h)` - an oklab mix toward
    black/white instead (an APPROXIMATE lightness cap/floor; exact channel
    clamping needs syntax grass lacks);
  * CSS relative colour `rgb(from C r g b / a)`
                                     → `color-mix(in srgb, C <a*100>%, transparent)`
                                       (identical in srgb);
  * `calc-size(auto, size * 0.8)`    → a plain percentage/px value (grass has no
                                       calc-size; HkListTransition uses `80%`).

Guards:
  * Rust:  packages/components/tests/vue_mirror_drift_tests.rs (cargo test)
  * this script's --check mode exits 1 on any drift (CI-friendly)

Usage:
  python3 scripts/sync-vue-mirror.py            # refresh/create mirrors
  python3 scripts/sync-vue-mirror.py --check    # exit 1 if any drift
"""

import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
vue_src = root / "packages" / "vue" / "src"
mirror_root = root / "packages" / "components" / "src" / "styles" / "vue-mirror"

# The ONE registry of explicit vendored rows — (mirror path relative to
# vue-mirror/, upstream path relative to vue/src/). Two kinds live here:
#
#   Shared partials: the sibling @use targets every mirrored family sheet
#   resolves against (`./scrim-fade`, `./menu-item`, `./hikari-vars`) plus the
#   shared polyfill partial (`../styles/polyfill`) and the token fallbacks.
#   The `s-*` layout sheet: the shell mirrors (AdminShell / AdminHeader /
#   AdminTablePage / FaceShell / StatusBar) carry NO sheet of their own and
#   those rows are their entire geometry.
#
#   Runtime sheets: chrome a Vue runtime MODULE ships itself rather than a
#   component sheet (`runtime/*.scss`). The mirror keeps the upstream relative
#   path — a `runtime/` sheet has no `components/` sibling, and pretending it
#   were `components/HkTouchHint.scss` would invent a Vue component that does
#   not exist. `runtime/touchHint.scss` is the touch hint bar's chrome, the
#   touch half of the tooltip story (the Rust presenter is
#   `feedback/touch_hint.rs`).
#
# There is exactly ONE insertion path for new rows: add them here (a new
# explicit kind) or to a *_SHEETS family list below — either way the row
# reaches the mirrors and the manifest only through registry_pairs(), so the
# pair list and the manifest cannot drift apart.
EXPLICIT_PAIRS: list[tuple[str, str]] = [
    # Shared partials (must precede the family sheets that @use them).
    ("styles/admin-tokens.scss", "styles/admin-tokens.scss"),
    ("tokens.scss", "tokens.scss"),
    ("scale.scss", "scale.scss"),
    ("styles/_polyfill.scss", "styles/polyfill.scss"),
    ("styles/_surface-card.scss", "styles/surface-card.scss"),
    ("components/_scrim-fade.scss", "components/_scrim-fade.scss"),
    ("components/_menu-item.scss", "components/_menu-item.scss"),
    ("components/_hikari-vars.scss", "components/_hikari-vars.scss"),
    # Runtime sheets.
    ("runtime/touchHint.scss", "runtime/touchHint.scss"),
]

# The feedback family sheets mirrored by the wasm-mirror-feedback wave
# (2026-11). Append later families here as their mirrors land; the drift
# test walks this table, so an upstream rename fails loudly here.
# Chrome sheets the mirrored family surfaces render from but do not define:
# the window close affordance (`.hk-window-close`) and the button voice
# (`.hk-btn*`, used by BlockingToast / footer actions). Mirrored so both
# forms ship the same chrome instead of falling back to unstyled buttons.
CHROME_SHEETS: list[str] = [
    "window-close.scss",
    "HkButton.scss",
]

# W2a — basic-form family (button / form controls / identity atoms) plus the
# partial sheets they @use (HkIconButtonVars, HkPlaceholderMarquee).
BASIC_SHEETS: list[str] = [
    # The glyph primitive's own sheet — `.hk-icon` + the seven size rungs and
    # seven colour tones (`Icon` in `utils/icon.rs` renders the class names).
    "HkIcon.scss",
    "HkIconButton.scss",
    "HkIconButtonVars.scss",
    "HkIconButtonGroup.scss",
    "HkIconChip.scss",
    "HkInput.scss",
    "HkPlaceholderMarquee.scss",
    "HkTextarea.scss",
    "HkSelect.scss",
    "HkCheckbox.scss",
    "HkRadio.scss",
    "HkSwitch.scss",
    "HkSlider.scss",
    "HkLabel.scss",
    "HkBadge.scss",
    "HkAvatar.scss",
    "HkCard.scss",
    # The dot tones HkIconButton references (vue: hk-corner-badge-<tone>).
    "HkCornerBadge.scss",
    # Legacy-parity mirrors of the pre-mirror crate surfaces (Collapse and
    # FileUpload), shipped from the same registry as every other sheet.
    "HkCollapse.scss",
    "HkFileUpload.scss",
    # The drawing-buffer box (basic/canvas.rs) — legacy-parity mirror of the
    # legacy sync wave; its styles() compiles this sheet.
    "HkCanvas.scss",
]

# W2b — advanced inputs (numeric, chip/token, date/time, file, colour, FAB)
# plus the shared picker-pane partial they @use.
ADVANCED_SHEETS: list[str] = [
    "HkNumberInput.scss",
    "HkNumberSteppers.scss",
    "HkOtpInput.scss",
    "HkPhoneInput.scss",
    "HkTag.scss",
    "HkTagInput.scss",
    "HkTemplateField.scss",
    "HkTokenInput.scss",
    "HkColorPicker.scss",
    "HkDatePicker.scss",
    "HkDateTimePicker.scss",
    "HkPickerPane.scss",
    "HkDateTag.scss",
    "HkRateTag.scss",
    "HkSliderField.scss",
    "HkSearchInput.scss",
    "HkFileField.scss",
    "HkFilePickerField.scss",
    "HkFileBrowserDialog.scss",
    "HkFilePicker.scss",
    "HkRollingNumber.scss",
    "HkFab.scss",
    "HkTimeZoneGlobe.scss",
]

# W3 — data-viz + data-table family. HkTrendChart and HkFilterOperatorIcon
# have no sheet of their own (they compose chart/filter sheets already vendored
# or imported by their parents).
DATA_SHEETS: list[str] = [
    "HkBarChart.scss",
    "HkDonutChart.scss",
    "HkTreemap.scss",
    "HkTreemapStage.scss",
    "HkCalendarHeatmap.scss",
    "HkStatCard.scss",
    "HkGaugeRing.scss",
    "HkWaterfall.scss",
    "HkTable.scss",
    "HkTree.scss",
    "HkFilterBar.scss",
    "HkPagination.scss",
    "HkFilterChip.scss",
    "HkFilterPanel.scss",
    "HkFilterTrigger.scss",
    "HkPillToggleGroup.scss",
    "HkSelectionGrid.scss",
    "HkSelectionWaterfall.scss",
    "HkCardList.scss",
    # Legacy-parity mirrors of the pre-mirror crate tree surfaces (TreeNode /
    # VirtualTree / DragDropTree), shipped from the same registry as every
    # other sheet. TreeNode had NO crate-side sheet (this chrome is the
    # family's first paint); VirtualTree's crate sheet targets classes the
    # component never emits; DragDropTree's legacy crate sheet
    # (styles/components/drag.scss) retired with the mirror wave — the
    # component compiles this mirror sheet directly, so it is the family's
    # only paint and no dual-sources debt remains.
    "HkTreeNode.scss",
    "HkVirtualTree.scss",
    "HkDragDropTree.scss",
]

# W4 — display + media family. HkCountdownDigit has no sheet of its own.
DISPLAY_SHEETS: list[str] = [
    "HkEmptyState.scss",
    "HkQrCode.scss",
    "HkSkeleton.scss",
    "HkTimeline.scss",
    "HkInfiniteTail.scss",
    "HkLoadMore.scss",
    "HkCrossfade.scss",
    "HkListTransition.scss",
    "HkTransitionContainer.scss",
    "HkHoverRevealAction.scss",
    "HkAttachmentStrip.scss",
    "HkMediaPlayer.scss",
    "HkMediaSlider.scss",
    "HkMediaControlBar.scss",
    "HkMediaVisualizer.scss",
    "HkImageLightbox.scss",
    "HkImagePreview.scss",
    "HkImageViewer.scss",
    "HkImageAnnotator.scss",
    "HkImageMarkerLayer.scss",
    "HkTerminal.scss",
    "HkLogWindow.scss",
    "HkJsonTree.scss",
    "HkMarkdownRenderer.scss",
    "HkDiffViewer.scss",
    # The code-card pair: this sheet is canonical for BOTH halves (the Vue
    # HkCodeHighlight renders from it directly; the Rust CodeHighlight compiles
    # this mirror through its own `styles()`, the HkAudioPlayer form). Before
    # the mirror it was the crate's inline `StyledComponent::styles()` string —
    # one sheet either way, and no dual-sources debt.
    "HkCodeHighlight.scss",
    # The editable code editor (2026-12): the code card's editing sibling —
    # gutter + textarea + format dock. Vue-only (no Rust twin yet); mirrored
    # like every family sheet so a future Rust half compiles the same CSS.
    "HkCodeEditor.scss",
    # Legacy-parity mirrors of the pre-mirror crate media surfaces
    # (AudioPlayer / VideoPlayer), shipped from the same registry as every
    # other sheet. Neither has a crate-side static sheet (the inline
    # styles() strings ARE the geometry; each compiles this mirror sheet
    # directly), so no dual-sources debt remains.
    "HkAudioPlayer.scss",
    "HkVideoPlayer.scss",
    # Legacy-parity mirror of the pre-mirror crate guided-tour surface
    # (UserGuide, display/user_guide.rs) — same shape: its inline
    # styles() string IS the geometry, now compiled from this mirror.
    "HkUserGuide.scss",
    # Legacy-parity mirrors of the pre-mirror crate surfaces (Carousel and
    # ZoomControls); their styles() compile these sheets.
    "HkCarousel.scss",
    "HkZoomControls.scss",
]

# W5 — layout + nav family. The shell compositions (AdminShell/AdminHeader/
# AdminTablePage/FaceShell/StatusBar/LocalePickerPopup/NavSidebar) ship NO hikari
# sheet upstream: they are host-utility layouts, so their mirrors document an empty
# styles() table instead of inventing CSS.
LAYOUT_SHEETS: list[str] = [
    "HkPageHeader.scss",
    "HkTitleBar.scss",
    "HkWindowControls.scss",
    "HkStatusRow.scss",
    "HkStatusPill.scss",
    "HkDockBar.scss",
    "HkShareBar.scss",
    "HkStepFlow.scss",
    "HkPaneHolder.scss",
    "HkSidebarRail.scss",
    "HkAffixPicker.scss",
    "HkHeaderPicker.scss",
    "HkLocalePicker.scss",
    "HkNavItem.scss",
    "HkMenu.scss",
]

# W6 — overlay + auth family. `HkSelectPanel` and `HkContextMenuProvider` ship no
# sheet of their own (the panel composes HkSelect's surface; the provider renders
# nothing), and the auth cards' geometry rides `admin-tokens.scss` (vendored).
# The retired auth tile family (HkAltSignIn / HkThirdPartySignInCard /
# HkAuthMethodList) left this list with the 2026-11-26 divider removal.
OVERLAY_SHEETS: list[str] = [
    "HkAdaptiveDialog.scss",
    "HkPopupSelect.scss",
    "HkFloatingLayer.scss",
    "HkMfaVerifyCard.scss",
    "HkAuthSubmitButton.scss",
    "HkAuthHandoff.scss",
    "HkPasswordSurface.scss",
    "HkCaptchaModal.scss",
    "HkCaptchaWidget.scss",
    "HkProtocolModal.scss",
    "HkCookieConsent.scss",
    # Fixed full-viewport drag preview (legacy-parity mirror of DragLayer).
    "HkDragLayer.scss",
]

# W7 — scene3d family (boards, canvases, drag grids, minimaps).
SCENE_SHEETS: list[str] = [
    "HkBoard.scss",
    "HkBoard3D.scss",
    "HkNodeCanvas.scss",
    "HkKanban.scss",
    "HkDraggableGrid.scss",
    "HkDraggableList.scss",
    "HkMinimap.scss",
    "HkMinimap3D.scss",
    "HkZoomToolbar.scss",
    "HkWindowedItem.scss",
    "HkStarSystem.scss",
    "HkBlankCanvas.scss",
]

# W8 — theme + misc family. `HkThemeDecor`/`HkThemePanelContent`/
# `HkColorSchemeEditor`/`HkActionBar`/`HkConnectionStatus`/`HkErrorBoundary`/
# `HkAvatarButton` ship no sheet of their own (they borrow a parent's or emit
# host-utility classes only).
MISC_SHEETS: list[str] = [
    "HkAddTile.scss",
    "HkWallpaperBackdrop.scss",
    "HkThemeToggle.scss",
    "HkColorSchemeDialog.scss",
    "HkSplash.scss",
    "HkLogo.scss",
    "HkAboutModal.scss",
    "HkCopyBadge.scss",
    "HkCornerBadge.scss",
    "HkErrorLanding.scss",
    "HkSettingsDialog.scss",
    "HkSecretRevealModal.scss",
    "HkDivider.scss",
]

# W9 — final gap wave (found by the 193-coverage audit; these fell outside
# the INVENTORY lists). HkMenuSection ships no sheet of its own.
# SSR segmented wave (2026-11-28): the Rust `SegmentedTabs` component renders
# the static form of Vue `HkTabs variant="segmented"` (radiogroup + sliding
# indicator node), so a server-built page shows the family pill from the first
# byte. Its whole look lives in this one sheet.
SSR_SEGMENTED_SHEETS: list[str] = [
    "HkTabs.scss",
]

GAP_SHEETS: list[str] = [
    "HkKeywordSearchModal.scss",
    "HkLocalizedInput.scss",
    "HkMenuIdentityItem.scss",
    "HkMenuPanel.scss",
    "HkModalBreadcrumb.scss",
    "HkSearchTrigger.scss",
    "HkSectionCard.scss",
    "HkSolarLocationSetting.scss",
    "HkStepGuide.scss",
    "HkTagDotRow.scss",
    "HkUserPicker.scss",
    "HkExpansionPanel.scss",
]

FAMILY_SHEETS: list[str] = [
    "HkAlert.scss",
    "HkAmbientLayer.scss",
    "HkBlockingToast.scss",
    "HkConfirmDialog.scss",
    "HkDrawer.scss",
    "HkLoadingVeil.scss",
    "HkMessageBox.scss",
    "HkModal.scss",
    "HkPersistentToast.scss",
    "HkPersistentToastGroup.scss",
    "HkPhaseTransition.scss",
    "HkPopover.scss",
    "HkProgressBar.scss",
    "HkProgressDialog.scss",
    "HkProgressRing.scss",
    "HkScreenIdentifyCard.scss",
    "HkSpinner.scss",
    "HkToast.scss",
    "HkTooltip.scss",
]

HEADER_LINES = [
    "// VENDORED MIRROR — byte-identical re-copy of the canonical Vue sheet",
    "// under packages/vue/src (the Vue library is the design-system source of",
    "// truth; the Rust crate compiles this copy so both forms ship the same",
    "// CSS, and so the crates.io sdist — which cannot reach ../vue — stays",
    "// self-contained).",
    "//",
    "// Edit the upstream sheet, then: python3 scripts/sync-vue-mirror.py",
    "// Drift guard: packages/components/tests/vue_mirror_drift_tests.rs",
    "// VENDORED MIRROR — do not hand-edit here.",
]

MARKER = "do not hand-edit here."

# Written on every sync so the Rust drift test walks the same table without
# duplicating it (tests/vue_mirror_drift_tests.rs). Committed alongside the
# mirrors; the test also fails on any mirror file absent from the manifest.
MANIFEST_NAME = "manifest.tsv"


def registry_pairs() -> list[tuple[str, str]]:
    """The single ordered source of (mirror, upstream) pairs.

    build_pairs() and manifest_text() BOTH walk this list, so a row can only
    be registered in one place and the manifest cannot disagree with the pair
    list by construction. The order here is the manifest row order.
    """
    pairs = list(EXPLICIT_PAIRS)
    for sheet in FAMILY_SHEETS + CHROME_SHEETS + BASIC_SHEETS + ADVANCED_SHEETS + DATA_SHEETS + DISPLAY_SHEETS + LAYOUT_SHEETS + OVERLAY_SHEETS + SCENE_SHEETS + MISC_SHEETS + GAP_SHEETS + SSR_SEGMENTED_SHEETS:
        pairs.append((f"components/{sheet}", f"components/{sheet}"))
    return pairs


def build_pairs() -> list[tuple[Path, Path]]:
    return [
        (mirror_root / mirror_rel, vue_src / upstream_rel)
        for mirror_rel, upstream_rel in registry_pairs()
    ]


def manifest_text() -> str:
    lines = ["# mirror-path\tupstream-path (relative to packages/vue/src)"]
    lines.extend(
        f"{mirror_rel}\t{upstream_rel}" for mirror_rel, upstream_rel in registry_pairs()
    )
    return "\n".join(lines) + "\n"


def expected_bytes(upstream: Path) -> bytes:
    header = ("\n".join(HEADER_LINES) + "\n\n").encode("utf-8")
    return header + upstream.read_bytes()


def sync(vendored: Path, upstream: Path, check_only: bool) -> str:
    if not upstream.is_file():
        print(f"upstream file missing: {upstream}", file=sys.stderr)
        sys.exit(1)

    want = expected_bytes(upstream)
    if not vendored.is_file():
        if check_only:
            return f"MISSING {vendored.relative_to(root)}"
        vendored.parent.mkdir(parents=True, exist_ok=True)
        vendored.write_bytes(want)
        return f"created {vendored.relative_to(root)}"
    if vendored.read_bytes() == want:
        return ""
    if check_only:
        return f"DRIFT   {vendored.relative_to(root)}"
    vendored.write_bytes(want)
    return f"synced  {vendored.relative_to(root)}"


def main() -> int:
    check_only = "--check" in sys.argv[1:]
    mutating = not check_only
    mirror_root.mkdir(parents=True, exist_ok=True)
    expected_manifest = manifest_text()
    if mutating:
        (mirror_root / MANIFEST_NAME).write_text(expected_manifest, encoding="utf-8")
    problems = 0
    for vendored, upstream in build_pairs():
        result = sync(vendored, upstream, check_only)
        if result:
            print(result)
            if result.startswith(("DRIFT", "MISSING")):
                problems += 1
    if check_only:
        manifest_path = mirror_root / MANIFEST_NAME
        actual = manifest_path.read_text(encoding="utf-8") if manifest_path.is_file() else ""
        if actual != expected_manifest:
            print(f"DRIFT   {MANIFEST_NAME} does not match the sync table", file=sys.stderr)
            problems += 1
        if problems:
            print(f"{problems} mirror file(s) out of sync — run scripts/sync-vue-mirror.py",
                  file=sys.stderr)
            return 1
        print("vue-mirror stylesheets are in sync")
        return 0
    print("vue-mirror stylesheets are in sync")
    return 0


if __name__ == "__main__":
    sys.exit(main())
