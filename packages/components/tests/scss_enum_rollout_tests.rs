// S4 rollout batch 1 (goal-0c273bd5 slice 4): every SELF-CONTAINED sheet
// with class selectors of ANY prefix (94 sheets: 87 `.hk-` + 7 `.s-` --
// the 7 `.s-` ones were never guarded before; the list generator's hk-
// predicate had silently skipped them) gets a generated enum via
// include_scss!, and a driver leg cross-checks the compiled enum (ALL,
// via `as_str()`) against an independent source-level atom scan in BOTH
// directions. No @use in this batch, so no foreign partial classes; loud
// /* */ and silent // comments are stripped on BOTH sides before comparison.
//
// MUT: rollout-batch1-coverage -- deleting any include_scss! invocation
// below, or weakening either direction of the cross-check, reds the
// driver test via the per-sheet entries.

// `#[path]` because this file is compiled two ways: as its own integration
// test (crate root, `tests/` is the search dir) and as a child module of
// `tests/mod.rs` (where a bare `mod scss_lex;` would look under
// `tests/<this file>/`). Anchoring the path makes both resolve the same file.
#[path = "scss_lex.rs"]
mod scss_lex;

use tairitsu_macros::include_scss;

include_scss!("src/styles/vue-mirror/components/HkAdaptiveDialog.scss", enum_name: AdaptiveDialogSheet);
include_scss!("src/styles/vue-mirror/components/HkAmbientLayer.scss", enum_name: AmbientLayerSheet);
include_scss!("src/styles/vue-mirror/components/HkAudioPlayer.scss", enum_name: AudioPlayerSheet);
include_scss!("src/styles/vue-mirror/components/HkAuthHandoff.scss", enum_name: AuthHandoffSheet);
include_scss!("src/styles/vue-mirror/components/HkBarChart.scss", enum_name: BarChartSheet);
include_scss!("src/styles/vue-mirror/components/HkBlankCanvas.scss", enum_name: BlankCanvasSheet);
include_scss!("src/styles/vue-mirror/components/HkCalendarHeatmap.scss", enum_name: CalendarHeatmapSheet);
include_scss!("src/styles/vue-mirror/components/HkCanvas.scss", enum_name: CanvasSheet);
include_scss!("src/styles/vue-mirror/components/HkCardList.scss", enum_name: CardListSheet);
include_scss!("src/styles/vue-mirror/components/HkCarousel.scss", enum_name: CarouselSheet);
include_scss!("src/styles/vue-mirror/components/HkCopyBadge.scss", enum_name: CopyBadgeSheet);
include_scss!("src/styles/vue-mirror/components/HkCornerBadge.scss", enum_name: CornerBadgeSheet);
include_scss!("src/styles/vue-mirror/components/HkCrossfade.scss", enum_name: CrossfadeSheet);
include_scss!("src/styles/vue-mirror/components/HkDateTag.scss", enum_name: DateTagSheet);
include_scss!("src/styles/vue-mirror/components/HkDivider.scss", enum_name: DividerSheet);
include_scss!("src/styles/vue-mirror/components/HkDonutChart.scss", enum_name: DonutChartSheet);
include_scss!("src/styles/vue-mirror/components/HkDragLayer.scss", enum_name: DragLayerSheet);
include_scss!("src/styles/vue-mirror/components/HkExpansionPanel.scss", enum_name: ExpansionPanelSheet);
include_scss!("src/styles/vue-mirror/components/HkFileField.scss", enum_name: FileFieldSheet);
include_scss!("src/styles/vue-mirror/components/HkFileUpload.scss", enum_name: FileUploadSheet);
include_scss!("src/styles/vue-mirror/components/HkFilterBar.scss", enum_name: FilterBarSheet);
include_scss!("src/styles/vue-mirror/components/HkFilterChip.scss", enum_name: FilterChipSheet);
include_scss!("src/styles/vue-mirror/components/HkFilterTrigger.scss", enum_name: FilterTriggerSheet);
include_scss!("src/styles/vue-mirror/components/HkFloatingLayer.scss", enum_name: FloatingLayerSheet);
include_scss!("src/styles/vue-mirror/components/HkGaugeRing.scss", enum_name: GaugeRingSheet);
include_scss!("src/styles/vue-mirror/components/HkHeaderPicker.scss", enum_name: HeaderPickerSheet);
include_scss!("src/styles/vue-mirror/components/HkHoverRevealAction.scss", enum_name: HoverRevealActionSheet);
include_scss!("src/styles/vue-mirror/components/HkIconButtonGroup.scss", enum_name: IconButtonGroupSheet);
include_scss!("src/styles/vue-mirror/components/HkIconButtonVars.scss", enum_name: IconButtonVarsSheet);
include_scss!("src/styles/vue-mirror/components/HkIconChip.scss", enum_name: IconChipSheet);
include_scss!("src/styles/vue-mirror/components/HkIcon.scss", enum_name: IconSheet);
include_scss!("src/styles/vue-mirror/components/HkImagePreview.scss", enum_name: ImagePreviewSheet);
include_scss!("src/styles/vue-mirror/components/HkInfiniteTail.scss", enum_name: InfiniteTailSheet);
include_scss!("src/styles/vue-mirror/components/HkKanban.scss", enum_name: KanbanSheet);
include_scss!("src/styles/vue-mirror/components/HkKeywordSearchModal.scss", enum_name: KeywordSearchModalSheet);
include_scss!("src/styles/vue-mirror/components/HkLabel.scss", enum_name: LabelSheet);
include_scss!("src/styles/vue-mirror/components/HkListTransition.scss", enum_name: ListTransitionSheet);
include_scss!("src/styles/vue-mirror/components/HkLoadMore.scss", enum_name: LoadMoreSheet);
include_scss!("src/styles/vue-mirror/components/HkLocalePicker.scss", enum_name: LocalePickerSheet);
include_scss!("src/styles/vue-mirror/components/HkLocalizedInput.scss", enum_name: LocalizedInputSheet);
include_scss!("src/styles/vue-mirror/components/HkMediaPlayer.scss", enum_name: MediaPlayerSheet);
include_scss!("src/styles/vue-mirror/components/HkMediaVisualizer.scss", enum_name: MediaVisualizerSheet);
include_scss!("src/styles/vue-mirror/components/HkMenuIdentityItem.scss", enum_name: MenuIdentityItemSheet);
include_scss!("src/styles/vue-mirror/components/HkMenuPanel.scss", enum_name: MenuPanelSheet);
include_scss!("src/styles/vue-mirror/components/HkNumberInput.scss", enum_name: NumberInputSheet);
include_scss!("src/styles/vue-mirror/components/HkNumberSteppers.scss", enum_name: NumberSteppersSheet);
include_scss!("src/styles/vue-mirror/components/HkPageHeader.scss", enum_name: PageHeaderSheet);
include_scss!("src/styles/vue-mirror/components/HkPaneHolder.scss", enum_name: PaneHolderSheet);
include_scss!("src/styles/vue-mirror/components/HkPersistentToastGroup.scss", enum_name: PersistentToastGroupSheet);
include_scss!("src/styles/vue-mirror/components/HkPersistentToast.scss", enum_name: PersistentToastSheet);
include_scss!("src/styles/vue-mirror/components/HkPhaseTransition.scss", enum_name: PhaseTransitionSheet);
include_scss!("src/styles/vue-mirror/components/HkPhoneInput.scss", enum_name: PhoneInputSheet);
include_scss!("src/styles/vue-mirror/components/HkPickerPane.scss", enum_name: PickerPaneSheet);
include_scss!("src/styles/vue-mirror/components/HkProgressBar.scss", enum_name: ProgressBarSheet);
include_scss!("src/styles/vue-mirror/components/HkQrCode.scss", enum_name: QrCodeSheet);
include_scss!("src/styles/vue-mirror/components/HkRollingNumber.scss", enum_name: RollingNumberSheet);
include_scss!("src/styles/vue-mirror/components/HkScreenIdentifyCard.scss", enum_name: ScreenIdentifyCardSheet);
include_scss!("src/styles/vue-mirror/components/HkSearchInput.scss", enum_name: SearchInputSheet);
include_scss!("src/styles/vue-mirror/components/HkSearchTrigger.scss", enum_name: SearchTriggerSheet);
include_scss!("src/styles/vue-mirror/components/HkSectionCard.scss", enum_name: SectionCardSheet);
include_scss!("src/styles/vue-mirror/components/HkSettingsDialog.scss", enum_name: SettingsDialogSheet);
include_scss!("src/styles/vue-mirror/components/HkShareBar.scss", enum_name: ShareBarSheet);
include_scss!("src/styles/vue-mirror/components/HkSidebarRail.scss", enum_name: SidebarRailSheet);
include_scss!("src/styles/vue-mirror/components/HkSkeleton.scss", enum_name: SkeletonSheet);
include_scss!("src/styles/vue-mirror/components/HkSliderField.scss", enum_name: SliderFieldSheet);
include_scss!("src/styles/vue-mirror/components/HkSolarLocationSetting.scss", enum_name: SolarLocationSettingSheet);
include_scss!("src/styles/vue-mirror/components/HkStatCard.scss", enum_name: StatCardSheet);
include_scss!("src/styles/vue-mirror/components/HkStatusRow.scss", enum_name: StatusRowSheet);
include_scss!("src/styles/vue-mirror/components/HkStepFlow.scss", enum_name: StepFlowSheet);
include_scss!("src/styles/vue-mirror/components/HkStepGuide.scss", enum_name: StepGuideSheet);
include_scss!("src/styles/vue-mirror/components/HkTabs.scss", enum_name: TabsSheet);
include_scss!("src/styles/vue-mirror/components/HkTimeline.scss", enum_name: TimelineSheet);
include_scss!("src/styles/vue-mirror/components/HkTimeZoneGlobe.scss", enum_name: TimeZoneGlobeSheet);
include_scss!("src/styles/vue-mirror/components/HkTokenInput.scss", enum_name: TokenInputSheet);
include_scss!("src/styles/vue-mirror/components/HkTooltip.scss", enum_name: TooltipSheet);
include_scss!("src/styles/vue-mirror/components/HkTransitionContainer.scss", enum_name: TransitionContainerSheet);
include_scss!("src/styles/vue-mirror/components/HkTreemap.scss", enum_name: TreemapSheet);
include_scss!("src/styles/vue-mirror/components/HkTreeNode.scss", enum_name: TreeNodeSheet);
include_scss!("src/styles/vue-mirror/components/HkTree.scss", enum_name: TreeSheet);
include_scss!("src/styles/vue-mirror/components/HkUserGuide.scss", enum_name: UserGuideSheet);
include_scss!("src/styles/vue-mirror/components/HkVideoPlayer.scss", enum_name: VideoPlayerSheet);
include_scss!("src/styles/vue-mirror/components/HkVirtualTree.scss", enum_name: VirtualTreeSheet);
include_scss!("src/styles/vue-mirror/components/HkWallpaperBackdrop.scss", enum_name: WallpaperBackdropSheet);
include_scss!("src/styles/vue-mirror/components/HkWaterfall.scss", enum_name: WaterfallSheet);
include_scss!("src/styles/vue-mirror/components/HkWindowControls.scss", enum_name: WindowControlsSheet);
include_scss!("src/styles/vue-mirror/components/HkWindowedItem.scss", enum_name: WindowedItemSheet);
include_scss!("src/styles/vue-mirror/components/HkZoomControls.scss", enum_name: ZoomControlsSheet);
include_scss!("src/styles/vue-mirror/components/HkAuthSubmitButton.scss", enum_name: AuthSubmitButtonSheet);
include_scss!("src/styles/vue-mirror/components/HkCaptchaModal.scss", enum_name: CaptchaModalSheet);
include_scss!("src/styles/vue-mirror/components/HkCaptchaWidget.scss", enum_name: CaptchaWidgetSheet);
include_scss!("src/styles/vue-mirror/components/HkColorSchemeDialog.scss", enum_name: ColorSchemeDialogSheet);
include_scss!("src/styles/vue-mirror/components/HkCookieConsent.scss", enum_name: CookieConsentSheet);
include_scss!("src/styles/vue-mirror/components/HkMfaVerifyCard.scss", enum_name: MfaVerifyCardSheet);
include_scss!("src/styles/vue-mirror/components/HkSecretRevealModal.scss", enum_name: SecretRevealModalSheet);

