//! Compatibility layer for migrating from Dioxus to Tairitsu
//!
//! This module provides type aliases and re-exports to ease the migration process.

// Re-export tairitsu core types
// Re-export tairitsu hooks
pub use tairitsu_hooks::{
    AnimationConfig,
    AnimationDirection,
    AnimationState,
    // Interaction state machine for animated components
    ButtonStateMachine,
    // Context type from tairitsu
    Context,
    EasingFunction,
    InteractionCallback,
    InteractionEvent,
    InteractionState,
    // Memo type
    Memo,
    // Reactive handle returned by `use_signal`
    ReactiveSignal,
    UseRef,
    provide_context,
    // Dioxus compatibility alias
    provide_context as use_context_provider,
    use_animation,
    use_callback,
    use_context,
    // consume_context is use_context in tairitsu
    use_context as consume_context,
    // try_consume_context is use_context (returns Option)
    use_context as try_consume_context,
    use_effect,
    use_interaction_state,
    // Dioxus compatibility
    use_memo,
    use_ref,
    use_signal,
    use_simple_animation,
    use_state,
};
pub use tairitsu_macros::component as derive_props;
// Re-export tairitsu macros
pub use tairitsu_macros::{Props, component, define_props, rsx};
// Re-export Event as a type alias for Dioxus compatibility
pub use tairitsu_vdom::Event;
pub use tairitsu_vdom::{
    Callback, ChangeEvent, Classes, DataTransfer, DragEvent, ElementHandle, EventData, EventHandle,
    EventHandler, FileData, FocusEvent, FormData, FormEvent, InputEvent, IntoAttrValue, Key,
    KeyboardEvent, MouseData, MouseEvent, Signal, Style, VElement, VNode, VNode as Element, VText,
    batch, create_effect,
};

/// Helper function to create an event handler
pub fn event_handler<F, T>(f: F) -> EventHandler<T>
where
    F: Fn(T) + 'static,
{
    EventHandler::new(f)
}

pub fn empty_vnode() -> VNode {
    VNode::Text(VText::new(""))
}

// Re-export styled components
// The glyph primitive — the crate's mirror of Vue `HkIcon` (see
// `utils/icon.rs`): a `span.hk-icon.hk-icon-{n}` wrapper sized by the mirrored
// sheet, with lucide's svg frame around the typed glyph. Its `Props`/value
// types are spelled `Hk*`/`Glyph*`/`Icon*` apart from the legacy int-px pair
// below, so `Icon` keeps meaning `hikari_icons::Icon` for the existing
// consumers.
pub use crate::utils::{
    GlyphBox, GlyphMechanism, GlyphSize, HkIcon, HkIconProps, IconSize, IconTone, boolean_attr,
};
// Legacy glyph component (int px + inline `width/height`, a `div.hk-icon`
// wrapper). Kept under its own name until the remaining consumers move to
// `HkIcon`; see `utils/icon.rs`'s header for the delta.
pub use hikari_icons::{Icon, IconProps, MdiIcon};

// Overlay + auth family Props
pub use crate::auth::{
    AuthCardProps, AuthSubmitButtonProps, CaptchaModalProps, CaptchaWidgetProps,
    CookieConsentProps, MfaVerifyCardProps, PasswordSurfaceProps, SignInCardProps,
};
// Add ArrowProps from basic module
pub use crate::basic::ArrowProps;
// Re-export Props types from components for use in rsx! macro
// When using Component { ... } in rsx!, the macro generates Component(ComponentProps { ... })
// These types need to be in scope

