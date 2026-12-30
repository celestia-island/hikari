//! Styling infrastructure
//!
//! Provides styling system infrastructure for Hikari components
//! including a [`StyleRegistry`] for managing CSS styles
//! and a [`StyledComponent`] trait for styled components.

use std::collections::HashMap;

/// Registry for managing component CSS styles
#[derive(Default, Clone)]
pub struct StyleRegistry {
    styles: HashMap<&'static str, &'static str>,
}

impl StyleRegistry {
    /// Registers a component's CSS styles with the given name
    pub fn register(&mut self, name: &'static str, css: &'static str) {
        self.styles.insert(name, css);
    }

    /// Registers the canonical Vue token fallbacks (`:root` custom
    /// properties) mirrored from `packages/vue/src/tokens.scss` +
    /// `scale.scss`. The mirrored component sheets reference this runtime
    /// vocabulary (`--color-*`, `--space-*`, `--radius-*`, ...); without
    /// these fallbacks their `var()` uses are invalid at computed-value
    /// time for a host that only assembles the registry bundle.
    /// Registers the mirrored shared chrome the family surfaces render
    /// from but do not define: the window-close affordance
    /// (`.hk-window-close`) and the button voice (`.hk-btn*`). Same
    /// rationale as the token fallbacks — a registry-only host must get the
    /// same shared layers the builder bundle carries.
    pub fn register_vue_chrome(&mut self) {
        self.register("vue-window-close", vue_window_close_css());
        self.register("vue-button-chrome", vue_button_chrome_css());
        self.register("vue-corner-badge", vue_corner_badge_css());
        self.register("vue-pill-toggle-group", vue_pill_toggle_group_css());
        self.register("vue-sidebar-rail", vue_sidebar_rail_css());
        // The `s-*` shell geometry (AdminShell / StatusBar / [data-compact]).
        self.register("vue-admin-tokens", vue_admin_tokens_css());
        self.register("vue-hk-menu", vue_hk_menu_css());
    }

    pub fn register_vue_token_fallbacks(&mut self) {
        // BOTH canonical base layers: `tokens.scss` carries the channel
        // vocabulary (--color-*) and `scale.scss` the spacing/radius/type
        // scale (--space-*, --radius-*, --text-*, ...). The mirrored family
        // sheets reference both, so a registry-only host needs both.
        self.register("vue-token-fallbacks", vue_token_fallbacks_css());
        self.register("vue-scale-fallbacks", vue_scale_fallbacks_css());
    }

    /// Returns all registered CSS as a single bundled string
    pub fn css_bundle(&self) -> String {
        // Deterministic order: HashMap iteration order would make the bundle
        // (and any same-specificity token override) depend on the hasher
        // seed. Sort by registration name so `:root` layers concatenate in a
        // stable, reviewable order.
        let mut names: Vec<&&'static str> = self.styles.keys().collect();
        names.sort();
        names
            .into_iter()
            .map(|name| self.styles[name])
            .collect::<Vec<_>>()
            .join("\n")
    }