/// (sheet name, compiled class names, compiled count) for the driver leg.
fn batch_entries() -> Vec<(
    &'static str,
    std::collections::BTreeSet<&'static str>,
    usize,
)> {
    vec![
        (
            "HkAdaptiveDialog",
            {
                let names: std::collections::BTreeSet<&str> = AdaptiveDialogSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            AdaptiveDialogSheet::COUNT,
        ),
        (
            "HkAmbientLayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    AmbientLayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AmbientLayerSheet::COUNT,
        ),
        (
            "HkAudioPlayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    AudioPlayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AudioPlayerSheet::COUNT,
        ),
        (
            "HkAuthHandoff",
            {
                let names: std::collections::BTreeSet<&str> =
                    AuthHandoffSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            AuthHandoffSheet::COUNT,
        ),
        (
            "HkBarChart",
            {
                let names: std::collections::BTreeSet<&str> =
                    BarChartSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            BarChartSheet::COUNT,
        ),
        (
            "HkBlankCanvas",
            {
                let names: std::collections::BTreeSet<&str> =
                    BlankCanvasSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            BlankCanvasSheet::COUNT,
        ),
        (
            "HkCalendarHeatmap",
            {
                let names: std::collections::BTreeSet<&str> = CalendarHeatmapSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            CalendarHeatmapSheet::COUNT,
        ),
        (
            "HkCanvas",
            {
                let names: std::collections::BTreeSet<&str> =
                    CanvasSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CanvasSheet::COUNT,
        ),
        (
            "HkCardList",
            {
                let names: std::collections::BTreeSet<&str> =
                    CardListSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CardListSheet::COUNT,
        ),
        (
            "HkCarousel",
            {
                let names: std::collections::BTreeSet<&str> =
                    CarouselSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CarouselSheet::COUNT,
        ),
        (
            "HkCopyBadge",
            {
                let names: std::collections::BTreeSet<&str> =
                    CopyBadgeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CopyBadgeSheet::COUNT,
        ),
        (
            "HkCornerBadge",
            {
                let names: std::collections::BTreeSet<&str> =
                    CornerBadgeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CornerBadgeSheet::COUNT,
        ),
        (
            "HkCrossfade",
            {
                let names: std::collections::BTreeSet<&str> =
                    CrossfadeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CrossfadeSheet::COUNT,
        ),
        (
            "HkDateTag",
            {
                let names: std::collections::BTreeSet<&str> =
                    DateTagSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DateTagSheet::COUNT,
        ),
        (
            "HkDivider",
            {
                let names: std::collections::BTreeSet<&str> =
                    DividerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DividerSheet::COUNT,
        ),
        (
            "HkDonutChart",
            {
                let names: std::collections::BTreeSet<&str> =
                    DonutChartSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DonutChartSheet::COUNT,
        ),
        (
            "HkDragLayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    DragLayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            DragLayerSheet::COUNT,
        ),
        (
            "HkExpansionPanel",
            {
                let names: std::collections::BTreeSet<&str> = ExpansionPanelSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ExpansionPanelSheet::COUNT,
        ),
        (
            "HkFileField",
            {
                let names: std::collections::BTreeSet<&str> =
                    FileFieldSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FileFieldSheet::COUNT,
        ),
        (
            "HkFileUpload",
            {
                let names: std::collections::BTreeSet<&str> =
                    FileUploadSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FileUploadSheet::COUNT,
        ),
        (
            "HkFilterBar",
            {
                let names: std::collections::BTreeSet<&str> =
                    FilterBarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FilterBarSheet::COUNT,
        ),
        (
            "HkFilterChip",
            {
                let names: std::collections::BTreeSet<&str> =
                    FilterChipSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FilterChipSheet::COUNT,
        ),
        (
            "HkFilterTrigger",
            {
                let names: std::collections::BTreeSet<&str> =
                    FilterTriggerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FilterTriggerSheet::COUNT,
        ),
        (
            "HkFloatingLayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    FloatingLayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            FloatingLayerSheet::COUNT,
        ),
        (
            "HkGaugeRing",
            {
                let names: std::collections::BTreeSet<&str> =
                    GaugeRingSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            GaugeRingSheet::COUNT,
        ),
        (
            "HkHeaderPicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    HeaderPickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            HeaderPickerSheet::COUNT,
        ),
        (
            "HkHoverRevealAction",
            {
                let names: std::collections::BTreeSet<&str> = HoverRevealActionSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            HoverRevealActionSheet::COUNT,
        ),
        (
            "HkIconButtonGroup",
            {
                let names: std::collections::BTreeSet<&str> = IconButtonGroupSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            IconButtonGroupSheet::COUNT,
        ),
        (
            "HkIconButtonVars",
            {
                let names: std::collections::BTreeSet<&str> = IconButtonVarsSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            IconButtonVarsSheet::COUNT,
        ),
        (
            "HkIconChip",
            {
                let names: std::collections::BTreeSet<&str> =
                    IconChipSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            IconChipSheet::COUNT,
        ),
        (
            "HkIcon",
            {
                let names: std::collections::BTreeSet<&str> =
                    IconSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            IconSheet::COUNT,
        ),
        (
            "HkImagePreview",
            {
                let names: std::collections::BTreeSet<&str> =
                    ImagePreviewSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ImagePreviewSheet::COUNT,
        ),
        (
            "HkInfiniteTail",
            {
                let names: std::collections::BTreeSet<&str> =
                    InfiniteTailSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            InfiniteTailSheet::COUNT,
        ),
        (
            "HkKanban",
            {
                let names: std::collections::BTreeSet<&str> =
                    KanbanSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            KanbanSheet::COUNT,
        ),
        (
            "HkKeywordSearchModal",
            {
                let names: std::collections::BTreeSet<&str> = KeywordSearchModalSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            KeywordSearchModalSheet::COUNT,
        ),
        (
            "HkLabel",
            {
                let names: std::collections::BTreeSet<&str> =
                    LabelSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LabelSheet::COUNT,
        ),
        (
            "HkListTransition",
            {
                let names: std::collections::BTreeSet<&str> = ListTransitionSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ListTransitionSheet::COUNT,
        ),
        (
            "HkLoadMore",
            {
                let names: std::collections::BTreeSet<&str> =
                    LoadMoreSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LoadMoreSheet::COUNT,
        ),
        (
            "HkLocalePicker",
            {
                let names: std::collections::BTreeSet<&str> =
                    LocalePickerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            LocalePickerSheet::COUNT,
        ),
        (
            "HkLocalizedInput",
            {
                let names: std::collections::BTreeSet<&str> = LocalizedInputSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            LocalizedInputSheet::COUNT,
        ),
        (
            "HkMediaPlayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    MediaPlayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MediaPlayerSheet::COUNT,
        ),
        (
            "HkMediaVisualizer",
            {
                let names: std::collections::BTreeSet<&str> = MediaVisualizerSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            MediaVisualizerSheet::COUNT,
        ),
        (
            "HkMenuIdentityItem",
            {
                let names: std::collections::BTreeSet<&str> = MenuIdentityItemSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            MenuIdentityItemSheet::COUNT,
        ),
        (
            "HkMenuPanel",
            {
                let names: std::collections::BTreeSet<&str> =
                    MenuPanelSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MenuPanelSheet::COUNT,
        ),
        (
            "HkNumberInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    NumberInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            NumberInputSheet::COUNT,
        ),
        (
            "HkNumberSteppers",
            {
                let names: std::collections::BTreeSet<&str> = NumberSteppersSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            NumberSteppersSheet::COUNT,
        ),
        (
            "HkPageHeader",
            {
                let names: std::collections::BTreeSet<&str> =
                    PageHeaderSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PageHeaderSheet::COUNT,
        ),
        (
            "HkPaneHolder",
            {
                let names: std::collections::BTreeSet<&str> =
                    PaneHolderSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PaneHolderSheet::COUNT,
        ),
        (
            "HkPersistentToastGroup",
            {
                let names: std::collections::BTreeSet<&str> = PersistentToastGroupSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PersistentToastGroupSheet::COUNT,
        ),
        (
            "HkPersistentToast",
            {
                let names: std::collections::BTreeSet<&str> = PersistentToastSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PersistentToastSheet::COUNT,
        ),
        (
            "HkPhaseTransition",
            {
                let names: std::collections::BTreeSet<&str> = PhaseTransitionSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            PhaseTransitionSheet::COUNT,
        ),
        (
            "HkPhoneInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    PhoneInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PhoneInputSheet::COUNT,
        ),
        (
            "HkPickerPane",
            {
                let names: std::collections::BTreeSet<&str> =
                    PickerPaneSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            PickerPaneSheet::COUNT,
        ),
        (
            "HkProgressBar",
            {
                let names: std::collections::BTreeSet<&str> =
                    ProgressBarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ProgressBarSheet::COUNT,
        ),
        (
            "HkQrCode",
            {
                let names: std::collections::BTreeSet<&str> =
                    QrCodeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            QrCodeSheet::COUNT,
        ),
        (
            "HkRollingNumber",
            {
                let names: std::collections::BTreeSet<&str> =
                    RollingNumberSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            RollingNumberSheet::COUNT,
        ),
        (
            "HkScreenIdentifyCard",
            {
                let names: std::collections::BTreeSet<&str> = ScreenIdentifyCardSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ScreenIdentifyCardSheet::COUNT,
        ),
        (
            "HkSearchInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    SearchInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SearchInputSheet::COUNT,
        ),
        (
            "HkSearchTrigger",
            {
                let names: std::collections::BTreeSet<&str> =
                    SearchTriggerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SearchTriggerSheet::COUNT,
        ),
        (
            "HkSectionCard",
            {
                let names: std::collections::BTreeSet<&str> =
                    SectionCardSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SectionCardSheet::COUNT,
        ),
        (
            "HkSettingsDialog",
            {
                let names: std::collections::BTreeSet<&str> = SettingsDialogSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            SettingsDialogSheet::COUNT,
        ),
        (
            "HkShareBar",
            {
                let names: std::collections::BTreeSet<&str> =
                    ShareBarSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ShareBarSheet::COUNT,
        ),
        (
            "HkSidebarRail",
            {
                let names: std::collections::BTreeSet<&str> =
                    SidebarRailSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SidebarRailSheet::COUNT,
        ),
        (
            "HkSkeleton",
            {
                let names: std::collections::BTreeSet<&str> =
                    SkeletonSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SkeletonSheet::COUNT,
        ),
        (
            "HkSliderField",
            {
                let names: std::collections::BTreeSet<&str> =
                    SliderFieldSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            SliderFieldSheet::COUNT,
        ),
        (
            "HkSolarLocationSetting",
            {
                let names: std::collections::BTreeSet<&str> = SolarLocationSettingSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            SolarLocationSettingSheet::COUNT,
        ),
        (
            "HkStatCard",
            {
                let names: std::collections::BTreeSet<&str> =
                    StatCardSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StatCardSheet::COUNT,
        ),
        (
            "HkStatusRow",
            {
                let names: std::collections::BTreeSet<&str> =
                    StatusRowSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StatusRowSheet::COUNT,
        ),
        (
            "HkStepFlow",
            {
                let names: std::collections::BTreeSet<&str> =
                    StepFlowSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StepFlowSheet::COUNT,
        ),
        (
            "HkStepGuide",
            {
                let names: std::collections::BTreeSet<&str> =
                    StepGuideSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            StepGuideSheet::COUNT,
        ),
        (
            "HkTabs",
            {
                let names: std::collections::BTreeSet<&str> =
                    TabsSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TabsSheet::COUNT,
        ),
        (
            "HkTimeline",
            {
                let names: std::collections::BTreeSet<&str> =
                    TimelineSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TimelineSheet::COUNT,
        ),
        (
            "HkTimeZoneGlobe",
            {
                let names: std::collections::BTreeSet<&str> =
                    TimeZoneGlobeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TimeZoneGlobeSheet::COUNT,
        ),
        (
            "HkTokenInput",
            {
                let names: std::collections::BTreeSet<&str> =
                    TokenInputSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TokenInputSheet::COUNT,
        ),
        (
            "HkTooltip",
            {
                let names: std::collections::BTreeSet<&str> =
                    TooltipSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TooltipSheet::COUNT,
        ),
        (
            "HkTransitionContainer",
            {
                let names: std::collections::BTreeSet<&str> = TransitionContainerSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            TransitionContainerSheet::COUNT,
        ),
        (
            "HkTreemap",
            {
                let names: std::collections::BTreeSet<&str> =
                    TreemapSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TreemapSheet::COUNT,
        ),
        (
            "HkTreeNode",
            {
                let names: std::collections::BTreeSet<&str> =
                    TreeNodeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TreeNodeSheet::COUNT,
        ),
        (
            "HkTree",
            {
                let names: std::collections::BTreeSet<&str> =
                    TreeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            TreeSheet::COUNT,
        ),
        (
            "HkUserGuide",
            {
                let names: std::collections::BTreeSet<&str> =
                    UserGuideSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            UserGuideSheet::COUNT,
        ),
        (
            "HkVideoPlayer",
            {
                let names: std::collections::BTreeSet<&str> =
                    VideoPlayerSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            VideoPlayerSheet::COUNT,
        ),
        (
            "HkVirtualTree",
            {
                let names: std::collections::BTreeSet<&str> =
                    VirtualTreeSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            VirtualTreeSheet::COUNT,
        ),
        (
            "HkWallpaperBackdrop",
            {
                let names: std::collections::BTreeSet<&str> = WallpaperBackdropSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            WallpaperBackdropSheet::COUNT,
        ),
        (
            "HkWaterfall",
            {
                let names: std::collections::BTreeSet<&str> =
                    WaterfallSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            WaterfallSheet::COUNT,
        ),
        (
            "HkWindowControls",
            {
                let names: std::collections::BTreeSet<&str> = WindowControlsSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            WindowControlsSheet::COUNT,
        ),
        (
            "HkWindowedItem",
            {
                let names: std::collections::BTreeSet<&str> =
                    WindowedItemSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            WindowedItemSheet::COUNT,
        ),
        (
            "HkZoomControls",
            {
                let names: std::collections::BTreeSet<&str> =
                    ZoomControlsSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            ZoomControlsSheet::COUNT,
        ),
        (
            "HkAuthSubmitButton",
            {
                let names: std::collections::BTreeSet<&str> = AuthSubmitButtonSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            AuthSubmitButtonSheet::COUNT,
        ),
        (
            "HkCaptchaModal",
            {
                let names: std::collections::BTreeSet<&str> =
                    CaptchaModalSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CaptchaModalSheet::COUNT,
        ),
        (
            "HkCaptchaWidget",
            {
                let names: std::collections::BTreeSet<&str> =
                    CaptchaWidgetSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CaptchaWidgetSheet::COUNT,
        ),
        (
            "HkColorSchemeDialog",
            {
                let names: std::collections::BTreeSet<&str> = ColorSchemeDialogSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            ColorSchemeDialogSheet::COUNT,
        ),
        (
            "HkCookieConsent",
            {
                let names: std::collections::BTreeSet<&str> =
                    CookieConsentSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            CookieConsentSheet::COUNT,
        ),
        (
            "HkMfaVerifyCard",
            {
                let names: std::collections::BTreeSet<&str> =
                    MfaVerifyCardSheet::ALL.iter().map(|v| v.as_str()).collect();
                names
            },
            MfaVerifyCardSheet::COUNT,
        ),
        (
            "HkSecretRevealModal",
            {
                let names: std::collections::BTreeSet<&str> = SecretRevealModalSheet::ALL
                    .iter()
                    .map(|v| v.as_str())
                    .collect();
                names
            },
            SecretRevealModalSheet::COUNT,
        ),
    ]
}

/// Independent source-level scan of one sheet: comment-stripping, full
/// selector vocabulary, `&`-suffix resolution.
///
/// Batch 1 keeps `@` statements in the stream (`AtPolicy::Keep`): every
/// sheet in this batch is self-contained -- no `@use`, no `@include` -- so a
/// dotted mixin name cannot occur. The moment a batch-1 sheet gains an
/// Batch 1 keeps `@` statements in the stream (`AtPolicy::Keep`): every
/// sheet in this batch is self-contained -- zero `@use`, zero `@include` -- so a
/// dotted mixin name cannot occur. A batch-1 sheet that gains an `@include`
/// belongs in batch 2 (the subset leg, whose driver pins the walker's
/// at-statement arm under `AtPolicy::Strip`).
fn rollout_sheet_atoms(sheet: &str) -> std::collections::BTreeSet<String> {
    let mut atoms = std::collections::BTreeSet::new();
    scss_lex::walk_classes(
        sheet,
        scss_lex::LexPolicy::new(scss_lex::ClassVocab::Any),
        |name, _| {
            atoms.insert(name);
        },
    );
    atoms
}

// `#[path]` because this file is compiled two ways (see scss_lex.rs); the
// membership pin lives in its own file so the batch-2 driver can call the
// same one -- a pin with a single call site is one deleted line from off.
#[path = "batch_membership.rs"]
mod batch_membership;

use batch_membership::assert_batch_membership;

#[test]
fn rollout_batch1_enums_match_the_scanner_in_both_directions() {
    let mut failures: Vec<String> = Vec::new();
    // Coverage pin (rvs4b M1): the driver is blind to table rows it does
    // MUT: rollout-batch1-coverage -- truncating tracked_sheet_files or
    // deleting table rows reds this pin.
    // not iterate, so the batch size itself is pinned -- deleting rows (or
    // invocations) drops this count and reds the batch.
    assert_eq!(
        batch_entries().len(),
        94,
        "batch coverage shrank -- a sheet lost its generated enum",
    );
    // The MEMBER SET, not the count: called from both drivers via #[path].
    assert_batch_membership(
        &batch_entries(),
        &std::fs::read_to_string(
            std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("tests/scss_enum_rollout_batch2_tests.rs"),
        )
        .expect("batch2 source"),
        "batch2_entries",
        // Batch 2's table heads as read from its source. The value sat at
        // 82 while rows kept landing (#1992-#1998 added three, #2035 pinned
        // them); the batch-1 driver had been red on this pin since before
        // this change, and HkImageAnnotator is the row that crosses it here;
        // #2132's sibling marker layer adds the next; #2181's HkRateTag
        // (transfer-rate readout) adds the one after that.
        89,
    );
    for (sheet, compiled_set, count) in batch_entries() {
        if compiled_set.len() != count {
            failures.push(format!(
                "{}: COUNT {} != ALL.len() {}",
                sheet,
                count,
                compiled_set.len()
            ));
            continue;
        }
        let compiled = compiled_set;
        let source = std::fs::read_to_string(format!(
            "{}/src/styles/vue-mirror/components/{}.scss",
            env!("CARGO_MANIFEST_DIR"),
            sheet
        ))
        .expect("sheet source must be readable");
        let scanned = rollout_sheet_atoms(&source);
        for atom in &compiled {
            if !scanned.contains(*atom) {
                failures.push(format!(
                    "{}: compiled class `{}` is NOT visible to the source scan",
                    sheet, atom
                ));
            }
        }
        // MUT: empty-rule-whitelist -- a scanned atom missing from the
        // compiled set outside this per-sheet list reds the batch
        // (rv205a/rv-b3b measured on HkCalendarHeatmap's empty base rule).
        // Known empty-rule exceptions, scoped PER SHEET (a bare string list
        // would silently excuse the same name on a different sheet --
        // rv205a's review note): grass drops a selector whose block has no
        // declarations of its own (the class carries no styles), so the
        // compiled enum is RIGHT to exclude it. rv-b3b measured this on
        // HkCalendarHeatmap's base rule. Any disagreement OUTSIDE this list
        // still reds the batch.
        let known_styled_elsewhere: &[(&str, &str)] =
            &[("HkCalendarHeatmap", "hk-calendar-heatmap")];
        for atom in &scanned {
            if compiled.contains(atom.as_str()) {
                continue;
            }
            if known_styled_elsewhere.contains(&(sheet, atom.as_str())) {
                continue;
            }
            failures.push(format!(
                "{}: scanned atom `{}` never made it into the compiled enum",
                sheet, atom
            ));
        }
    }
    assert!(
        failures.is_empty(),
        "rollout batch 1 has {} disagreement(s):\n{}",
        failures.len(),
        failures.join("\n")
    );
}
