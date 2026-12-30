// S4 rollout batch 2 (goal-0c273bd5 slice 4): the 78 sheets that pull
// classes via @use/@import. Exact-set legs are UNSAFE here (grass pulls
// partial classes into the compiled output that the entry-level scan never
// sees), so the driver leg is the DOCUMENTED one-directional subset check:
// every source-scanned atom of the ENTRY sheet must exist in the compiled
// enum. Foreign partial classes are expected superset entries. The full
// one-directional constraint set lives in
// packages/components/tests/class_sheet_correspondence_tests.rs:502-527.

// MUT: rollout-batch2-subset -- dropping a source-scanned atom from the
// compiled enum (or weakening the subset check) reds the driver test.

// `#[path]` because this file is compiled two ways: as its own integration
// test (crate root, `tests/` is the search dir) and as a child module of
// `tests/mod.rs` (where a bare `mod scss_lex;` would look under
// `tests/<this file>/`). Anchoring the path makes both resolve the same file.
// The batch membership pin, shared with the batch-1 driver.
#[path = "batch_membership.rs"]
mod batch_membership;

use batch_membership::assert_batch_membership;

#[path = "scss_lex.rs"]
mod scss_lex;

use tairitsu_macros::include_scss;

include_scss!("src/styles/vue-mirror/components/HkAddTile.scss", enum_name: AddTileSheet);
include_scss!("src/styles/vue-mirror/components/HkAffixPicker.scss", enum_name: AffixPickerSheet);
include_scss!("src/styles/vue-mirror/components/HkAlert.scss", enum_name: AlertSheet);
include_scss!("src/styles/vue-mirror/components/HkAttachmentStrip.scss", enum_name: AttachmentStripSheet);
include_scss!("src/styles/vue-mirror/components/HkAvatar.scss", enum_name: AvatarSheet);
include_scss!("src/styles/vue-mirror/components/HkBadge.scss", enum_name: BadgeSheet);
include_scss!("src/styles/vue-mirror/components/HkBlockingToast.scss", enum_name: BlockingToastSheet);
include_scss!("src/styles/vue-mirror/components/HkBoard3D.scss", enum_name: Board3DSheet);
include_scss!("src/styles/vue-mirror/components/HkBoard.scss", enum_name: BoardSheet);
include_scss!("src/styles/vue-mirror/components/HkButton.scss", enum_name: ButtonSheet);
include_scss!("src/styles/vue-mirror/components/HkCard.scss", enum_name: CardSheet);
include_scss!("src/styles/vue-mirror/components/HkCheckbox.scss", enum_name: CheckboxSheet);
include_scss!("src/styles/vue-mirror/components/HkCodeHighlight.scss", enum_name: CodeHighlightSheet);
include_scss!("src/styles/vue-mirror/components/HkCodeEditor.scss", enum_name: CodeEditorSheet);
include_scss!("src/styles/vue-mirror/components/HkCollapse.scss", enum_name: CollapseSheet);
include_scss!("src/styles/vue-mirror/components/HkColorPicker.scss", enum_name: ColorPickerSheet);
include_scss!("src/styles/vue-mirror/components/HkConfirmDialog.scss", enum_name: ConfirmDialogSheet);
include_scss!("src/styles/vue-mirror/components/HkDatePicker.scss", enum_name: DatePickerSheet);
include_scss!("src/styles/vue-mirror/components/HkDateTimePicker.scss", enum_name: DateTimePickerSheet);
include_scss!("src/styles/vue-mirror/components/HkDiffViewer.scss", enum_name: DiffViewerSheet);
include_scss!("src/styles/vue-mirror/components/HkDockBar.scss", enum_name: DockBarSheet);
include_scss!("src/styles/vue-mirror/components/HkDragDropTree.scss", enum_name: DragDropTreeSheet);
include_scss!("src/styles/vue-mirror/components/HkDraggableGrid.scss", enum_name: DraggableGridSheet);
include_scss!("src/styles/vue-mirror/components/HkDraggableList.scss", enum_name: DraggableListSheet);
include_scss!("src/styles/vue-mirror/components/HkDrawer.scss", enum_name: DrawerSheet);
include_scss!("src/styles/vue-mirror/components/HkEmptyState.scss", enum_name: EmptyStateSheet);
include_scss!("src/styles/vue-mirror/components/HkErrorLanding.scss", enum_name: ErrorLandingSheet);
include_scss!("src/styles/vue-mirror/components/HkFab.scss", enum_name: FabSheet);
include_scss!("src/styles/vue-mirror/components/HkFileBrowserDialog.scss", enum_name: FileBrowserDialogSheet);
include_scss!("src/styles/vue-mirror/components/HkFilePicker.scss", enum_name: FilePickerSheet);
include_scss!("src/styles/vue-mirror/components/HkFilePickerField.scss", enum_name: FilePickerFieldSheet);
include_scss!("src/styles/vue-mirror/components/HkFilterPanel.scss", enum_name: FilterPanelSheet);
include_scss!("src/styles/vue-mirror/components/HkIconButton.scss", enum_name: IconButtonSheet);
include_scss!("src/styles/vue-mirror/components/HkImageLightbox.scss", enum_name: ImageLightboxSheet);
include_scss!("src/styles/vue-mirror/components/HkImageAnnotator.scss", enum_name: ImageAnnotatorSheet);
include_scss!("src/styles/vue-mirror/components/HkImageMarkerLayer.scss", enum_name: ImageMarkerLayerSheet);
include_scss!("src/styles/vue-mirror/components/HkImageViewer.scss", enum_name: ImageViewerSheet);
include_scss!("src/styles/vue-mirror/components/HkInput.scss", enum_name: InputSheet);
include_scss!("src/styles/vue-mirror/components/HkJsonTree.scss", enum_name: JsonTreeSheet);
include_scss!("src/styles/vue-mirror/components/HkPagination.scss", enum_name: PaginationSheet);
include_scss!("src/styles/vue-mirror/components/HkLoadingVeil.scss", enum_name: LoadingVeilSheet);
include_scss!("src/styles/vue-mirror/components/HkLogo.scss", enum_name: LogoSheet);
include_scss!("src/styles/vue-mirror/components/HkMarkdownRenderer.scss", enum_name: MarkdownRendererSheet);
include_scss!("src/styles/vue-mirror/components/HkMediaControlBar.scss", enum_name: MediaControlBarSheet);
include_scss!("src/styles/vue-mirror/components/HkMediaSlider.scss", enum_name: MediaSliderSheet);
include_scss!("src/styles/vue-mirror/components/HkMenu.scss", enum_name: MenuSheet);
include_scss!("src/styles/vue-mirror/components/HkMessageBox.scss", enum_name: MessageBoxSheet);
include_scss!("src/styles/vue-mirror/components/HkMinimap3D.scss", enum_name: Minimap3DSheet);
include_scss!("src/styles/vue-mirror/components/HkMinimap.scss", enum_name: MinimapSheet);
include_scss!("src/styles/vue-mirror/components/HkModalBreadcrumb.scss", enum_name: ModalBreadcrumbSheet);
include_scss!("src/styles/vue-mirror/components/HkModal.scss", enum_name: ModalSheet);
include_scss!("src/styles/vue-mirror/components/HkNavItem.scss", enum_name: NavItemSheet);
include_scss!("src/styles/vue-mirror/components/HkNodeCanvas.scss", enum_name: NodeCanvasSheet);
include_scss!("src/styles/vue-mirror/components/HkOtpInput.scss", enum_name: OtpInputSheet);
include_scss!("src/styles/vue-mirror/components/HkPasswordSurface.scss", enum_name: PasswordSurfaceSheet);
include_scss!("src/styles/vue-mirror/components/HkPillToggleGroup.scss", enum_name: PillToggleGroupSheet);
include_scss!("src/styles/vue-mirror/components/HkPlaceholderMarquee.scss", enum_name: PlaceholderMarqueeSheet);
include_scss!("src/styles/vue-mirror/components/HkPopover.scss", enum_name: PopoverSheet);
include_scss!("src/styles/vue-mirror/components/HkPopupSelect.scss", enum_name: PopupSelectSheet);
include_scss!("src/styles/vue-mirror/components/HkProgressRing.scss", enum_name: ProgressRingSheet);
include_scss!("src/styles/vue-mirror/components/HkRadio.scss", enum_name: RadioSheet);
include_scss!("src/styles/vue-mirror/components/HkRateTag.scss", enum_name: RateTagSheet);
include_scss!("src/styles/vue-mirror/components/HkSelectionGrid.scss", enum_name: SelectionGridSheet);
include_scss!("src/styles/vue-mirror/components/HkSelectionWaterfall.scss", enum_name: SelectionWaterfallSheet);
include_scss!("src/styles/vue-mirror/components/HkSelect.scss", enum_name: SelectSheet);
include_scss!("src/styles/vue-mirror/components/HkSlider.scss", enum_name: SliderSheet);
include_scss!("src/styles/vue-mirror/components/HkSpinner.scss", enum_name: SpinnerSheet);
include_scss!("src/styles/vue-mirror/components/HkSplash.scss", enum_name: SplashSheet);
include_scss!("src/styles/vue-mirror/components/HkStarSystem.scss", enum_name: StarSystemSheet);
include_scss!("src/styles/vue-mirror/components/HkStatusPill.scss", enum_name: StatusPillSheet);
include_scss!("src/styles/vue-mirror/components/HkSwitch.scss", enum_name: SwitchSheet);
include_scss!("src/styles/vue-mirror/components/HkTable.scss", enum_name: TableSheet);
include_scss!("src/styles/vue-mirror/components/HkTagDotRow.scss", enum_name: TagDotRowSheet);
include_scss!("src/styles/vue-mirror/components/HkTagInput.scss", enum_name: TagInputSheet);
include_scss!("src/styles/vue-mirror/components/HkTag.scss", enum_name: TagSheet);
include_scss!("src/styles/vue-mirror/components/HkTemplateField.scss", enum_name: TemplateFieldSheet);
include_scss!("src/styles/vue-mirror/components/HkTerminal.scss", enum_name: TerminalSheet);
include_scss!("src/styles/vue-mirror/components/HkTextarea.scss", enum_name: TextareaSheet);
include_scss!("src/styles/vue-mirror/components/HkThemeToggle.scss", enum_name: ThemeToggleSheet);
include_scss!("src/styles/vue-mirror/components/HkTitleBar.scss", enum_name: TitleBarSheet);
include_scss!("src/styles/vue-mirror/components/HkToast.scss", enum_name: ToastSheet);
include_scss!("src/styles/vue-mirror/components/HkTreemapStage.scss", enum_name: TreemapStageSheet);
include_scss!("src/styles/vue-mirror/components/HkUserPicker.scss", enum_name: UserPickerSheet);
include_scss!("src/styles/vue-mirror/components/HkZoomToolbar.scss", enum_name: ZoomToolbarSheet);
include_scss!("src/styles/vue-mirror/components/_menu-item.scss", enum_name: MenuItemSheet);
include_scss!("src/styles/vue-mirror/components/window-close.scss", enum_name: WindowCloseSheet);
include_scss!("src/styles/vue-mirror/components/HkAboutModal.scss", enum_name: AboutModalSheet);
include_scss!("src/styles/vue-mirror/components/HkLogWindow.scss", enum_name: LogWindowSheet);
include_scss!("src/styles/vue-mirror/components/HkProgressDialog.scss", enum_name: ProgressDialogSheet);