    /// Gets the CSS for a component by name
    pub fn get(&self, name: &str) -> Option<&'static str> {
        self.styles.get(name).copied()
    }

    /// Returns a clone of all registered styles
    pub fn get_all(&self) -> HashMap<&'static str, &'static str> {
        self.styles.clone()
    }

    /// Checks if a component is registered
    pub fn has(&self, name: &str) -> bool {
        self.styles.contains_key(name)
    }

    /// Returns the number of registered components
    pub fn len(&self) -> usize {
        self.styles.len()
    }

    /// Returns true if no components are registered
    pub fn is_empty(&self) -> bool {
        self.styles.is_empty()
    }

    /// Registers all basic components
    #[cfg(feature = "basic")]
    pub fn register_basic_components(&mut self) {
        use crate::basic::{
            ArrowComponent, AvatarComponent, BadgeComponent, ButtonComponent, CanvasComponent,
            CardComponent, CheckboxComponent, ColorPickerComponent, DatePickerComponent,
            DateTagComponent, DateTimePickerComponent, FabComponent, FileBrowserDialogComponent,
            RateTagComponent,
            FileFieldComponent, FilePickerFieldComponent, FileUploadComponent, IconButtonComponent,
            IconButtonGroupComponent, IconChipComponent, InputComponent, KbdComponent,
            LabelComponent, OtpInputComponent, PhoneInputComponent, RadioGroupComponent,
            RollingNumberComponent, SearchInputComponent, SelectComponent, SliderComponent,
            SliderFieldComponent, SwitchComponent, TagInputComponent, TemplateTextComponent,
            TextareaComponent, TimeZoneGlobeComponent, TokenInputComponent,
        };
        // The glyph primitive (Vue `HkIcon`). Registered FIRST of the family
        // that consumes it: `HkIcon.scss` is the only source of `.hk-icon` and
        // its size rungs since the legacy `components/icon.scss` retired.
        crate::utils::IconPrimitiveComponent::register(self);
        ArrowComponent::register(self);
        ButtonComponent::register(self);
        IconButtonGroupComponent::register(self);
        AvatarComponent::register(self);
        IconChipComponent::register(self);
        KbdComponent::register(self);
        LabelComponent::register(self);
        CanvasComponent::register(self);
        InputComponent::register(self);
        CardComponent::register(self);
        BadgeComponent::register(self);
        CheckboxComponent::register(self);
        RadioGroupComponent::register(self);
        SelectComponent::register(self);
        SwitchComponent::register(self);
        SliderComponent::register(self);
        TextareaComponent::register(self);
        IconButtonComponent::register(self);
        FileUploadComponent::register(self);
        DatePickerComponent::register(self);
        ColorPickerComponent::register(self);
        DateTagComponent::register(self);
        RateTagComponent::register(self);
        DateTimePickerComponent::register(self);
        FabComponent::register(self);
        FileBrowserDialogComponent::register(self);
        FileFieldComponent::register(self);
        FilePickerFieldComponent::register(self);
        OtpInputComponent::register(self);
        PhoneInputComponent::register(self);
        RollingNumberComponent::register(self);
        SearchInputComponent::register(self);
        SliderFieldComponent::register(self);
        TagInputComponent::register(self);
        TemplateTextComponent::register(self);
        TimeZoneGlobeComponent::register(self);
        TokenInputComponent::register(self);
    }

    #[cfg(not(feature = "basic"))]
    pub fn register_basic_components(&mut self) {
        // No-op
    }

    /// Registers all data components
    #[cfg(feature = "data")]
    pub fn register_data_components(&mut self) {
        use crate::data::{
            BarChartComponent, CalendarHeatmapComponent, CardListComponent, CollapseComponent,
            DataTableComponent, DonutChartComponent, DragComponent, FilterBarComponent,
            FilterChipComponent, FilterOperatorIconComponent, FilterPanelComponent,
            FilterTriggerComponent, GaugeRingComponent, PaginationComponent,
            SelectionGridComponent, SelectionWaterfallComponent, StatCardComponent, TableComponent,
            TagDotRowComponent, TreeComponent, TreeNodeComponent, TreemapComponent,
            TreemapStageComponent, TrendChartComponent, UserPickerComponent,
            VirtualScrollComponent, WaterfallComponent,
        };
        TableComponent::register(self);
        DataTableComponent::register(self);
        TagDotRowComponent::register(self);
        UserPickerComponent::register(self);
        TreeComponent::register(self);
        TreeNodeComponent::register(self);
        BarChartComponent::register(self);
        CardListComponent::register(self);
        DonutChartComponent::register(self);
        FilterBarComponent::register(self);
        PaginationComponent::register(self);
        FilterChipComponent::register(self);
        FilterOperatorIconComponent::register(self);
        FilterPanelComponent::register(self);
        FilterTriggerComponent::register(self);
        GaugeRingComponent::register(self);
        SelectionGridComponent::register(self);
        SelectionWaterfallComponent::register(self);
        StatCardComponent::register(self);
        TrendChartComponent::register(self);
        TreemapComponent::register(self);
        TreemapStageComponent::register(self);
        CalendarHeatmapComponent::register(self);
        WaterfallComponent::register(self);
        VirtualScrollComponent::register(self);
        CollapseComponent::register(self);
        DragComponent::register(self);
    }

    #[cfg(not(feature = "data"))]
    pub fn register_data_components(&mut self) {
        // No-op
    }

    /// Registers all feedback components
    #[cfg(feature = "feedback")]
    pub fn register_feedback_components(&mut self) {
        use crate::feedback::alert::AlertComponent;
        use crate::feedback::blocking_toast::BlockingToastComponent;
        use crate::feedback::confirm_dialog::ConfirmDialogComponent;
        use crate::feedback::drawer::DrawerComponent;
        use crate::feedback::glow::GlowComponent;
        use crate::feedback::loading_veil::LoadingVeilComponent;
        use crate::feedback::message_box::MessageBoxComponent;
        use crate::feedback::modal::ModalComponent;
        use crate::feedback::persistent_toast::PersistentToastComponent;
        use crate::feedback::persistent_toast_group::PersistentToastGroupComponent;
        use crate::feedback::phase_transition::PhaseTransitionComponent;
        use crate::feedback::popover::PopoverComponent;
        use crate::feedback::progress_bar::ProgressBarComponent;
        use crate::feedback::progress_dialog::ProgressDialogComponent;
        use crate::feedback::progress_ring::ProgressRingComponent;
        use crate::feedback::spinner::SpinnerComponent;
        use crate::feedback::toast::ToastComponent;
        use crate::feedback::tooltip::TooltipComponent;
        use crate::feedback::touch_hint::TouchHintBarComponent;
        AlertComponent::register(self);
        BlockingToastComponent::register(self);
        // The glow sheet compiled via feedback/glow.rs but was registered by
        // nobody -- sheet_channel_coverage_tests' per-component binding reds
        // exactly this; this is its first registration.
        GlowComponent::register(self);
        ConfirmDialogComponent::register(self);
        LoadingVeilComponent::register(self);
        MessageBoxComponent::register(self);
        PhaseTransitionComponent::register(self);
        PersistentToastComponent::register(self);
        PersistentToastGroupComponent::register(self);
        ProgressBarComponent::register(self);
        ProgressDialogComponent::register(self);
        ProgressRingComponent::register(self);
        ToastComponent::register(self);
        TooltipComponent::register(self);
        TouchHintBarComponent::register(self);
        ModalComponent::register(self);
        DrawerComponent::register(self);
        PopoverComponent::register(self);
        SpinnerComponent::register(self);
    }

    #[cfg(not(feature = "feedback"))]
    pub fn register_feedback_components(&mut self) {
        // No-op
    }

    /// Registers all navigation components
    #[cfg(feature = "navigation")]
    pub fn register_navigation_components(&mut self) {
        use crate::navigation::{
            BreadcrumbComponent, ExpansionPanelComponent, KeywordSearchModalComponent,
            LocalizedInputComponent, MenuComponent, MenuIdentityItemComponent, MenuPanelComponent,
            MenuSectionComponent, ModalBreadcrumbComponent, SearchTriggerComponent,
            SegmentedTabsComponent, SidebarComponent, TabsComponent,
        };
        MenuComponent::register(self);
        ExpansionPanelComponent::register(self);
        MenuIdentityItemComponent::register(self);
        MenuPanelComponent::register(self);
        MenuSectionComponent::register(self);
        KeywordSearchModalComponent::register(self);
        SearchTriggerComponent::register(self);
        LocalizedInputComponent::register(self);
        ModalBreadcrumbComponent::register(self);
        TabsComponent::register(self);
        SegmentedTabsComponent::register(self);
        BreadcrumbComponent::register(self);
        SidebarComponent::register(self);
    }

    #[cfg(not(feature = "navigation"))]
    pub fn register_navigation_components(&mut self) {
        // No-op
    }

    /// Registers all display components
    #[cfg(feature = "display")]
    pub fn register_display_components(&mut self) {
        use crate::display::{
            AttachmentStripComponent, CarouselComponent, CountdownDigitComponent,
            CrossfadeComponent, DiffViewerComponent, DragLayerComponent, EmptyStateComponent,
            HoverRevealActionComponent, ImageLightboxComponent, ImagePreviewComponent,
            ImageViewerComponent, InfiniteTailComponent, JsonTreeComponent,
            ListTransitionComponent, LoadMoreComponent, LogWindowComponent,
            MarkdownRendererComponent, MediaControlBarComponent, MediaPlayerComponent,
            MediaSliderComponent, MediaVisualizerComponent, QrCodeComponent, SkeletonComponent,
            StepGuideComponent, TagComponent, TerminalComponent, TimelineComponent,
            TransitionContainerComponent, ZoomControlsComponent,
        };
        TagComponent::register(self);
        StepGuideComponent::register(self);
        AttachmentStripComponent::register(self);
        SkeletonComponent::register(self);
        TimelineComponent::register(self);
        EmptyStateComponent::register(self);
        QrCodeComponent::register(self);
        CountdownDigitComponent::register(self);
        HoverRevealActionComponent::register(self);
        LoadMoreComponent::register(self);
        CrossfadeComponent::register(self);
        ListTransitionComponent::register(self);
        TransitionContainerComponent::register(self);
        InfiniteTailComponent::register(self);
        // The drag layer compiles the vendored HkDragLayer.scss mirror; the
        // overlay paints nothing until a host flips `is_dragging`, but the
        // sheet must ship with the bundle regardless (the #1830 needle guard).
        DragLayerComponent::register(self);
        // The guided-tour card (display/user_guide.rs) compiles the
        // vendored HkUserGuide.scss mirror. Like the two production media
        // cards below, its sheet was never registered anywhere before
        // this wave, so this is its first registration (the
        // `.hk-user-guide` needle reds exactly that).
        use crate::display::UserGuideComponent;
        UserGuideComponent::register(self);
        // The carousel compiles the vendored HkCarousel.scss mirror; it was
        // never registered, so its sheet shipped in no registry bundle until
        // the legacy-wave wiring (the .hk-carousel needle guard).
        CarouselComponent::register(self);
        // Same story for the zoom controls (the .hk-zoom-controls needle
        // guard): the older cluster compiled nothing into any bundle until
        // the legacy-wave wiring registered it here.
        ZoomControlsComponent::register(self);
        // The legacy audio card (production/audio_player.rs) compiles the
        // vendored HkAudioPlayer.scss mirror. Its sheet was never
        // registered anywhere before this wave — the crate shipped the
        // component with NO paint at all — so this is its first
        // registration (the `.hk-audio-player` needle reds exactly that).
        use crate::production::{
            AudioPlayerComponent, CodeHighlightComponent, VideoPlayerComponent,
        };
        AudioPlayerComponent::register(self);
        // The code card (production/code_highlight.rs) compiles the vendored
        // HkCodeHighlight.scss mirror — the canonical sheet lives in
        // packages/vue beside the Vue half of the pair, and this registration
        // is what puts its rules (and its six palette token sets) in a
        // `register_all()` host's bundle. Its three pinned hooks are
        // `.hk-code-highlight-code`, `.hk-code-highlight-content` and
        // `.hk-code-highlight-copy`; the needle guard in
        // `vue_mirror_drift_tests` is what keeps this line honest (deleting it
        // used to leave the suite green).
        CodeHighlightComponent::register(self);
        // The video card rides the same wave: same production module, same
        // first-ever registration, same vendored-mirror compilation.
        VideoPlayerComponent::register(self);
        MediaPlayerComponent::register(self);
        MediaSliderComponent::register(self);
        MediaControlBarComponent::register(self);
        MediaVisualizerComponent::register(self);
        ImageLightboxComponent::register(self);
        ImagePreviewComponent::register(self);
        ImageViewerComponent::register(self);
        TerminalComponent::register(self);
        LogWindowComponent::register(self);
        JsonTreeComponent::register(self);
        MarkdownRendererComponent::register(self);
        DiffViewerComponent::register(self);
    }

    #[cfg(not(feature = "display"))]
    pub fn register_display_components(&mut self) {
        // No-op
    }

    /// Registers the layout + nav family mirrors.
    #[cfg(feature = "layout")]
    pub fn register_layout_components(&mut self) {
        use crate::layout::{
            AdminHeaderComponent, AdminShellComponent, AdminTablePageComponent,
            AffixPickerComponent, DividerComponent, DockBarComponent, FaceShellComponent,
            FlexBoxComponent, HeaderPickerComponent, LocalePickerComponent,
            LocalePickerPopupComponent, NavItemComponent, NavSidebarComponent, PageHeaderComponent,
            PaneHolderComponent, SectionCardComponent, ShareBarComponent, SidebarRailSwapComponent,
            SidebarRailToggleComponent, SolarLocationEditorComponent,
            SolarLocationSettingComponent, StatusBarComponent, StatusPillComponent,
            StatusRowComponent, StepFlowComponent, TitleBarComponent, WindowControlsComponent,
        };
        AdminShellComponent::register(self);
        SectionCardComponent::register(self);
        SolarLocationSettingComponent::register(self);
        SolarLocationEditorComponent::register(self);
        AdminHeaderComponent::register(self);
        AdminTablePageComponent::register(self);
        FaceShellComponent::register(self);
        StatusBarComponent::register(self);
        NavItemComponent::register(self);
        NavSidebarComponent::register(self);
        SidebarRailToggleComponent::register(self);
        SidebarRailSwapComponent::register(self);
        PageHeaderComponent::register(self);
        TitleBarComponent::register(self);
        WindowControlsComponent::register(self);
        DockBarComponent::register(self);
        StatusRowComponent::register(self);
        StatusPillComponent::register(self);
        ShareBarComponent::register(self);
        StepFlowComponent::register(self);
        PaneHolderComponent::register(self);
        AffixPickerComponent::register(self);
        HeaderPickerComponent::register(self);
        LocalePickerComponent::register(self);
        LocalePickerPopupComponent::register(self);
        DividerComponent::register(self);
        // The flex box mirror compiled its sheet since the legacy wave but was
        // registered by nobody (the sheet_channel_coverage_tests fingerprint
        // leg reds exactly this); this is its first registration.
        FlexBoxComponent::register(self);
    }

    #[cfg(not(feature = "layout"))]
    pub fn register_layout_components(&mut self) {
        // No-op
    }

    /// Registers the theme + misc family mirrors.
    #[cfg(feature = "theme")]
    pub fn register_misc_components(&mut self) {
        use crate::theme::{
            AboutModalComponent, ActionBarComponent, AvatarButtonComponent,
            ColorSchemeDialogComponent, ColorSchemeEditorComponent, ConnectionStatusComponent,
            CopyBadgeComponent, CornerBadgeComponent, ErrorBoundaryComponent,
            ErrorLandingComponent, LogoComponent, SecretRevealModalComponent,
            SettingsDialogComponent, SplashComponent, ThemeDecorComponent,
            ThemePanelContentComponent, ThemeToggleComponent, WallpaperBackdropComponent,
        };
        AboutModalComponent::register(self);
        ActionBarComponent::register(self);
        AvatarButtonComponent::register(self);
        ColorSchemeDialogComponent::register(self);
        ColorSchemeEditorComponent::register(self);
        ConnectionStatusComponent::register(self);
        CopyBadgeComponent::register(self);
        CornerBadgeComponent::register(self);
        ErrorBoundaryComponent::register(self);
        ErrorLandingComponent::register(self);
        LogoComponent::register(self);
        SecretRevealModalComponent::register(self);
        SettingsDialogComponent::register(self);
        SplashComponent::register(self);
        ThemeDecorComponent::register(self);
        ThemePanelContentComponent::register(self);
        ThemeToggleComponent::register(self);
        WallpaperBackdropComponent::register(self);
    }

    #[cfg(not(feature = "theme"))]
    pub fn register_misc_components(&mut self) {
        // No-op
    }

    /// Registers the scene family mirrors.
    #[cfg(feature = "scene")]
    pub fn register_scene_components(&mut self) {
        use crate::scene::{
            BlankCanvasComponent, Board3DComponent, BoardComponent, DraggableGridComponent,
            DraggableListComponent, KanbanComponent, Minimap3DComponent, MinimapComponent,
            NodeCanvasComponent, StarSystemComponent, WindowedItemComponent, ZoomToolbarComponent,
        };
        BoardComponent::register(self);
        Board3DComponent::register(self);
        BlankCanvasComponent::register(self);
        DraggableGridComponent::register(self);
        DraggableListComponent::register(self);
        KanbanComponent::register(self);
        MinimapComponent::register(self);
        Minimap3DComponent::register(self);
        NodeCanvasComponent::register(self);
        StarSystemComponent::register(self);
        WindowedItemComponent::register(self);
        ZoomToolbarComponent::register(self);
    }

    #[cfg(not(feature = "scene"))]
    pub fn register_scene_components(&mut self) {
        // No-op
    }

    /// Registers the overlay family mirrors.
    #[cfg(feature = "overlay")]
    pub fn register_overlay_components(&mut self) {
        use crate::overlay::{
            AdaptiveDialogComponent, AmbientLayerComponent, ContextMenuProviderComponent,
            FloatingLayerComponent, PopupSelectComponent, ProtocolModalComponent,
            ScreenIdentifyCardComponent, ScreenIdentifyHostComponent, SelectPanelComponent,
        };
        AdaptiveDialogComponent::register(self);
        AmbientLayerComponent::register(self);
        ContextMenuProviderComponent::register(self);
        FloatingLayerComponent::register(self);
        PopupSelectComponent::register(self);
        ProtocolModalComponent::register(self);
        ScreenIdentifyCardComponent::register(self);
        ScreenIdentifyHostComponent::register(self);
        SelectPanelComponent::register(self);
    }

    #[cfg(not(feature = "overlay"))]
    pub fn register_overlay_components(&mut self) {
        // No-op
    }

    /// Registers the auth family mirrors.
    #[cfg(feature = "auth")]
    pub fn register_auth_components(&mut self) {
        use crate::auth::{
            AuthCardComponent, AuthSubmitButtonComponent, CaptchaModalComponent,
            CaptchaWidgetComponent, CookieConsentComponent, MfaVerifyCardComponent,
            PasswordSurfaceComponent, SignInCardComponent,
        };
        AuthCardComponent::register(self);
        AuthSubmitButtonComponent::register(self);
        CaptchaModalComponent::register(self);
        CaptchaWidgetComponent::register(self);
        CookieConsentComponent::register(self);
        MfaVerifyCardComponent::register(self);
        PasswordSurfaceComponent::register(self);
        SignInCardComponent::register(self);
    }

    #[cfg(not(feature = "auth"))]
    pub fn register_auth_components(&mut self) {
        // No-op
    }

    /// Registers all entry components
    #[cfg(feature = "entry")]
    pub fn register_entry_components(&mut self) {
        use crate::entry::{
            CascaderComponent, NumberInputComponent, NumberSteppersComponent,
            TemplateFieldComponent, TransferComponent,
        };
        NumberInputComponent::register(self);
        TemplateFieldComponent::register(self);
        NumberSteppersComponent::register(self);
        CascaderComponent::register(self);
        TransferComponent::register(self);
    }

    #[cfg(not(feature = "entry"))]
    pub fn register_entry_components(&mut self) {
        // No-op
    }

    /// Registers all available components based on feature flags
    pub fn register_available(&mut self) {
        self.register_vue_token_fallbacks();
        self.register_vue_chrome();

        #[cfg(feature = "basic")]
        self.register_basic_components();

        #[cfg(feature = "data")]
        self.register_data_components();

        #[cfg(feature = "feedback")]
        self.register_feedback_components();

        #[cfg(feature = "navigation")]
        self.register_navigation_components();

        #[cfg(feature = "display")]
        self.register_display_components();

        #[cfg(feature = "entry")]
        self.register_entry_components();
        self.register_layout_components();
        self.register_overlay_components();
        self.register_scene_components();
        self.register_misc_components();
        self.register_auth_components();
    }

    /// Registers all components regardless of feature flags
    pub fn register_all(&mut self) {
        self.register_vue_token_fallbacks();
        self.register_vue_chrome();
        self.register_basic_components();
        self.register_data_components();
        self.register_feedback_components();
        self.register_navigation_components();
        self.register_display_components();
        self.register_layout_components();
        self.register_overlay_components();
        self.register_scene_components();
        self.register_misc_components();
        self.register_auth_components();
        self.register_entry_components();
    }
}