// Basic component Props
pub use crate::basic::{
    AvatarProps, BadgeProps, ButtonProps, CardProps, CheckboxProps, ColorPickerProps,
    DatePickerProps, DateTagProps, DateTimePickerProps, FileBrowserDialogProps, FileFieldProps,
    FilePickerFieldProps, FileUploadProps, IconButtonGroupProps, IconButtonProps, IconChipProps,
    InputProps, KbdProps, LabelProps, OtpInputProps, PhoneInputProps, RadioGroupProps,
    RateTagProps, RollingNumberProps, SearchInputProps, SelectProps, SliderFieldProps, SliderProps,
    SwitchProps, TagInputProps, TemplateTextProps, TextareaProps, TimeZoneGlobeProps,
    TokenInputProps,
};
// Data component Props
pub use crate::data::{
    BarChartProps, CalendarHeatmapProps, CardListProps, CollapseProps, ColumnProps, DataTableProps,
    DonutChartProps, DragDropTreeProps, FilterBarProps, FilterChipProps, FilterOperatorIconProps,
    FilterPanelProps, FilterTriggerProps, GaugeRingProps, ListRowProps, PaginationProps,
    RenderDragNodeProps, SelectionGridProps, SelectionWaterfallProps, StatCardProps, TableProps,
    TagDotRowProps, TreeNodeArrowProps, TreeNodeContentProps, TreeNodeLabelProps, TreeNodeProps,
    TreeProps, TreemapProps, TreemapStageProps, TrendChartProps, UserPickerProps, VirtualTreeProps,
    WaterfallProps,
};
// Display component Props
pub use crate::display::{
    AttachmentStripProps, CalendarProps, CarouselProps, CountdownDigitProps, CrossfadeProps,
    DiffViewerProps, DragLayerProps, EmptyStateProps, HoverRevealActionProps, ImageLightboxProps,
    ImagePreviewProps, ImageViewerProps, InfiniteTailProps, JsonTreeProps, ListTransitionProps,
    LoadMoreProps, LogWindowProps, MarkdownRendererProps, MediaControlBarProps, MediaPlayerProps,
    MediaSliderProps, MediaVisualizerProps, QrCodeProps, SkeletonProps, StepGuideProps, TagProps,
    TerminalProps, TimelineProps, TransitionContainerProps, UserGuideProps, ZoomControlsProps,
};
// Theme + misc family Props
pub use crate::entry::TemplateFieldProps;
// Entry component Props
pub use crate::entry::{CascaderProps, NumberInputProps, NumberSteppersProps, TransferProps};
// Feedback component Props
pub use crate::feedback::{
    AlertProps, BlockingToastCardProps, BlockingToastProps, ConfirmDialogProps, DrawerProps,
    GlowProps, LoadingVeilProps, MessageBoxProps, ModalAction, ModalActionVariant, ModalProps,
    PersistentToastGroupProps, PersistentToastProps, PhaseTransitionProps, PopoverProps,
    ProgressBarOverspendTone, ProgressBarProps, ProgressRingProps, SpinnerProps,
    ToastItemViewProps, ToastProps, TooltipProps, TouchHintBarProps,
};
// Layout component Props
pub use crate::layout::{
    AdminHeaderProps, AdminShellProps, AdminTablePageProps, AffixPickerProps, ContainerProps,
    DividerProps as LayoutDividerProps, DockBarProps, FaceShellProps, FlexBoxProps, FooterProps,
    HeaderPickerProps, LocalePickerPopupProps, LocalePickerProps, NavItemProps, NavSidebarProps,
    PageHeaderProps, PaneHolderProps, SectionCardProps, ShareBarProps, SidebarRailSwapProps,
    SidebarRailToggleProps, SolarLocationEditorProps, SolarLocationSettingProps, SpaceProps,
    StatusBarProps, StatusPillProps, StatusRowProps, StepFlowProps, TitleBarProps,
    WindowControlsProps,
};
// The layout family's action-bar slot vocabulary: `AdminHeaderProps::
// header_action_slots` is declared in these types, so a host composing that
// field cannot name it from the prelude's Props list alone.
pub use crate::layout::action_bar::{
    PageActionRegistration, PageActionSlot, page_action_render_order, page_action_slot_rank,
};
// The layout family's scroll-scope / wheel-arbiter pure API (Vue:
// `useScrollScope.ts`'s pure half): constants, registry snapshot, decision
// table and residual relay — no component; a host or the wheel slice names
// them without reaching into `layout::scroll_scope`.
pub use crate::layout::scroll_scope::{
    EXHAUSTED_EPSILON_PX, RegistryEntry, RegistrySnapshot, SCROLL_WHEEL_LINE_PX, ScrollGeometry,
    ScrollPlan, ScrollRole, Scroller, ScrollerId, WHEEL_LINE_PX, WheelArbitration, WheelInput,
    WheelPixels, arbitrate_wheel, exhausted_toward, plan_scroll, remaining_scroll_range,
    wheel_delta_pixels,
};
// Navigation component Props
pub use crate::navigation::{
    BreadcrumbItemProps, BreadcrumbProps, ExpansionPanelProps, KeywordSearchModalProps,
    LocalizedInputProps, MenuIdentityItemProps, MenuItemProps, MenuPanelProps, MenuProps,
    MenuSectionProps, ModalBreadcrumbProps, SearchTriggerProps, SegmentedTabsProps,
    SidebarItemProps, SidebarLeafProps, SidebarProps, SidebarSectionProps, SubMenuProps,
    TabPaneProps, TabsProps,
};
pub use crate::overlay::{
    AdaptiveDialogProps, AmbientLayerProps, ContextMenuProviderProps, FloatingLayerProps,
    PopupSelectProps, ProtocolModalProps, ScreenIdentifyCardProps, ScreenIdentifyHostProps,
    SelectPanelProps,
};
// Production component Props
pub use crate::production::{
    AudioPlayerProps, CodeHighlightProps, MarkdownEditorProps, RichTextEditorProps,
    VideoPlayerProps,
};
// Scene family Props
pub use crate::scene::{
    BlankCanvasProps, Board3DProps, BoardProps, DraggableGridProps, DraggableListProps,
    KanbanProps, Minimap3DProps, MinimapProps, NodeCanvasProps, StarSystemProps, WindowedItemProps,
    ZoomToolbarProps,
};
pub use crate::styled::{StyleRegistry, StyledComponent};
pub use crate::theme::{
    AboutBodyProps, AboutModalProps, ActionBarProps, AvatarButtonProps, ColorSchemeDialogProps,
    ColorSchemeEditorProps, ConnectionStatusProps, CopyBadgeProps, CornerBadgeProps,
    ErrorBoundaryProps, ErrorLandingProps, LogoProps, SecretRevealModalProps, SettingsBodyProps,
    SettingsDialogProps, SettingsGroupProps, SettingsHintProps, SettingsSubProps, SplashProps,
    ThemeDecorProps, ThemePanelContentProps, ThemeToggleProps, WallpaperBackdropProps,
};