/// (sheet name, compiled class set, compiled count) for the driver leg.
fn batch2_entries() -> Vec<(
    &'static str,
    std::collections::BTreeSet<&'static str>,
    usize,
)> {
    vec![
        (
            "HkAddTile",
            {
                let names: std::collections::BTreeSet<&str> =
                    AddTileSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AddTileSheet::COUNT,
        ),
        (
            "HkAffixPicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    AffixPickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AffixPickerSheet::COUNT,
        ),
        (
            "HkAlert",
            {
                let names: std::collections::BTreeSet<&str> =
                    AlertSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AlertSheet::COUNT,
        ),
        (
            "HkAttachmentStrip",
            {
                let names: std::collections::BTreeSet<&str> = AttachmentStripSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            AttachmentStripSheet::COUNT,
        ),
        (
            "HkAvatar",
            {
                let names: std::collections::BTreeSet<&str> =
                    AvatarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AvatarSheet::COUNT,
        ),
        (
            "HkBadge",
            {
                let names: std::collections::BTreeSet<&str> =
                    BadgeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            BadgeSheet::COUNT,
        ),
        (
            "HkBlockingToast",
            {
                let names: std::collections::BTreeSet<&str> =
                    BlockingToastSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            BlockingToastSheet::COUNT,
        ),
        (
            "HkBoard3D",
            {
                let names: std::collections::BTreeSet<&str> =
                    Board3DSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            Board3DSheet::COUNT,
        ),
        (
            "HkBoard",
            {
                let names: std::collections::BTreeSet<&str> =
                    BoardSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            BoardSheet::COUNT,
        ),
        (
            "HkButton",
            {
                let names: std::collections::BTreeSet<&str> =
                    ButtonSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ButtonSheet::COUNT,
        ),
        (
            "HkCard",
            {
                let names: std::collections::BTreeSet<&str> =
                    CardSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CardSheet::COUNT,
        ),
        (
            "HkCheckbox",
            {
                let names: std::collections::BTreeSet<&str> =
                    CheckboxSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CheckboxSheet::COUNT,
        ),
        (
            "HkCodeEditor",
            {
                let names: std::collections::BTreeSet<&str> =
                    CodeEditorSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CodeEditorSheet::COUNT,
        ),
        (
            "HkCodeHighlight",
            {
                let names: std::collections::BTreeSet<&str> =
                    CodeHighlightSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CodeHighlightSheet::COUNT,
        ),
        (
            "HkCollapse",
            {
                let names: std::collections::BTreeSet<&str> =
                    CollapseSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CollapseSheet::COUNT,
        ),
        (
            "HkColorPicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    ColorPickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ColorPickerSheet::COUNT,
        ),
        (
            "HkConfirmDialog",
            {
                let names: std::collections::BTreeSet<&str> =
                    ConfirmDialogSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ConfirmDialogSheet::COUNT,
        ),
        (
            "HkDatePicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    DatePickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DatePickerSheet::COUNT,
        ),
        (
            "HkDateTimePicker",
            {
                let names: std::collections::BTreeSet<&str> = DateTimePickerSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            DateTimePickerSheet::COUNT,
        ),
        (
            "HkDiffViewer",
            {
                let names: std::collections::BTreeSet<&str> =
                    DiffViewerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DiffViewerSheet::COUNT,
        ),
        (
            "HkDockBar",
            {
                let names: std::collections::BTreeSet<&str> =
                    DockBarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DockBarSheet::COUNT,
        ),
        (
            "HkDragDropTree",
            {
                let names: std::collections::BTreeSet<&str> =
                    DragDropTreeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DragDropTreeSheet::COUNT,
        ),
        (
            "HkDraggableGrid",
            {
                let names: std::collections::BTreeSet<&str> =
                    DraggableGridSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DraggableGridSheet::COUNT,
        ),
        (
            "HkDraggableList",
            {
                let names: std::collections::BTreeSet<&str> =
                    DraggableListSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DraggableListSheet::COUNT,
        ),
        (
            "HkDrawer",
            {
                let names: std::collections::BTreeSet<&str> =
                    DrawerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DrawerSheet::COUNT,
        ),
        (
            "HkEmptyState",
            {
                let names: std::collections::BTreeSet<&str> =
                    EmptyStateSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            EmptyStateSheet::COUNT,
        ),
        (
            "HkErrorLanding",
            {
                let names: std::collections::BTreeSet<&str> =
                    ErrorLandingSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ErrorLandingSheet::COUNT,
        ),
        (
            "HkFab",
            {
                let names: std::collections::BTreeSet<&str> =
                    FabSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FabSheet::COUNT,
        ),
        (
            "HkFileBrowserDialog",
            {
                let names: std::collections::BTreeSet<&str> = FileBrowserDialogSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            FileBrowserDialogSheet::COUNT,
        ),
        (
            "HkFilePicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    FilePickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FilePickerSheet::COUNT,
        ),
        (
            "HkFilePickerField",
            {
                let names: std::collections::BTreeSet<&str> = FilePickerFieldSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            FilePickerFieldSheet::COUNT,
        ),
        (
            "HkFilterPanel",
            {
                let names: std::collections::BTreeSet<&str> =
                    FilterPanelSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FilterPanelSheet::COUNT,
        ),
        (
            "HkIconButton",
            {
                let names: std::collections::BTreeSet<&str> =
                    IconButtonSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            IconButtonSheet::COUNT,
        ),
        (
            "HkImageLightbox",
            {
                let names: std::collections::BTreeSet<&str> =
                    ImageLightboxSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ImageLightboxSheet::COUNT,
        ),
        (
            "HkImageAnnotator",
            {
                let names: std::collections::BTreeSet<&str> = ImageAnnotatorSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ImageAnnotatorSheet::COUNT,
        ),
        (
            "HkImageMarkerLayer",
            {
                let names: std::collections::BTreeSet<&str> = ImageMarkerLayerSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ImageMarkerLayerSheet::COUNT,
        ),
        (
            "HkImageViewer",
            {
                let names: std::collections::BTreeSet<&str> =
                    ImageViewerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ImageViewerSheet::COUNT,
        ),
        (
            "HkInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    InputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            InputSheet::COUNT,
        ),
        (
            "HkJsonTree",
            {
                let names: std::collections::BTreeSet<&str> =
                    JsonTreeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            JsonTreeSheet::COUNT,
        ),
        (
            "HkLoadingVeil",
            {
                let names: std::collections::BTreeSet<&str> =
                    LoadingVeilSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LoadingVeilSheet::COUNT,
        ),
        (
            "HkLogo",
            {
                let names: std::collections::BTreeSet<&str> =
                    LogoSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LogoSheet::COUNT,
        ),
        (
            "HkMarkdownRenderer",
            {
                let names: std::collections::BTreeSet<&str> = MarkdownRendererSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            MarkdownRendererSheet::COUNT,
        ),
        (
            "HkMediaControlBar",
            {
                let names: std::collections::BTreeSet<&str> = MediaControlBarSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            MediaControlBarSheet::COUNT,
        ),
        (
            "HkMediaSlider",
            {
                let names: std::collections::BTreeSet<&str> =
                    MediaSliderSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MediaSliderSheet::COUNT,
        ),
        (
            "HkMenu",
            {
                let names: std::collections::BTreeSet<&str> =
                    MenuSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MenuSheet::COUNT,
        ),
        (
            "HkMessageBox",
            {
                let names: std::collections::BTreeSet<&str> =
                    MessageBoxSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MessageBoxSheet::COUNT,
        ),
        (
            "HkMinimap3D",
            {
                let names: std::collections::BTreeSet<&str> =
                    Minimap3DSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            Minimap3DSheet::COUNT,
        ),
        (
            "HkMinimap",
            {
                let names: std::collections::BTreeSet<&str> =
                    MinimapSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MinimapSheet::COUNT,
        ),
        (
            "HkModalBreadcrumb",
            {
                let names: std::collections::BTreeSet<&str> = ModalBreadcrumbSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ModalBreadcrumbSheet::COUNT,
        ),
        (
            "HkModal",
            {
                let names: std::collections::BTreeSet<&str> =
                    ModalSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ModalSheet::COUNT,
        ),
        (
            "HkNavItem",
            {
                let names: std::collections::BTreeSet<&str> =
                    NavItemSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            NavItemSheet::COUNT,
        ),
        (
            "HkNodeCanvas",
            {
                let names: std::collections::BTreeSet<&str> =
                    NodeCanvasSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            NodeCanvasSheet::COUNT,
        ),
        (
            "HkOtpInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    OtpInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            OtpInputSheet::COUNT,
        ),
        (
            "HkPasswordSurface",
            {
                let names: std::collections::BTreeSet<&str> = PasswordSurfaceSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PasswordSurfaceSheet::COUNT,
        ),
        (
            "HkPillToggleGroup",
            {
                let names: std::collections::BTreeSet<&str> = PillToggleGroupSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PillToggleGroupSheet::COUNT,
        ),
        (
            "HkPlaceholderMarquee",
            {
                let names: std::collections::BTreeSet<&str> = PlaceholderMarqueeSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PlaceholderMarqueeSheet::COUNT,
        ),
        (
            "HkPagination",
            {
                let names: std::collections::BTreeSet<&str> =
                    PaginationSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PaginationSheet::COUNT,
        ),
        (
            "HkPopover",
            {
                let names: std::collections::BTreeSet<&str> =
                    PopoverSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PopoverSheet::COUNT,
        ),
        (
            "HkPopupSelect",
            {
                let names: std::collections::BTreeSet<&str> =
                    PopupSelectSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PopupSelectSheet::COUNT,
        ),
        (
            "HkProgressRing",
            {
                let names: std::collections::BTreeSet<&str> =
                    ProgressRingSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ProgressRingSheet::COUNT,
        ),
        (
            "HkRadio",
            {
                let names: std::collections::BTreeSet<&str> =
                    RadioSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            RadioSheet::COUNT,
        ),
        (
            "HkRateTag",
            {
                let names: std::collections::BTreeSet<&str> =
                    RateTagSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            RateTagSheet::COUNT,
        ),
        (
            "HkSelectionGrid",
            {
                let names: std::collections::BTreeSet<&str> =
                    SelectionGridSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SelectionGridSheet::COUNT,
        ),
        (
            "HkSelectionWaterfall",
            {
                let names: std::collections::BTreeSet<&str> = SelectionWaterfallSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            SelectionWaterfallSheet::COUNT,
        ),
        (
            "HkSelect",
            {
                let names: std::collections::BTreeSet<&str> =
                    SelectSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SelectSheet::COUNT,
        ),
        (
            "HkSlider",
            {
                let names: std::collections::BTreeSet<&str> =
                    SliderSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SliderSheet::COUNT,
        ),
        (
            "HkSpinner",
            {
                let names: std::collections::BTreeSet<&str> =
                    SpinnerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SpinnerSheet::COUNT,
        ),
        (
            "HkSplash",
            {
                let names: std::collections::BTreeSet<&str> =
                    SplashSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SplashSheet::COUNT,
        ),
        (
            "HkStarSystem",
            {
                let names: std::collections::BTreeSet<&str> =
                    StarSystemSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StarSystemSheet::COUNT,
        ),
        (
            "HkStatusPill",
            {
                let names: std::collections::BTreeSet<&str> =
                    StatusPillSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StatusPillSheet::COUNT,
        ),
        (
            "HkSwitch",
            {
                let names: std::collections::BTreeSet<&str> =
                    SwitchSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SwitchSheet::COUNT,
        ),
        (
            "HkTable",
            {
                let names: std::collections::BTreeSet<&str> =
                    TableSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TableSheet::COUNT,
        ),
        (
            "HkTagDotRow",
            {
                let names: std::collections::BTreeSet<&str> =
                    TagDotRowSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TagDotRowSheet::COUNT,
        ),
        (
            "HkTagInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    TagInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TagInputSheet::COUNT,
        ),
        (
            "HkTag",
            {
                let names: std::collections::BTreeSet<&str> =
                    TagSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TagSheet::COUNT,
        ),
        (
            "HkTemplateField",
            {
                let names: std::collections::BTreeSet<&str> =
                    TemplateFieldSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TemplateFieldSheet::COUNT,
        ),
        (
            "HkTerminal",
            {
                let names: std::collections::BTreeSet<&str> =
                    TerminalSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TerminalSheet::COUNT,
        ),
        (
            "HkTextarea",
            {
                let names: std::collections::BTreeSet<&str> =
                    TextareaSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TextareaSheet::COUNT,
        ),
        (
            "HkThemeToggle",
            {
                let names: std::collections::BTreeSet<&str> =
                    ThemeToggleSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ThemeToggleSheet::COUNT,
        ),
        (
            "HkTitleBar",
            {
                let names: std::collections::BTreeSet<&str> =
                    TitleBarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TitleBarSheet::COUNT,
        ),
        (
            "HkToast",
            {
                let names: std::collections::BTreeSet<&str> =
                    ToastSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ToastSheet::COUNT,
        ),
        (
            "HkTreemapStage",
            {
                let names: std::collections::BTreeSet<&str> =
                    TreemapStageSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TreemapStageSheet::COUNT,
        ),
        (
            "HkUserPicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    UserPickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            UserPickerSheet::COUNT,
        ),
        (
            "HkZoomToolbar",
            {
                let names: std::collections::BTreeSet<&str> =
                    ZoomToolbarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ZoomToolbarSheet::COUNT,
        ),
        (
            "_menu-item",
            {
                let names: std::collections::BTreeSet<&str> =
                    MenuItemSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MenuItemSheet::COUNT,
        ),
        (
            "window-close",
            {
                let names: std::collections::BTreeSet<&str> =
                    WindowCloseSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            WindowCloseSheet::COUNT,
        ),
        (
            "HkAboutModal",
            {
                let names: std::collections::BTreeSet<&str> =
                    AboutModalSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AboutModalSheet::COUNT,
        ),
        (
            "HkLogWindow",
            {
                let names: std::collections::BTreeSet<&str> =
                    LogWindowSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LogWindowSheet::COUNT,
        ),
        (
            "HkProgressDialog",
            {
                let names: std::collections::BTreeSet<&str> = ProgressDialogSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ProgressDialogSheet::COUNT,
        ),
    ]
}

/// Independent source-level scan of one sheet: comment-stripping,
/// `@`-statement stripping, full selector vocabulary, `&`-suffix resolution.
///
/// MUT: at-statement-strip -- the policy's `strip_at_statements` is what
/// keeps a mixin name like `mi.item` from minting a phantom `item` atom
/// (rvs4b2c: HkAffixPicker divider/icon/item go missing without it); the
/// shared walker's own pin (`walk_classes_skips_at_statements`) reds first.
fn batch2_sheet_atoms(sheet: &str) -> std::collections::BTreeSet<String> {
    let mut atoms = std::collections::BTreeSet::new();
    scss_lex::walk_classes(
        sheet,
        scss_lex::LexPolicy::new(scss_lex::ClassVocab::Any).strip_at_statements(),
        |name, _| {
            atoms.insert(name);
        },
    );
    atoms
}
/// One-directional subset leg (documented batch-2 contract): every
/// source-scanned atom must exist in the compiled enum.
#[test]
fn rollout_batch2_scanned_atoms_are_compiled_subset() {
    let mut failures: Vec<String> = Vec::new();
    // MUT: batch2-coverage -- dropping a table row (or swapping in a
    // duplicate) reds the count and uniqueness pins (rvs4b2b M2b/M4b).
    // Coverage pin (batch-1 style): the driver is blind to table rows it
    // does not iterate, so the batch size itself is pinned.
    assert_eq!(batch2_entries().len(), 89, "batch coverage shrank");
    // The MEMBER SET from this side too (the pin is shared by #[path]): a row
    // swapped out of batch 2 is named here, not only in the batch-1 driver.
    // MUT: batch-member-dropped -- same anchor as the batch-1 call.
    assert_batch_membership(
        &batch2_entries(),
        &std::fs::read_to_string(
            std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("tests/scss_enum_rollout_tests.rs"),
        )
        .expect("batch1 source"),
        "batch_entries",
        94,
    );
    let mut seen_sheets = std::collections::BTreeSet::<&'static str>::new();
    for (sheet, _, _) in batch2_entries() {
        assert!(
            seen_sheets.insert(sheet),
            "duplicate sheet entry: {}",
            sheet
        );
    }
    for (sheet, compiled_set, count) in batch2_entries() {
        if compiled_set.len() != count {
            failures.push(format!(
                "{}: COUNT {} != ALL.len() {}",
                sheet,
                count,
                compiled_set.len()
            ));
            continue;
        }
        let source = std::fs::read_to_string(format!(
            "{}/src/styles/vue-mirror/components/{}.scss",
            env!("CARGO_MANIFEST_DIR"),
            sheet
        ))
        .expect("sheet source must be readable");
        let scanned = batch2_sheet_atoms(&source);
        for atom in &scanned {
            if !compiled_set.contains(atom.as_str()) {
                failures.push(format!(
                    "{}: scanned atom `{}` is missing from the compiled enum",
                    sheet, atom
                ));
            }
        }
    }
    assert!(
        failures.is_empty(),
        "rollout batch 2 has {} missing-atom failure(s):\n{}",
        failures.len(),
        failures.join("\n")
    );
}