/// CSS custom-property fallbacks mirrored from the canonical Vue token
/// sheets (`packages/vue/src/tokens.scss` + `scale.scss`; vendored copies
/// under `src/styles/vue-mirror/`, kept in sync by
/// `scripts/sync-vue-mirror.py` with the drift test in
/// `tests/vue_mirror_drift_tests.rs`). Register once per registry via
/// [`StyleRegistry::register_vue_token_fallbacks`].
pub fn vue_token_fallbacks_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/tokens.scss", no_hash }.0
}

/// The mirrored window-close chrome (`packages/vue/src/components/window-close.scss`).
pub fn vue_window_close_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/window-close.scss", no_hash }.0
}

/// The mirrored menu rows (`HkMenu.scss`) — the AdminHeader / LocalePickerPopup
/// row grammar (`.hk-menu-row` / `-check` / `-flag` / `-label`).
pub fn vue_hk_menu_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkMenu.scss", no_hash }.0
}

/// The shared `s-*` layout sheet (`styles/admin-tokens.scss`) — the five
/// sheet-less shell mirrors have no table of their own; this one is their
/// entire geometry (and the `[data-compact]` rules).
pub fn vue_admin_tokens_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/styles/admin-tokens.scss", no_hash }.0
}

/// The mirrored sidebar rail (`HkSidebarRail.scss`) — the rail toggle/swap
/// geometry lives here; the components themselves only emit its classes.
pub fn vue_sidebar_rail_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkSidebarRail.scss", no_hash }
        .0
}

/// The mirrored pill toggle group (`HkPillToggleGroup.scss`) — the filter
/// chip's popover group rules live here.
pub fn vue_pill_toggle_group_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkPillToggleGroup.scss", no_hash }.0
}

/// The mirrored corner-badge dots (`HkCornerBadge.scss`) — IconButton's
/// per-tone dot backgrounds live here.
pub fn vue_corner_badge_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkCornerBadge.scss", no_hash }
        .0
}

/// The mirrored button voice (`packages/vue/src/components/HkButton.scss`),
/// used by the mirrored toast/footer surfaces.
pub fn vue_button_chrome_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/components/HkButton.scss", no_hash }.0
}

/// The second canonical base layer: the spacing / radius / type scale
/// (`packages/vue/src/scale.scss`, vendored under `src/styles/vue-mirror/`).
pub fn vue_scale_fallbacks_css() -> &'static str {
    tairitsu_macros::scss! { file: "src/styles/vue-mirror/scale.scss", no_hash }.0
}

/// Trait for components that provide their own CSS styles
pub trait StyledComponent: Sized {
    /// Returns the CSS styles for this component
    fn styles() -> &'static str;

    /// Registers this component's styles with the registry
    fn register(registry: &mut StyleRegistry) {
        registry.register(Self::name(), Self::styles());
    }

    /// Returns the name of this component
    fn name() -> &'static str;
}
