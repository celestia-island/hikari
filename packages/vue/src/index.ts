export { default as HActionBar } from "./components/HkActionBar";
export { default as HAdaptiveDialog } from "./components/HkAdaptiveDialog";
export { default as HAdaptiveTabs } from "./components/HkAdaptiveTabs";
export { default as HAlert } from "./components/HkAlert";
export { default as HAmbientLayer } from "./components/HkAmbientLayer";
export { default as HAttachmentStrip } from "./components/HkAttachmentStrip";
export { default as HAvatar } from "./components/HkAvatar";
export { default as HBadge } from "./components/HkBadge";
export { default as HCornerBadge } from "./components/HkCornerBadge";
export { default as HBoard } from "./components/HkBoard";
export { default as HBlockingToast } from "./components/HkBlockingToast";
export { default as HEmergencyAlert } from "./components/HkEmergencyAlert";
export { default as HEmergencySnoozeTray } from "./components/HkEmergencySnoozeTray";
export { default as HNotificationBell } from "./components/HkNotificationBell";
export { default as HBreadcrumb } from "./components/HkBreadcrumb";
export { default as HButton } from "./components/HkButton";
export { default as HCard } from "./components/HkCard";
export { default as HCheckbox } from "./components/HkCheckbox";
// HCollapse was removed (v0.5.0): its tree-node-grade styling and
// broken max-height animation never met the MD3 bar. Use HExpansionPanel.
// The Rust Collapse now mirrors as `HkCollapse` (legacy-parity surface only,
// no `HCollapse` alias — that removal decision stands for the old spelling);
// new surfaces still fold with HExpansionPanel.
export { default as HColorPicker } from "./components/HkColorPicker";
export { HColorSchemeDialog, type HCustomTheme } from "./components/HkColorSchemeDialog";
export { HkColorSchemeEditor } from "./components/HkColorSchemeEditor";
export { default as HConfirmDialog } from "./components/HkConfirmDialog";
export { default as HCopyBadge } from "./components/HkCopyBadge";
export { default as HCrossfade } from "./components/HkCrossfade";
export { default as HCurrencySelect } from "./components/HkCurrencySelect";
export { default as HDivider } from "./components/HkDivider";
export {
  default as HDockBar,
  type HkDockBarAnchor as HDockBarAnchor,
  type HkDockBarSurface as HDockBarSurface,
} from "./components/HkDockBar";
export { default as HAddTile } from "./components/HkAddTile";
export { default as HDrawer } from "./components/HkDrawer";
export { default as HEdgeGlow } from "./components/HkEdgeGlow";
export { default as HEditableTable } from "./components/HkEditableTable";
export { default as HEmptyState } from "./components/HkEmptyState";
export { default as HStepGuide } from "./components/HkStepGuide";
export type { StepGuideItem } from "./components/HkStepGuide";
export { default as HExpansionPanel } from "./components/HkExpansionPanel";
export { default as HSupplementInset } from "./components/HkSupplementInset";
export { default as HFab, type HFabAction } from "./components/HkFab";
export { default as HIcon } from "./components/HkIcon";
export { default as HIconButton } from "./components/HkIconButton";
export { default as HIconButtonGroup, type HkIconButtonGroupOption } from "./components/HkIconButtonGroup";
export { default as HImageLightbox } from "./components/HkImageLightbox";
export { default as HImagePreview, type ImagePreviewObjectFit } from "./components/HkImagePreview";
export { default as HInput } from "./components/HkInput";
export { default as HPlaceholderMarquee, type PlaceholderVariant } from "./components/HkPlaceholderMarquee";
export { default as HKbd } from "./components/HkKbd";
export { default as HLabel } from "./components/HkLabel";
export { default as HListTransition } from "./components/HkListTransition";
export { default as HLoadMore } from "./components/HkLoadMore";
export { default as HMarkdownRenderer } from "./components/HkMarkdownRenderer";
export { default as HTerminal } from "./components/HkTerminal";
export { default as HModal } from "./components/HkModal";
export { default as HMoneyInput } from "./components/HkMoneyInput";
export { default as HNavItem } from "./components/HkNavItem";
export { default as HNumberInput } from "./components/HkNumberInput";
export { default as HPhoneInput } from "./components/HkPhoneInput";
export { default as HPrice } from "./components/HkPrice";
export { HkOtpInput as HOtpInput } from "./components/HkOtpInput";
export { default as HAffixPicker, type HkAffixOption } from "./components/HkAffixPicker";
export { default as HPhaseTransition } from "./components/HkPhaseTransition";
export { default as HGaugeRing } from "./components/HkGaugeRing";
export { default as HProgressRing } from "./components/HkProgressRing";
export { default as HQrCode } from "./components/HkQrCode";
export { default as HQuote, type HkQuoteTone as HQuoteTone } from "./components/HkQuote";
export { default as HRollingNumber } from "./components/HkRollingNumber";
export { default as HLocalePickerPopup } from "./components/HkLocalePickerPopup";
export { default as HHoverRevealAction } from "./components/HkHoverRevealAction";
export { default as HKeywordSearchModal } from "./components/HkKeywordSearchModal";
export { default as HModalBreadcrumb } from "./components/HkModalBreadcrumb";
export { default as HPopover, type PopupPlacement } from "./components/HkPopover";
export { default as HMenu, type HkMenuItem } from "./components/HkMenu";
export { default as HContextMenuProvider } from "./components/HkContextMenuProvider";
export {
  useContextMenu,
  useContextMenuTrigger,
  bindContextMenu,
  CONTEXT_MENU_KEY,
  CONTEXT_HOLD_MS,
  CONTEXT_HOLD_SLOP,
  type ContextMenuApi,
  type ContextMenuRequest,
  type ContextTriggerPoint,
} from "./composables/useContextMenu";
export {
  registerContextMenuDefault,
  contextMenuDefaultsFor,
  clipboardContextMenuDefault,
  type ContextMenuDefaultContribution,
} from "./composables/defaultContextMenu";
export { default as HMessageBox, HkMessageBox, type HkMessageBoxOptions, type HkMessageBoxPrompt } from "./components/HkMessageBox";
export { HkLocalizedInput as HLocalizedInput, type HkLocaleOption } from "./components/HkLocalizedInput";
export { default as HMenuPanel } from "./components/HkMenuPanel";
export { default as HMenuActionItem } from "./components/HkMenuActionItem";
export { default as HMenuIdentityItem } from "./components/HkMenuIdentityItem";
export { default as HTagDotRow, type HkTagDot } from "./components/HkTagDotRow";
export { default as HPopupSelect, isAnyPopupOpen, closeAllPopups, type HkPopupSelectOption, type HkPopupSelectSlot } from "./components/HkPopupSelect";
export { default as HProgressBar } from "./components/HkProgressBar";
export { default as HProgressDialog } from "./components/HkProgressDialog";
export { default as HRadio } from "./components/HkRadio";
export { default as HScrollContainer } from "./components/HkScrollContainer";
export { default as HScreenIdentifyCard } from "./components/HkScreenIdentifyCard";
export { default as HScreenIdentifyHost } from "./components/HkScreenIdentifyHost";
export { default as HSearchInput } from "./components/HkSearchInput";
export { default as HSplash } from "./components/HkSplash";
export { default as HkLoadingVeil } from "./components/HkLoadingVeil";
export { default as HSelect } from "./components/HkSelect";
export { default as HSelectPanel, type PanelAnchor, type SelectPanelPlacement } from "./components/HkSelectPanel";
export { default as HSidebar } from "./components/HkSidebar";
// Sidebar rail kit: the hover-reveal circular toggle. The rail/peek
// geometry classes ship through the components' own scss imports and the
// granular style entry @celestia-island/hikari/styles/sidebar-rail.scss;
// the state machine is the useSidebarRail export below. The geometric
// pointer hit-test is exported too: bespoke hosts (wowsp's own Sidebar)
// feed it into useSidebarRail.setPeekSuppressed so a pointer parked on
// the straddling toggle cannot arm the peek dwell.
export {
  HkSidebarRailToggle,
  isPointerOverRailToggle,
  RAIL_TOGGLE_SELECTOR,
  RAIL_TOGGLE_SUPPRESS_PAD,
} from "./components/HkSidebarRailToggle";
// The rail/full content handoff: two width-pinned generations exchanged
// through HkCrossfade's opacity dissolve (the tab-panel mechanism), so
// sidebar content never re-lays-out at the panel's transient width while
// it collapses or expands. Bespoke hosts (wowsp's own Sidebar) mount it
// inside their .hk-sidebar-rail-clip exactly like HkSidebar/HkFaceShell.
export { default as HkSidebarRailSwap } from "./components/HkSidebarRailSwap";
export { default as HSkeleton } from "./components/HkSkeleton";
export { default as HSkeletonList } from "./components/HkSkeletonList";
export { default as HSlider } from "./components/HkSlider";
export { default as HSpinner } from "./components/HkSpinner";
export { default as HSliderField } from "./components/HkSliderField";
export { default as HSwitch } from "./components/HkSwitch";
export { default as HRowActions } from "./components/HkRowActions";
export { default as HTable } from "./components/HkTable";
export { default as HTabs } from "./components/HkTabs";
export type { TabItem, TabsTriggerAction, TabsEndAction } from "./components/HkTabs";
export { default as HTag } from "./components/HkTag";
export { HkTagInput as HTagInput, type HkTagOption } from "./components/HkTagInput";
export { default as HTemplateField } from "./components/HkTemplateField";
export { default as HTemplateText } from "./components/HkTemplateText";
export { default as HTextarea } from "./components/HkTextarea";
export { default as HFileField } from "./components/HkFileField";
export { default as HFileBrowserDialog } from "./components/HkFileBrowserDialog";
export { default as HFilePickerField } from "./components/HkFilePickerField";
export {
  type RemoteFileEntry,
  type RemoteDirListing,
  type RemoteFsAdapter,
  type FileQuickLink,
  type PickedFile,
  type FilePickerBackend,
  type FilePickerHook,
  type FilePickerViewMode,
  type FilePickerGridSize,
  acceptExtensions,
} from "./components/filePicker";
export { default as HToast } from "./components/HkToast";
export { default as HPersistentToast } from "./components/HkPersistentToast";
export { default as HPersistentToastGroup } from "./components/HkPersistentToastGroup";
export { default as HTooltip } from "./components/HkTooltip";
export { default as HTree } from "./components/HkTree";
export { default as HWindowedItem } from "./components/HkWindowedItem";
export { default as HWaterfall } from "./components/HkWaterfall";
export { default as HBlankCanvas } from "./components/HkBlankCanvas";
export type { BlankCanvasSize } from "./components/HkBlankCanvas";
export { default as HKanban } from "./components/HkKanban";
export { default as HNodeCanvas, NODE_CANVAS_DEFAULTS } from "./components/HkNodeCanvas";
export { default as HDateTimePicker } from "./components/HkDateTimePicker";
export { default as HDatePicker } from "./components/HkDatePicker";
export { default as HTimeline } from "./components/HkTimeline";
export { default as HTitleBar } from "./components/HkTitleBar";
export { default as HStepFlow } from "./components/HkStepFlow";
export type { StepFlowSlotProps } from "./components/HkStepFlow";
export { default as HScrollPin, SCROLL_HOST_CLASS } from "./components/HkScrollPin";
export type { ScrollPinSide, ScrollPinStrategy } from "./components/HkScrollPin";

// Media player kit
export { default as HMediaPlayer, MEDIA_RATES } from "./components/HkMediaPlayer";
export { default as HMediaControlBar, formatMediaTime } from "./components/HkMediaControlBar";
export { default as HMediaSlider } from "./components/HkMediaSlider";
export { default as HMediaVisualizer } from "./components/HkMediaVisualizer";

// Image viewer kit
export { default as HImageViewer } from "./components/HkImageViewer";
export { default as HZoomToolbar } from "./components/HkZoomToolbar";
export { default as HMinimap } from "./components/HkMinimap";

// Charts
export { default as HTrendChart } from "./components/HkTrendChart";
export { default as HTreemap } from "./components/HkTreemap";
export { default as HTreemapStage } from "./components/HkTreemapStage";

export { default as HErrorBoundary } from "./components/HkErrorBoundary";
export {
  HkErrorLanding as HErrorLanding,
  type HErrorTone,
  type HErrorLandingVariant,
} from "./components/HkErrorLanding";
export { HkErrorReportingOverlay as HErrorReportingOverlay } from "./errorReporting";
export {
  createErrorReporting,
  reportGlobalError,
  clearGlobalError,
  type HkErrorReportingOptions,
  type HkErrorSource,
  type HkReportedError,
} from "./errorReporting";
export {
  HkServerErrorLandingError as HServerErrorLandingError,
  parseServerErrorLanding,
  readServerErrorLanding,
  reportServerErrorLanding,
  serializeServerErrorLanding,
  SERVER_ERROR_LANDING_ID,
  SERVER_ERROR_LANDING_VERSION,
  type HkServerErrorLanding as HServerErrorLanding,
} from "./errorReporting";
export { default as HDraggableList } from "./components/HkDraggableList";
export { default as HDraggableGrid } from "./components/HkDraggableGrid";
export { default as HSelectionGrid } from "./components/HkSelectionGrid";
export { default as HBrandMark } from "./components/HkBrandMark";
export { default as HSelectionWaterfall } from "./components/HkSelectionWaterfall";
export { default as HMasonry } from "./components/HkMasonry";

export { default as HLogo } from "./components/HkLogo";

// Component types
export { type BadgeVariant } from "./components/HkBadge";
export { type BrandMarkSize, type BrandMarkSource } from "./components/HkBrandMark";
export { type SelectionGridAction, type SelectionGridItem } from "./components/HkSelectionGrid";
export { type CornerBadgePlacement, type CornerBadgeVariant } from "./components/HkCornerBadge";
export { type BoardNodeInput, type BoardEdgeInput } from "./components/HkBoard";
export { isSafeHref, safeHref } from "./utils/safeHref";
// Provider sign-in error codes, readable (RFC 6749 §4.1.2.1 + §5.2 + OIDC
// Core §3.1.2.6 + RFC 9101 + RFC 6750 + the family's hand-off reasons). One
// table for every front end: an unknown code does not vanish — it falls back
// to a generic sentence that KEEPS the code, so a support call stays
// diagnosable.
export {
  OAUTH_ERROR_CODES,
  OIDC_ERROR_CODES,
  OIDC_REQUEST_NOT_SUPPORTED_CODE,
  TOKEN_ENDPOINT_ERROR_CODES,
  JAR_ERROR_CODES,
  BEARER_ERROR_CODES,
  HIKARI_HANDOFF_ERROR_CODES,
  KNOWN_OAUTH_ERROR_CODES,
  OAUTH_ERROR_CODE_DELIMITER,
  isKnownOAuthErrorCode,
  oauthErrorKey,
  oauthErrorText,
  oauthErrorCodeLabel,
  oauthErrorLine,
  oauthErrorCodeFromQuery,
  type OAuthErrorCode,
  type OAuthErrorTranslate,
} from "./utils/oauthErrorCodes";
export { type BoardAnchorMode, type BoardEdgeStyle, type BoardPoint } from "./utils/boardEdges";
export { type BoardCamera, type BoardRect, type BoardViewport } from "./utils/boardCamera";
// Edge hit-testing for graph-like surfaces: the pointer geometry behind wire
// hover / context menus / a re-wire grab, over an id plus the polyline a
// surface actually drew. Routing, layers and the camera stay with the caller,
// which is what lets a Canvas2D surface and an SVG one answer the same way.
export {
  edgeById,
  edgeDistance,
  nearestEdge,
  nearestTerminus,
  type EdgeHit,
  type EdgePolyline,
  type TerminusHit,
} from "./graph/edgeHit";
// `Point2` is the root's via orthogonalRoute below (same `readonly [number,
// number]`); a second export of the name would be TS2300 at this head.
// The graph layer's exporter: model + frame + resolved theme → ONE standalone
// SVG document (no stylesheet, no script, no external reference), so an
// exported view survives leaving the page as a file, a `data:` URL payload or
// an inline fragment. Pure strings — the module never reads the DOM.
export {
  GRAPH_SVG_EDGE_FONT_SIZE,
  GRAPH_SVG_EDGE_STROKE_WIDTH,
  GRAPH_SVG_FONT_FAMILY,
  GRAPH_SVG_NAMESPACE,
  GRAPH_SVG_NODE_FONT_SIZE,
  GRAPH_SVG_NODE_RADIUS,
  GRAPH_SVG_NODE_STROKE_WIDTH,
  exportGraphSvg,
  graphSvgViewBox,
  type GraphSvgEdge,
  type GraphSvgInput,
  type GraphSvgNode,
  type GraphSvgTheme,
} from "./graph/exportSvg";
// The graph FAMILY's document envelope: a versioned `{version, nodes, edges,
// viewport}` plain-data shape plus the reader that migrates an old file up to
// it. No storage ships with it — a document belongs to the host's own store.
export {
  GRAPH_ANCHOR_MODES,
  GRAPH_DOCUMENT_MIGRATIONS,
  GRAPH_DOCUMENT_VERSION,
  GRAPH_EDGE_STYLES,
  migrateGraphDocument,
  type GraphDocument,
  type GraphDocumentIssue,
  type GraphDocumentMigration,
  type GraphDocumentProblem,
  type GraphDocumentResult,
  type GraphDocumentV1,
  type GraphEdge,
  type GraphNode,
  type GraphViewport,
} from "./graph/graphDocument";
// The graph layer's landing rule for a dragged node: the board's `snap` option
// rounds a world point onto the `gridSize` lattice — cell boundaries the dot
// grid implies but does not draw — and a host driving its own drag applies the
// same function instead of re-deriving the rounding.
export {
  snapGridAxis,
  snapGridPoint,
  type GridPoint,
} from "./graph/gridSnap";
// The obstacle-aware orthogonal router for graph edges: a polyline from
// anchor to anchor that keeps out of the node rects in between, on the strict
// 90° discipline. The shape-only elbow is generated first and returned
// verbatim when it is already clear, so a clean scene keeps today's wire; the
// occupied-rail helpers are public because the joint pass (several wires in one
// deterministic order) is what a host with many edges actually wants.
export {
  SHARED_END,
  clearPath,
  railOverlap,
  railsOf,
  routeBetween,
  routeOrthogonal,
  stubOut,
  type Anchor,
  type AnchorSide,
  type Point2,
  type Rail,
  type Rect,
} from "./graph/orthogonalRoute";
// The graph layer's port/anchor algebra: a declared port names the border side
// an edge lands on, a bare endpoint takes the side facing the other end, and
// every occupant of one side spreads to its own slot. Pure geometry, so the
// layered layout consumes it as an opt-in capability and any other graph
// surface can too — the domain keeps only which node owns which port.
export {
  borderSlot,
  facingSide,
  MIN_NODE_GAP,
  mkAnchor,
  planAnchors,
  separateRects,
  unionRect,
  type AnchorRequest,
  type PortAnchor,
  type PortDeclaration,
  type PortSide,
  type SeparationResult,
} from "./graph/portAnchors";
// The graph layer's symbol registry: a document overrides the pictogram of a
// node KEY, the registry applies the path-data guard and the length cap, and
// the host's own glyph table resolves the fallback. Glyph data and the key
// vocabulary stay in the domain — this is the mechanism, not a symbol table.
export {
  MAX_SYMBOL_PATH_LENGTH,
  registerSymbols,
  resolveSymbolPath,
  type SymbolDeclaration,
  type SymbolOverrides,
  type SymbolPathSource,
} from "./graph/symbolRegistry";
export { type ModalAction } from "./components/HkModal";
export {
  type ModalWidth,
  type ModalWidthPreset,
  resolveModalWidth,
} from "./components/HkModal";
export { type TreeNode, type TreeSize, type TreeRowScope } from "./components/HkTree";
export { type DragListItem } from "./components/HkDraggableList";
export { type GridItem } from "./components/HkDraggableGrid";
// The legacy tree family's data/gesture types, named after the Rust crate's
// own exports so the two halves' vocabularies stay one (TreeNodeData,
// VirtualTreeNodeData, DragTreeNodeData, DropTarget/DropEvent/DropPosition).
export { type TreeNodeData } from "./components/HkTreeNode";
export {
  type DragTreeNodeData,
  type DropTarget,
  type DropEvent,
  type DropPosition,
  type DragLeaveAction,
} from "./components/HkDragDropTree";
export { type VirtualTreeNodeData } from "./components/HkVirtualTree";
export { type MinimapBox, type MinimapRect } from "./components/HkMinimap";
export {
  type Board3DEngine,
  type Board3DObjectDef,
} from "./components/HkBoard3D";
// The NARROW engine contract HkMinimap3D actually consumes: a consumer with
// its own three runtime (the SCADA board, any bespoke scene) hosts the
// minimap by implementing seven members instead of the board's ~40. A
// Board3DEngine stays structurally assignable, so this is additive.
export {
  isMinimap3DEngine,
  type Minimap3DAxisViewHandler,
  type Minimap3DControls,
  type Minimap3DCameraConfig,
  type Minimap3DEngine,
  type Minimap3DObjectDef,
} from "./scene3d/minimap3dEngine";
// Scene-3D typography + node primitives (one font truth for every canvas /
// WebGL text surface; the slightly-thick card node with its wiring
// terminals).
export {
  resolveScene3DFontFamily,
  scene3DCanvasFont,
  scene3DFontString,
  SCENE3D_FONT_STACK,
  SCENE3D_FONT_VAR,
  type Scene3DCanvasFontOptions,
  type Scene3DFontSlot,
  type Scene3DFontSpec,
} from "./scene3d/themeText";
export {
  CARD_NODE_DEFAULT_DEPTH,
  createCardTerminal,
  createExtrudedCardGeometry,
  disposeCardSubtree,
  type CardTerminalSpec,
} from "./scene3d/extrudedCard";
export {
  hashIdToUnit,
  lerpPalette,
  paletteColorForId,
  orbitDelta,
  sphericalPosition,
  fitDistance,
  viewPlaneHalfExtents,
  planeCorners,
  clampMinimapZoom,
  hoverBoxSegments,
  HOVER_BOX_ARM_RATIO,
  HOVER_BOX_PADDING,
  HOVER_BOX_MIN_EXTENT_RATIO,
  MINIMAP_MIN_POLAR,
  MINIMAP_MAX_POLAR,
  MINIMAP_DRAG_RADIANS_PER_PX,
  MINIMAP_ZOOM_STEP_PERCENT,
  MINIMAP_MIN_ZOOM_PERCENT,
  MINIMAP_MAX_ZOOM_PERCENT,
  type Vec3,
  // The 3D edge's curve (pure) and the tube drawn over it (three): the
  // two halves of the one 3D edge primitive, defaults included so a host
  // can name its overrides against them.
  BEZIER_EDGE3D_DEFAULT_SAMPLES,
  BEZIER_EDGE3D_DEFAULT_TENSION,
  createBezierEdge3D,
  type BezierEdge3DOptions,
  // The view-controller's axis-view kernel + its reachability question: a
  // host that implements the narrow `Minimap3DEngine` and takes the snap
  // over (`axisView`) needs the pose math without importing a path into the
  // package (SCADA's runtime does exactly that), and a host that renders
  // its own ends needs the same reachability the card reports.
  gizmoAxisView,
  gizmoAxisReachable,
  type GizmoAxis,
  type GizmoSign,
} from "./utils/scene3d";
export { ModelLayer, type Board3DModelOptions } from "./scene3d/modelLayer";
export {
  type Board3DCameraConfig,
  type Board3DFocusOptions,
  type Board3DViewMode,
} from "./components/HkBoard3D";
export { createGround, type Board3DGroundConfig, type GroundHandle } from "./scene3d/ground";
export {
  createEdgeTube,
  EDGE_TUBE_DEFAULT_DASH,
  EDGE_TUBE_DEFAULT_GAP,
  EDGE_TUBE_DEFAULT_RADIUS,
  EDGE_TUBE_DEFAULT_SEGMENTS,
  type EdgePoint,
  type EdgeTubeOptions,
} from "./scene3d/edgeTube";
export {
  LightingRig,
  type Board3DLightingDescriptor,
  type Board3DLightPoint,
  type LightingRigOptions,
} from "./scene3d/lighting";
// Trend chart: the offline pre-render helper + the pure geometry surface
// (the TS port of the Rust mirror's trend_chart.rs) + the pen/threshold
// data types. HkTrendChart renders exactly this helper's markup.
export {
  renderTrendChartSvg,
  trendGeometry,
  trendHeightPx,
  trendPenColor,
  trendWindowEnd,
  trendPolyline,
  trendAreaPath,
  TREND_CHART_WIDTH,
  TREND_CHART_HEIGHT,
  TREND_CHART_TIME_WINDOW_MS,
  TREND_CHART_GRID_LEFT,
  TREND_CHART_GRID_RIGHT,
  TREND_CHART_GRID_TOP,
  TREND_CHART_GRID_BOTTOM,
  TREND_THRESHOLD_DASHED,
  TREND_THRESHOLD_DOTTED,
  TREND_THRESHOLD_HH_COLOR,
  TREND_THRESHOLD_H_COLOR,
  TREND_THRESHOLD_L_COLOR,
  TREND_THRESHOLD_LL_COLOR,
  type RenderTrendChartOptions,
  type TrendPen,
  type TrendPoint,
  type AlarmThresholds,
  type TrendCoord,
  type TrendFrame,
  type TrendPenGeometry,
  type TrendThresholdLine,
  type TrendGeometry,
} from "./components/trendGeometry";
export { type HkTreemapNode, type HkTreemapValueFormatter } from "./components/HkTreemap";

// ── Theme decor (theme-provided decorative widgets, host-placed) ──────────
export { default as HkThemeDecor, type HkThemeDecorSize } from "./components/HkThemeDecor";
// The built-in floor of the `emergency.icon` slot — the reference a theme's
// glyph is measured against, and the thing the band falls back to when a host
// never ran initTheme (rv1974-adv S3: its four sibling floors are exported).
export { default as HkEmergencyIcon } from "./components/HkEmergencyIcon";

// Theme system
export {
  initTheme, useTheme, themePresets, tokensToCSSVars, getThemeTokens,
  loadCustomThemes, saveCustomThemes, addCustomTheme, removeCustomTheme,
  registerTokenGroup, getTokenGroups, resolveGroupTokens, clampToSlot,
  clampRgbToBands, clampHue, hueDelta, wrapHue, groupTokensToCSSVars, rgbToHsl, hslToRgb,
  tokenGroupsVersion, tokenGroupSlotKind, tokenGroupSlotCssVar,
  isColorSlot, isNumberSlot, isEnumSlot,
  registerStandardThemeGroups, STANDARD_SHAPE_GROUP_ID,
  registerStandardThemeDecor, STANDARD_THEME_DECOR_SLOTS,
  registerThemeDecor, registerThemeDecorBuiltin, getThemeDecor, themeDecorSlots,
  themeDecorVersion, isThemeDecorSlot, THEME_DECOR_SLOT_PATTERN, THEME_DECOR_WILDCARD,
  allGroupSlots, resolveLocalizedText, parseTokenGroupConfig, registerTokenGroupConfig,
  startLuminanceSampler, stopLuminanceSampler, sampleLuminanceNow, invalidateLuminanceCache,
  registerWallpaperSurfaceSources, resolveWallpaperSurfaceElement,
  retainLuminanceSampler, releaseLuminanceSampler, luminanceSamplerRefCount,
  type WallpaperSurfaceKind, type WallpaperSurfaceSources,
  getTimePeriod, getGeolocation, solarAltitude, DEFAULT_GEO_LOCATION,
  timezoneFallback, setGeolocationProvider, refreshThemeClock, stopThemeClock,
  SOLAR_LOCATION_STRATEGY_STORAGE_KEY, SOLAR_MANUAL_LOCATION_STORAGE_KEY,
  hydrateSolarLocationState,
  solarLocationStrategy, setSolarLocationStrategy,
  solarManualLocation, setSolarManualLocation, manualLocationOf,
  listTimeZones, systemTimeZoneId,
  setSolarIpLookupSources, solarIpLookupSourceIds,
  solarIpInsight, solarIpProbeState, probeSolarIpInsight, solarIpInsightFresh, resetSolarIpInsight,
  initFontContext, applyFontContext, resetFontContext, useFontContext,
  resolveThemeDisplayName, resolveThemeDisplayNameT,
  HIKARI_FONT_SANS, HIKARI_FONT_MONO, HIKARI_FONT_READING,
  type ThemeTokenRGB, type ThemeSchemeTokens, type ThemePreset, type ThemeMode,
  type ThemeId, type ThemeTokens, type CustomThemePreset, type TimePeriod,
  type ThemeNameI18n,
  type GeoLocation, type GeoLocationProvider,
  type SolarLocationStrategy, type SolarHemisphere, type SolarManualLocation,
  type SolarIpLookupSource, type SolarIpLookupShape, type SolarIpInsight, type SolarIpProbeState,
  type ThemeTokenGroupValues, type ThemeTokenGroupModes, type ThemeTokenValue,
  type TokenGroupDefinition, type TokenGroupSlot, type TokenGroupSection, type HueClamp,
  type TokenGroupSlotKind, type TokenColorSlot, type TokenNumberSlot, type TokenEnumSlot,
  type ResolvedGroupTokens, type ColorHSL,
  type LocalizedText, type ParseTokenGroupResult,
  type ThemeDecorSlot, type ThemeDecorRegistration, type ThemeDecorBuiltinRegistration,
  type FontContextOverrides,
} from "./theme";
export { deriveSemanticPalette, CANONICAL_SEMANTIC, contrastRatio, hueDistance, rgbToOklch, oklchToRgb } from "./theme/semanticPalette";
export type { SemanticPalette, SemanticFills, OKLCH } from "./theme/semanticPalette";

// The globe base map (the borderless world-plate stencil the solar zone
// picker rasterizes onto its sphere) + the shared lat/lng → surface
// conversion. Hosts that build marker content on HkBoard3D (a traffic
// globe, a fleet map) reuse the SAME map and alignment the picker uses,
// instead of each shipping its own world image and projection.
export {
  SOLAR_GLOBE_MAP_WIDTH,
  SOLAR_GLOBE_MAP_HEIGHT,
  solarGlobeMapDataUrl,
  globePointAt,
} from "./theme/solarGlobeMap";

// Wallpaper logic layer (ported from shittim-chest). The pack, the brand map
// and the pipeline registry arrive as host registrations.
export {
  FALLBACK_WALLPAPER_ID, DEFAULT_WALLPAPER_ID, DEFAULT_PRESETS, DEFAULT_DISPLAY_SETTINGS,
  DEFAULT_WALLPAPER_STORAGE_PREFIX, registerWallpaperPack, configureWallpaperStorage,
  wallpaperStorageKey, isWallpaperSource, isTimeAware,
  loadActiveWallpaperId, hasStoredWallpaperId, saveActiveWallpaperId,
  loadCustomWallpapers, saveCustomWallpapers, addCustomWallpaper, removeCustomWallpaper,
  updateCustomWallpaper, loadCachedGeolocation, saveCachedGeolocation,
  loadDisplaySettings, saveDisplaySettings, getDisplaySettings, setDisplaySettings,
  buildWallpaperFilter, initWallpaper, destroyWallpaper, useWallpaper, ensureWallpaperState,
  configureWallpaper, registerWallpaperBrandDefaults, registerServerThemeWallpaper,
  brandDefaultWallpaperFor, resolveThemeFollowSwitch, setWallpaperPipelineLookup,
  geo, currentPeriod,
  hasStorage, readStorageItem, writeStorageItem, removeStorageItem,
  type WallpaperType, type SolidSource, type ImageSource, type VideoSource,
  type PipelineSource, type WallpaperSource, type TimeAwareWallpaper, type WallpaperPreset,
  type WallpaperPackEntry, type CustomWallpaper, type WallpaperPosition, type WallpaperScale,
  type WallpaperEffect, type WallpaperDisplaySettings, type WallpaperStorageSlot,
  type WallpaperStorageConfig, type WallpaperInitConfig, type WallpaperPipelineLookup,
  type WallpaperPipelinePreset,
} from "./theme";

// Wallpaper shader layer: the shared WebGL2 pipeline renderer + the host
// preset registry. hikari ships the mechanism, never the GLSL — hosts
// register their generated fragments through registerShaderPresets and
// hand createWallpaperShaderSurface to HkWallpaperBackdrop's props bag.
export {
  registerShaderPresets, getShaderPreset, listShaderPresetIds,
  SHADER_VERTEX, WallpaperShaderPipeline, createWallpaperShaderSurface,
  type WallpaperShaderPreset, type WallpaperShaderPresetInput,
  type WallpaperShaderScaleConfig, type WallpaperShaderScaleInput,
  type WallpaperShaderOverlayConfig,
} from "./theme";

// The wallpaper stack's SURFACE component. hikari does NOT put it on the
// `backdrop` decor floor (that floor has no unregister — a library-owned
// page-covering layer would be a decision the host cannot take back). The
// host registers it, and passes its pipeline driver (if it has one) through
// the registration's props bag:
//   registerThemeDecor({
//     themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop,
//     props: { createSurface: mySurfaceFactory },
//   })
export {
  default as HkWallpaperBackdrop,
  WALLPAPER_REDUCED_MOTION_QUERY,
  type HkWallpaperBackdropMode,
  type HkWallpaperSurface,
  type HkWallpaperSurfaceContext,
  type HkWallpaperSurfaceFactory,
} from "./components/HkWallpaperBackdrop";

// Runtime systems
export {
  onFrame,
  onceFrame,
  scheduleFrame,
  scheduleEvery,
  scheduleAfter,
  scheduleCron,
  scheduleCronAfter,
  scheduleInterval,
  scheduleIntervalAfter,
  reportTransition,
  setReducedMotion,
  // The parked query, beside the switch that drives it: while reduced
  // motion holds the bus no frame callback fires, so a host that owes a
  // paint must branch on this instead of reading the registry facet.
  isAnimationParked,
  notifyScrollStart,
  useOverlay,
  hasLiveWindow,
  isWindowEntry,
  topWindowZ,
  usePopupManager,
  POPUP_Z_BANDS,
  POPUP_Z_STEP,
  useToast,
  useConfirm,
  useBlockingToast,
  showBlockingToast,
  resolveBlockingToast,
  clearBlockingToasts,
  useEmergencyAlert,
  raiseEmergencyAlert,
  clearEmergencyAlert,
  snoozeEmergencyAlert,
  unsnoozeEmergencyAlert,
  resetEmergencyAlerts,
  emergencySeverityRank,
  useNotificationCenter,
  recordNotification,
  setNotificationState,
  forgetNotification,
  markAllNotificationsRead,
  resetNotifications,
  MAX_NOTIFICATION_ENTRIES,
  type HkNotificationEntry,
  type HkNotificationKind,
  type HkNotificationRecordInput,
  type HkNotificationState,
  type HkNotificationTone,
  type EmergencyAlertItem,
  type EmergencyAlertOptions,
  type EmergencyAction,
  type EmergencySeverity,
  type BlockingToastItem,
  type BlockingToastOptions,
  type BlockingToastVariant,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  SCREEN_IDENTIFY_DEFAULT_MS,
  SCREEN_IDENTIFY_TICK_MS,
  type ScreenIdentifyRequest,
  type ScreenIdentifyContext,
  useBreakpoint,
  useClipboard,
  useClipboardWithToast,
  useMediaQuery,
  releaseMediaQuery,
  usePageLifecycle,
  onPageLifecycle,
  pageLifecycleState,
  useSafeArea,
  applyViewportPolicy,
  parseViewportContent,
  type ApplyViewportPolicyOptions,
  type ViewportPolicyResult,
  closeAll,
  isOverlayOpen,
  TOAST_DURATION,
  createBackGuard,
  BACK_GUARD_MARKER,
  BACK_GUARD_DEPTH,
  type AnimationHandle,
  useReportedTransition,
  type ReportedTransition,
  type ReportedTransitionTrack,
  type CronHandle,
  type IntervalHandle,
  type FrameContext,
  type OverlayHandle,
  type PopupHandle,
  type PopupKind,
  type ToastAction,
  type ToastItem,
  type ToastMessage,
  type ToastType,
  type PageLifecycleState,
  type PageLifecycleListener,
  type SafeAreaInsets,
  type BackGuard,
  type BackGuardOptions,
  installHkTooltipBridge,
  type HkTooltipBridgeOptions,
  installHkImageFallback,
  type HkImageFallbackOptions,
  installHkTapHighlight,
  type HkTapHighlightOptions,
  type HkTapHighlightColor,
  installHkTouchHintBridge,
  showHkTouchHintBar,
  armTouchHint,
  type HkTouchHintOptions,
  type HkTouchHintArmOptions,
  reportHkRuntime,
  getHkRuntimeEntry,
  listHkRuntime,
  readHkRuntime,
  writeHkRuntime,
  hkRuntimeSnapshot,
  useHkRegistry,
  type HkRuntimeKind,
  type HkRuntimeStatus,
  type HkRuntimeMeta,
  type HkRuntimeEntryState,
  type HkRuntimeReport,
  type HkRuntimeHandle,
  type HkRuntimeWriteOp,
  type HkRuntimeSnapshot,
  type HkRuntimeSnapshotEntry,
  configureClipboardHub,
  clipboardHubConfig,
  getClipboardHub,
  writeClipboardText,
  type ClipboardCopyOptions,
  type ClipboardEntry,
  type ClipboardHub,
  type ClipboardHubConfig,
} from "./runtime";

// i18n
export {
  useI18n,
  setLocale,
  activeLocale,
  mergeMessages,
} from "./i18n/context";
// The shipped language catalog (codes + endonyms, mirrored from the
// hikari-i18n crate) — the default `localeOptions` of per-language
// editors and the list hosts without an app i18n config offer.
export { HK_LOCALE_CATALOG, type HkLocaleCatalogEntry } from "./i18n/localeCatalog";

// ── Generic utils ───────────────────────────────────────────────
export { fuzzyScore, fuzzyScoreFields, fuzzySearch } from "./utils/fuzzy";
export type { FuzzyMatch } from "./utils/fuzzy";
export { validatePassword, passwordLevel } from "./utils/password";
export type { PasswordValidationResult, PasswordLevel, PasswordStrengthEvaluator } from "./utils/password";
export { FOCUSABLE_SELECTOR, getFocusableElements, focusFirst, trapFocus, scrollToElement } from "./utils/dom";
export { useApproachEnd } from "./composables/useApproachEnd";
export type { ApproachEndOptions, ApproachEndHandle } from "./composables/useApproachEnd";
// The scroll-progress DOCK (2026-11-09 componentization): the
// standalone, default-on pill dock — wrap content to float the pill;
// lists (HkAdminTablePage does it built-in) inject the registrar key to
// register their row root + total with the nearest enabled dock. The
// container keys (VIEWPORT / HOST / DOCK_ACTIVE / ALLOWED) stay
// package-internal.
export { default as HkScrollProgressDock } from "./components/HkScrollProgressDock";
export { HK_SCROLL_PROGRESS_REGISTRAR } from "./components/HkScrollProgressDock";
export type { HkScrollProgressHandle, HkScrollProgressRegistrar } from "./components/HkScrollProgressDock";
// The change-mark rail's public vocabulary: HkScrollContainer's `markers`
// prop is typed with it, so consumers can name what they pass.
export type { OverlayScrollMapSegment, OverlayScrollbarMarker } from "./composables/useOverlayScrollbar";
// The overlay scrollbar ENGINE itself, not just its vocabulary. Every
// scroll region in the family must render the SAME bar; without this
// export a host that owns a plain `overflow:auto` box (a results list, a
// side pane) could only choose between a native bar and a hand-rolled
// one — and shittim-chest's kit copy (a stale 332-line fork of this
// 694-line module) is exactly that cost, paid. Consumers still hide the
// native bar themselves (the module doc's two-liner); this only attaches
// the shared chrome.
export {
  attachOverlayScrollbars,
  type OverlayScrollbarAxis,
  type OverlayScrollbarHandle,
  type OverlayScrollbarOptions,
} from "./composables/useOverlayScrollbar";
// The scroll CONTEXT of a composed view (2026-12 slice): the scope the
// shell provides, the roles its scrollers register under, and the pure
// arbiter that lets the side panel under the pointer take its vertical
// wheel first and relays the residual on to the main viewport once the
// panel's range runs out (the 2026-12-28 pointer-surface-first ruling).
// Hosts providing their own scope (without HkFaceShell) import these.
export {
  arbitrateWheel,
  installScrollScopeArbitration,
  provideScrollScope,
  useScrollScope,
  wheelDeltaPixels,
  SCROLL_WHEEL_LINE_PX,
  type ScrollRole,
  type ScrollScope,
  type ScrollScopeRegistry,
  type WheelArbitration,
  type WheelEventLike,
} from "./composables/useScrollScope";
export { useDeferredTransition } from "./composables/useDeferredTransition";
export { useSurfaceTransition } from "./composables/useSurfaceTransition";
export { useSizeMorph } from "./composables/useSizeMorph";
export type { SizeMorph } from "./composables/useSizeMorph";
export { useAnchoredTop } from "./composables/useAnchoredTop";
export { useImage } from "./composables/useImage";
export type { ImageStatus, UseImageReturn } from "./composables/useImage";

export { useZoomPan } from "./composables/useZoomPan";
export type { ZoomPanOptions, ZoomPanState } from "./composables/useZoomPan";
export { extOf, isImageFile, isAudioFile, codeLanguage, isCodeFile, isArchiveFile, isTextFile, fileIcon, mediaKindOf } from "./utils/fileType";

export { useReducedMotion } from "./composables/useReducedMotion";
// Sidebar rail state machine (hover-dwell peek, leave-grace, Escape) —
// the composable behind HkFaceShell/HkSidebar/HkAdminShell rail mode and
// bespoke hosts with their own sidebar markup (wowsp).
export {
  useSidebarRail,
  SIDEBAR_RAIL_PEEK_DELAY,
  SIDEBAR_RAIL_PEEK_GRACE,
  SIDEBAR_RAIL_PIN_FALLBACK,
  SIDEBAR_RAIL_CLIP_SELECTOR,
  SIDEBAR_RAIL_TOGGLE_BUTTON_SELECTOR,
} from "./composables/useSidebarRail";
export type { SidebarRailOptions, SidebarRailHandle } from "./composables/useSidebarRail";
// The rail flip's icon continuations vocabulary: a host that renders its own
// rail glyph cells (bespoke sidebar markup) stamps these attributes directly.
// `iconNoScale` on HkMenuItem is the component-level spelling of the same
// contract for hosts that go through HkMenu.
export {
  RAIL_FLIP_ICON_ATTR,
  RAIL_FLIP_FLYING_ATTR,
  RAIL_FLIP_NOSCALE_ATTR,
} from "./composables/useRailIconFlight";
// The sidebar GROUP FOLD store (known-live-issues #43). HkFaceShell and
// HkSidebar provide one above their rail swap, so slot content THEY own
// shares the fold across density generations. A host that defines the
// shell's sidebar slot ITSELF (chest's AdminLayout) owns the slot's
// component parent — a provide from inside the shell cannot reach it —
// and must start the chain at its own setup level:
//
//   setup() { provideMenuGroupState(); return () => h(HkFaceShell, …) }
//
// Call it ABOVE the swap (i.e. in the component that survives a flip).
export {
  provideMenuGroupState,
  useMenuGroupState,
} from "./composables/useMenuGroupState";
export type { MenuGroupState } from "./composables/useMenuGroupState";
export {
  drawnScale,
  frameMetrics,
  frameScale,
  laidOffsetWithin,
  laidSize,
  layoutOffset,
  layoutRect,
  nearestLaidAncestor,
  placePoint,
} from "./composables/layoutGeometry";
export { useMeasuredHighlight } from "./composables/useMeasuredHighlight";
export type { UseMeasuredHighlightOptions, MeasuredHighlight } from "./composables/useMeasuredHighlight";
export {
  registerCssAnimation,
  listCssAnimations,
  setCssAnimationsEnabled,
  isCssAnimationsEnabled,
} from "./animation/registerAnimations";
export type { CssAnimationOptions, RegisteredCssAnimation } from "./animation/registerAnimations";
export { probeOrigin, probeOriginWithBody } from "./utils/connectivity";
export type { OriginProbe } from "./utils/connectivity";
export { probeHealthEndpoint } from "./utils/healthProbe";
export type { HealthProbeBody, HealthProbeResult } from "./utils/healthProbe";
export {
  canonicalMoneyText,
  currencyDisplayName,
  currencySymbol,
  formatMoney,
  isValidCurrency,
  normalizeCurrency,
  parseMoney,
} from "./utils/currency";
export type { HkCurrency, HkMoneyFormatOptions } from "./utils/currency";

export { highlight, languageForPath, useHighlight } from "./composables/useHighlight";
export {
  evalFormula,
  evalFormulaBatch,
  type FormulaCell,
  type FormulaResult,
  type FormulaValue,
} from "./composables/useFormula";
export {
  iconByName,
  registerFunctionalIconPack,
  functionalIconSvg,
  sanitizeSvg,
} from "./composables/iconRegistry";
export { useMessaging, registerTransport, registerNativeBridge } from "./composables/messaging";
export type { MessagePayload, MessageSeverity, MessageTransport, NotifyOptions, TransportName } from "./composables/messaging";

export { useResourceListModal } from "./composables/useResourceListModal";

export { downloadBlob, downloadTextAsFile } from "./utils/download";
export { bytesToBase64, utf8ToBase64, base64ToBytes, blobToBase64 } from "./utils/base64";

export { THEME_MODE_STORAGE_KEY } from "./theme/useTheme";
export { HK_AUTH_CARD_MAX_WIDTH, HK_AUTH_CARD_MAX_WIDTH_VAR } from "./theme/authCard";

export { isNative } from "./runtime/env";

export { deepMerge, isPlainObject, getPath, setPath, delPath } from "./utils/objectPath";

// ── Admin panel pieces (ported from plana-ui) ────────────────────────────
export { HkAdminShell as HAdminShell } from "./components/HkAdminShell";
export { HkAdminHeader as HAdminHeader } from "./components/HkAdminHeader";
export { HkNavSidebar as HNavSidebar } from "./components/HkNavSidebar";
export { HkThemeToggle as HThemeToggle, type ThemeItemScope } from "./components/HkThemeToggle";
export { HkThemePanelContent as HThemePanelContent } from "./components/HkThemePanelContent";
export { HkSolarLocationSetting as HSolarLocationSetting } from "./components/HkSolarLocationSetting";
export { HkSolarLocationEditor as HSolarLocationEditor } from "./components/HkSolarLocationEditor";
export { HkDateTag as HDateTag } from "./components/HkDateTag";
export { HkRateTag as HRateTag } from "./components/HkRateTag";
export { HkRateTag as HkRateTag } from "./components/HkRateTag";
export { HkAuthCard as HAuthCard } from "./components/HkAuthCard";
export { HkSignInCard as HSignInCard } from "./components/HkSignInCard";
export { default as HAuthSubmitButton } from "./components/HkAuthSubmitButton";
export { HkAuthHandoff as HAuthHandoff } from "./components/HkAuthHandoff";
export {
  HkMfaVerifyCard as HMfaVerifyCard,
  hkIsMfaFactor as isMfaFactor,
  hkPreferredMfaFactor as preferredMfaFactor,
  hkMfaVerifyTitle as mfaVerifyTitle,
  hkMfaVerifySubtitle as mfaVerifySubtitle,
  type HkMfaFactor as MfaFactor,
} from "./components/HkMfaVerifyCard";
export { usePageTitle, useRouteTitle } from "./composables/usePageTitle";
export { provideActionBar, useActionBar, PageActionSlot, orderActionRegistrations } from "./composables/useActionBar";
// The other zones' LAYOUT-side reads (a shell or face that relays the bar
// it sits under, without owning one): exported so a bespoke layout renders
// the zones from the same source a shipped layout does instead of
// re-deriving them — the header centre, the footer centre, and the hud.
export {
  useActionBarCenter,
  useActionBarFooterCenter,
  useActionBarHud,
} from "./composables/useActionBar";
export type {
  ActionBarRenderer,
  ActionBarChannel,
  PageActionSlotValue,
  ActionBarRegistration,
} from "./composables/useActionBar";
export { useChromeActionSize } from "./composables/useChromeActionSize";
// The host-header action cluster: folds trailing top-right actions into one
// overflow trigger when their wing would outgrow the balanced header's
// start wing (the centred slot's geometry is the measurement authority).
export { useActionCluster, actionClusterItemFromVNode } from "./composables/useActionCluster";
export type {
  HkActionClusterItem,
  UseActionClusterOptions,
  UseActionClusterReturn,
} from "./composables/useActionCluster";
// The page-level helpers that make a view page-chrome-compliant
// (design/page-chrome.md): each registers ONE purpose-declared slot of the
// action bar through `useActionBar`, on the chrome action ladder.
export { usePageCreateAction } from "./composables/usePageCreateAction";
export type { UsePageCreateActionOptions } from "./composables/usePageCreateAction";
// A page whose main entry is NOT a create (connect / open / run) registers
// it through the same bar, on the chrome action ladder, in the Primary slot.
export { usePagePrimaryAction } from "./composables/usePagePrimaryAction";
export type { UsePagePrimaryActionOptions } from "./composables/usePagePrimaryAction";
// RETIRED slot, kept for source compatibility: the refresh button is gone
// family-wide (2026-12-03) and this function registers nothing.
export { usePageRefresh } from "./composables/usePageRefresh";
export type { UsePageRefreshOptions } from "./composables/usePageRefresh";
// The refresh's replacement: visibility-aware polling that reports to the
// freshness store behind the status light's yellow stale-data state.
export { useAutoRefresh, PAGE_POLL_INTERVAL_MS } from "./composables/useAutoRefresh";
export type { UseAutoRefreshOptions } from "./composables/useAutoRefresh";
export { useDataFreshness } from "./composables/useDataFreshness";
export type {
  DataFreshness,
  DataFreshnessSource,
  DataLane,
  DataLaneReason,
  DataLaneState,
} from "./composables/useDataFreshness";
// The status-message lane (2026-12-03 ruling): a page — a form above all —
// posts status messages to the bottom-left corner through this handle; the
// status bar renders them as popover rows and they NEVER colour the light.
export { useStatusMessage, useStatusMessages } from "./composables/useStatusMessages";
export type {
  StatusMessage,
  StatusMessageHandle,
  StatusMessagesSource,
  StatusMessageState,
} from "./composables/useStatusMessages";
export { usePageSearch } from "./composables/usePageSearch";
export type { UsePageSearchOptions, UsePageSearchReturn } from "./composables/usePageSearch";
export { leadingZeroBits, sha256, solvePow, solvePowSync, verifyPow } from "./utils/pow";
export type { PowChallenge, PowSolution } from "./utils/pow";
export { HkLocalePicker as HLocalePicker } from "./components/HkLocalePicker";
export { fetchChallenge, negotiateNonce } from "./utils/powNonce";
// Generic typing helpers (PA-15, 2026-11-13): chest carried byte-identical
// copies that had started drifting in comment wording. Exported so both
// webuis consume the one implementation.
export { asIndexable, asPropType } from "./utils/typing";
export type { HostWindow } from "./utils/typing";
export type { ChallengeDescriptor } from "./utils/powNonce";
export { HkAdminTablePage as HAdminTablePage } from "./components/HkAdminTablePage";
export type { HTableColumn } from "./components/HkAdminTablePage";
export { HkPageHeader as HPageHeader } from "./components/HkPageHeader";
export { HkStatCard as HStatCard } from "./components/HkStatCard";
export { HkStatusPill as HStatusPill, type PillState } from "./components/HkStatusPill";
export { HkShareBar as HShareBar } from "./components/HkShareBar";
export { HkSecretRevealModal as HSecretRevealModal } from "./components/HkSecretRevealModal";
export { HkCaptchaWidget as HCaptchaWidget, type HkCaptchaProvider } from "./components/HkCaptchaWidget";
export { HkCaptchaModal as HCaptchaModal } from "./components/HkCaptchaModal";
export { HkProtocolModal as HProtocolModal } from "./components/HkProtocolModal";
export {
  HkAboutModal as HAboutModal,
  HkAboutBody as HAboutBody,
  type HAboutComponentVersion,
  type HAboutCredit,
  type HAboutLink,
  type HAboutLinkFace,
  type HAboutLinkIcon,
} from "./components/HkAboutModal";
export { HkLogWindow as HLogWindow, type HLogTab } from "./components/HkLogWindow";
export {
  HkSettingsBody as HSettingsBody,
  HkSettingsDialog as HSettingsDialog,
  HkSettingsGroup as HSettingsGroup,
  HkSettingsSub as HSettingsSub,
  HkSettingsHint as HSettingsHint,
  type HkSettingsSection,
} from "./components/HkSettingsDialog";

export { HkCookieConsent as HCookieConsent } from "./components/HkCookieConsent";
export { HkStatusBar as HStatusBar } from "./components/HkStatusBar";
export { useConnectionInfo, qualityFromLatencyMs } from "./components/HkConnectionInfo";
export type {
  ConnectionStateInput,
  HkConnectionInfo,
  HkConnectionQuality,
} from "./components/HkConnectionInfo";
export { HkCountdownDigit as HCountdownDigit } from "./components/HkCountdownDigit";
export { HkCountdownNumber as HCountdownNumber } from "./components/HkCountdownNumber";
export {
  HkConnectionStatus as HConnectionStatus,
  HK_CONNECTION_PROBE,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "./components/HkConnectionStatus";
export { HK_ENGINE_HEALTH } from "./components/HkConnectionStatus";
export type { ProbeResult, EngineHealth, EngineNetworkInfo } from "./composables/engineHealthTypes";

// ── JSON viewer & shared formatters ──
export {
  HkJsonTree as HJsonTree,
  buildJsonTree,
  type HJsonNode,
} from "./components/HkJsonTree";

// ── JSON tree pure edit operations (HkJsonTree editable mode) ──
export {
  jsonSetAtPath,
  jsonInsertChildAt,
  jsonRemoveAtPath,
  type JsonPath,
} from "./components/jsonTreeEdit";

export {
  formatNumber,
  formatBytes,
  formatRelativeTime,
  formatDateTime,
  formatDate,
  formatTime,
  formatMs,
  type RelativeTimeT,
} from "./utils/format";

export {
  DIAL_CODES,
  flagEmoji,
  dialCodeName,
  formatE164,
  parseE164,
  normalizeDial,
  normalizeNational,
  type DialCodeEntry,
  type ParsedE164,
} from "./data/dialCodes";

// ── Canonical Hk* names (2026-09-24 unification) ─────────────────────
// Every public name now exists in both spellings: the historical H*
// aliases above (deprecated — migrate to the Hk* forms) and the Hk*
// canonical names below, which match the source file names. Consumers
// migrate at their own pace; the H* aliases are removed only after the
// last consumer stops using them. Components export under the name of
// their source file; named exports whose source identifier was already
// Hk-prefixed now export that identifier unaliased.

export { default as HkActionBar } from "./components/HkActionBar";
export { default as HkAdaptiveDialog } from "./components/HkAdaptiveDialog";
export { default as HkAdaptiveTabs } from "./components/HkAdaptiveTabs";
export { default as HkAlert } from "./components/HkAlert";
export { default as HkAmbientLayer } from "./components/HkAmbientLayer";
// The legacy audio card (AudioPlayer), mirrored from the Rust crate:
// same header/info/transport anatomy, same class names.
export { default as HkAudioPlayer } from "./components/HkAudioPlayer";
export { type HkAudioPlayerSize } from "./components/HkAudioPlayer";
export { default as HkAvatar } from "./components/HkAvatar";
export { default as HkAvatarGlyph } from "./components/HkAvatarGlyph";
export { default as HkBadge } from "./components/HkBadge";
export { default as HkBoard } from "./components/HkBoard";
export { default as HkBlockingToast } from "./components/HkBlockingToast";
export { default as HkEmergencyAlert } from "./components/HkEmergencyAlert";
export { default as HkEmergencySnoozeTray } from "./components/HkEmergencySnoozeTray";
export { default as HkBreadcrumb } from "./components/HkBreadcrumb";
export { default as HkButton } from "./components/HkButton";
export { default as HkCanvas } from "./components/HkCanvas";
export { default as HkNotificationBell } from "./components/HkNotificationBell";
export { default as HkCard } from "./components/HkCard";
export { default as HkCarousel } from "./components/HkCarousel";
export type {
  HkCarouselIndicatorPosition,
  HkCarouselIndicatorType,
} from "./components/HkCarousel";
export { default as HkCheckbox } from "./components/HkCheckbox";
// The editable code editor (2026-12): the code card's editing sibling — a
// line-number gutter, a plain textarea and a JSON format dock. Vue-only
// today; the per-line geometry type is the seam the follow-up minimap
// renders from.
export { default as HkCodeEditor } from "./components/HkCodeEditor";
export type { HkCodeEditorLineGeometry } from "./components/HkCodeEditor";
// The pure helpers the docs present as public API (code-editor.md): the json
// formatter and the Tab / Shift+Tab string transforms.
export { codeEditorIndent, codeEditorOutdent, formatJsonSource } from "./components/HkCodeEditor";
// The legacy code card (CodeHighlight), mirrored from the Rust crate: the same
// header clusters, gutter, `pre > code` body, copy control and six palettes.
export { default as HkCodeHighlight } from "./components/HkCodeHighlight";
export type {
  HkCodeHighlightIconSize,
  HkCodeHighlightPalette,
} from "./components/HkCodeHighlight";
export { default as HkCollapse } from "./components/HkCollapse";
export { default as HkColorPicker } from "./components/HkColorPicker";
export { default as HkCopyBadge } from "./components/HkCopyBadge";
export { default as HkConfirmDialog } from "./components/HkConfirmDialog";
export { default as HkCrossfade } from "./components/HkCrossfade";
export { default as HkDebugFloat } from "./components/HkDebugFloat";
export {
  clampDebugFloatPosition,
  debugFloatStorageKey,
  HK_DEBUG_FLOAT_DOCUMENT_Z,
  HK_DEBUG_FLOAT_STORAGE_PREFIX,
  type HkDebugFloatCorner,
  type HkDebugFloatPersisted,
  type HkDebugFloatSection,
} from "./components/debugFloat";
export { default as HkDirectionalSwap, resolveSwapDirection } from "./components/HkDirectionalSwap";
export type { SwapDirection } from "./components/HkDirectionalSwap";
export { default as HkTransitionContainer } from "./components/HkTransitionContainer";
export { default as HkPaneHolder } from "./components/HkPaneHolder";
export { default as HkWindowControls, isApplePlatform } from "./components/HkWindowControls";
export { default as HkStatusRow } from "./components/HkStatusRow";
export type { HkStatusRowTone } from "./components/HkStatusRow";
export type { WindowControlsVariant } from "./components/HkWindowControls";
export { default as HkDivider } from "./components/HkDivider";
export { default as HkDiffViewer } from "./components/HkDiffViewer";
export type { DiffAnnotation, DiffLineClick } from "./components/HkDiffViewer";
export { parseUnifiedDiff, computeGaps } from "./components/diffParse";
export type { DiffLine, DiffHunk, ParsedDiff, UnchangedGap } from "./components/diffParse";
export { default as HkBarChart } from "./components/HkBarChart";
// The H- alias rides the HCard/HkCard family convention: consumers
// import either name, one component underneath.
export { default as HBarChart } from "./components/HkBarChart";
export {
  barLayout,
  fmtBar,
  niceMax,
  BAR_FRAME,
} from "./components/barChart";
export type { BarLayout, BarSlot } from "./components/barChart";
export { default as HkCalendarHeatmap } from "./components/HkCalendarHeatmap";
// The H- alias rides the HCard/HkCard family convention: consumers
// import either name, one component underneath.
export { default as HCalendarHeatmap } from "./components/HkCalendarHeatmap";
export {
  bucketLevel,
  calendarGrid,
  heatmapCellFill,
  heatmapCellOpacity,
  HEATMAP_EMPTY_FILL,
  HEATMAP_LEVEL_OPACITY,
  monthMarkers,
  todayIso,
  weekdayIndex,
  shiftIso,
} from "./components/calendarHeatmap";
export type { CalendarCell, HkCalendarHeatmapDay } from "./components/calendarHeatmap";

export { default as HkVectorField } from "./components/HkVectorField";
// The H- alias rides the HCard/HkCard family convention: consumers import
// either name, one component underneath.
export { default as HVectorField } from "./components/HkVectorField";
export {
  vectorFieldFrame,
  vectorFieldPoints,
  vectorFieldStats,
} from "./components/vectorField";
export type {
  VectorFieldPoint,
  VectorFieldFrame,
  VectorFieldShape,
  VectorFieldStats,
} from "./components/vectorField";
export { default as HkUsageFlow } from "./components/HkUsageFlow";
// The H- alias rides the HCard/HkCard family convention: consumers import
// either name, one component underneath.
export { default as HUsageFlow } from "./components/HkUsageFlow";
export {
  usageFlowLayout,
  truncateFlowLabel,
  flowLabelVisible,
  formatFlowPercent,
  USAGE_FLOW_PALETTE,
} from "./components/usageFlowLayout";
export type {
  HkUsageFlowLayout,
  HkUsageFlowLayoutOptions,
  HkUsageFlowLegendRow,
  HkUsageFlowLink,
  HkUsageFlowNode,
  HkUsageFlowRosterEntry,
  HkUsageFlowRow,
} from "./components/usageFlowLayout";
export { default as HkDonutChart } from "./components/HkDonutChart";
// The H- alias rides the HCard/HkCard family convention: consumers
// import either name, one component underneath.
export { default as HDonutChart } from "./components/HkDonutChart";
export {
  chunkLegendItems,
  donutSlices,
  focusState,
  fmtDonut,
} from "./components/donutGeometry";
export type { HkDonutEntry, HkDonutSlice } from "./components/donutGeometry";
export { default as HkDockBar } from "./components/HkDockBar";
export { default as HkCurrencySelect, type HkCurrencyGroup } from "./components/HkCurrencySelect";
export { default as HkDrawer } from "./components/HkDrawer";
// The legacy tree reorder surface (DragDropTree), mirrored from the Rust
// crate: same mouse-driven press-arm-commit gesture, same class names.
export { default as HkDragDropTree } from "./components/HkDragDropTree";
export {
  DRAG_ARM_PX,
  dragPressArmed,
  dragLeaveAction,
  dragDropMoves,
} from "./components/HkDragDropTree";
export { default as HkDragLayer } from "./components/HkDragLayer";
export type { HkDragItem } from "./components/HkDragLayer";
export { default as HkEditableTable, type HkEditableColumn, type HkEditableCellSlotProps, type HkEditableRowErrorSlotProps } from "./components/HkEditableTable";
// The shared edge-glow painter: the feathered primary-gradient band behind
// HkScrollContainer's selectionHint and overflowGlow, exported so a host can
// mount the same effect anywhere (a clipped chart, a carousel) instead of
// re-authoring the pseudo-element recipe. Physical edges only — see the
// component doc for why.
export { default as HkEdgeGlow } from "./components/HkEdgeGlow";
export type { EdgeGlowEdge } from "./components/HkEdgeGlow";
export { default as HkEmptyState } from "./components/HkEmptyState";
export { default as HkExpansionPanel } from "./components/HkExpansionPanel";
export { default as HkFab } from "./components/HkFab";
export { default as HkFloatingLayer } from "./components/HkFloatingLayer";
export { default as HkIcon } from "./components/HkIcon";
export { default as HkIconButton } from "./components/HkIconButton";
export { default as HkIconButtonGroup } from "./components/HkIconButtonGroup";
export { default as HkImageLightbox } from "./components/HkImageLightbox";
export { default as HkImagePreview } from "./components/HkImagePreview";
export { default as HkInput } from "./components/HkInput";
export { default as HkPlaceholderMarquee } from "./components/HkPlaceholderMarquee";
export { default as HkKbd } from "./components/HkKbd";
export { default as HkLabel } from "./components/HkLabel";
export { default as HkListTransition } from "./components/HkListTransition";
export { default as HkLoadMore } from "./components/HkLoadMore";
export { default as HkPagination } from "./components/HkPagination";
export type { PageMark } from "./components/HkPagination";
export { default as HkMarkdownRenderer } from "./components/HkMarkdownRenderer";
export { default as HkMarkdownEditor, applyLinePrefix, applyWrap } from "./components/HkMarkdownEditor";
export type { HkMarkdownEditorView, MarkdownTextEdit } from "./components/HkMarkdownEditor";
export { default as HkMermaidDiagram } from "./components/HkMermaidDiagram";
export { default as HkTerminal } from "./components/HkTerminal";
export { default as HkModal } from "./components/HkModal";
export { default as HkMoneyInput } from "./components/HkMoneyInput";
export { default as HkNavItem } from "./components/HkNavItem";
export { default as HkNumberInput } from "./components/HkNumberInput";
export { default as HkPhoneInput } from "./components/HkPhoneInput";
export { default as HkAffixPicker } from "./components/HkAffixPicker";
export { default as HkAddTile } from "./components/HkAddTile";
export { default as HkAttachmentStrip, type HkAttachmentStripItem } from "./components/HkAttachmentStrip";
// The legacy guided-tour overlay (UserGuide), mirrored from the Rust
// crate: same overlay + tooltip card, same controlled index.
export { default as HkUserGuide } from "./components/HkUserGuide";
export { type HkUserGuidePlacement, type HkUserGuideStep } from "./components/HkUserGuide";
export { default as HkUserPicker, type HkUserOption } from "./components/HkUserPicker";
export { default as HkPhaseTransition } from "./components/HkPhaseTransition";
export { default as HkGaugeRing } from "./components/HkGaugeRing";
export { default as HkMetricCard, type MetricTone as HkMetricTone } from "./components/HkMetricCard";
export { default as HkProgressRing } from "./components/HkProgressRing";
export { default as HkQrCode } from "./components/HkQrCode";
export { default as HkQuote } from "./components/HkQuote";
export type { HkQuoteTone } from "./components/HkQuote";
export { default as HkRollingNumber } from "./components/HkRollingNumber";
export { default as HkLocalePickerPopup } from "./components/HkLocalePickerPopup";
export { default as HkHoverRevealAction } from "./components/HkHoverRevealAction";
export { default as HkKeywordSearchModal } from "./components/HkKeywordSearchModal";
export { default as HkModalBreadcrumb } from "./components/HkModalBreadcrumb";
export { default as HkPopover } from "./components/HkPopover";
export { default as HkPrice, type HkPriceReference } from "./components/HkPrice";
export { default as HkMenu } from "./components/HkMenu";
export { default as HkContextMenuProvider } from "./components/HkContextMenuProvider";
export { default as HkMenuPanel } from "./components/HkMenuPanel";
export { default as HkMenuActionItem } from "./components/HkMenuActionItem";
export { default as HkMenuIdentityItem } from "./components/HkMenuIdentityItem";
export { default as HkMenuSection } from "./components/HkMenuSection";
export { default as HkTagDotRow } from "./components/HkTagDotRow";
export { default as HkModelCard, type ModelCardTier } from "./components/HkModelCard";
export {
  default as HkRangeRibbon,
  normalizeHkRangeWindow,
  type RibbonLane,
  type RibbonSegment,
  type RibbonStatus,
  type RibbonTip,
  type RibbonTone,
} from "./components/HkRangeRibbon";
export { default as HkRowActions } from "./components/HkRowActions";
export { default as HkPopupSelect } from "./components/HkPopupSelect";
export { default as HkProgressBar } from "./components/HkProgressBar";
export { default as HkProgressDialog } from "./components/HkProgressDialog";
export { default as HkSerpentineUnlock } from "./components/HkSerpentineUnlock";
export { default as HkRadio } from "./components/HkRadio";
export { default as HkScrollContainer } from "./components/HkScrollContainer";
export { default as HkSearchInput } from "./components/HkSearchInput";
export { default as HkSplash } from "./components/HkSplash";
export { default as HkSelect } from "./components/HkSelect";
export { default as HkHeaderPicker, type HkPickerOption } from "./components/HkHeaderPicker";
export { default as HkSelectPanel } from "./components/HkSelectPanel";
export { default as HkSidebar } from "./components/HkSidebar";
export { default as HkSkeleton } from "./components/HkSkeleton";
export { default as HkSkeletonList } from "./components/HkSkeletonList";
export { default as HkSlider } from "./components/HkSlider";
export { default as HkTokenInput, compactTokenCount, type TokenUnit } from "./components/HkTokenInput";
export { default as HkSliderField } from "./components/HkSliderField";
export { default as HkSpinner } from "./components/HkSpinner";
export { default as HkSupplementInset } from "./components/HkSupplementInset";
export { default as HkSwitch } from "./components/HkSwitch";
export { default as HkTable, HkTableRowSpanField, type HkRowManageGate, type HkTableRow, type HkTableSection } from "./components/HkTable";
export { default as HkDataTable } from "./components/HkDataTable";
export type {
  HkDataColumnSummary,
  HkDataField,
  HkDataFieldType,
  HkDataFilter,
  HkDataRecord,
  HkDataRange,
  HkDataRelationConfig,
  HkDataSort,
  HkDataSummaryMode,
} from "./components/HkDataTable.ops";
export { default as HkTabs } from "./components/HkTabs";
export { default as HkTag } from "./components/HkTag";
export { default as HkTextarea } from "./components/HkTextarea";
export { default as HkTreeNode } from "./components/HkTreeNode";
// The legacy video card (VideoPlayer), mirrored from the Rust crate: the
// same bordered frame around a native `<video controls>`.
export { default as HkVideoPlayer } from "./components/HkVideoPlayer";
export { default as HkVirtualTree } from "./components/HkVirtualTree";
export { default as HkFileField } from "./components/HkFileField";
export { default as HkFileUpload } from "./components/HkFileUpload";
export { default as HkFileBrowserDialog } from "./components/HkFileBrowserDialog";
// The canonical file-picker surface (the dialog above is its
// compatibility export) plus the view/grid-size contract types.
export { default as HkFilePicker } from "./components/HkFilePicker";
export { default as HkFilePickerField } from "./components/HkFilePickerField";
export { default as HkToast } from "./components/HkToast";
export { default as HkPersistentToast, type PersistentToastTone } from "./components/HkPersistentToast";
export { default as HkPersistentToastGroup } from "./components/HkPersistentToastGroup";
export { default as HkTooltip } from "./components/HkTooltip";
export {
  type HkTooltipConfirmSlotProps,
  type HkTooltipSlotProps,
  type TooltipTrigger,
} from "./components/HkTooltip";
export { default as HkTree } from "./components/HkTree";
export { default as HkWindowedItem } from "./components/HkWindowedItem";
export { default as HkWaterfall } from "./components/HkWaterfall";
export { default as HkBlankCanvas } from "./components/HkBlankCanvas";
export { default as HkKanban } from "./components/HkKanban";
export { default as HkNodeCanvas } from "./components/HkNodeCanvas";
export { default as HkDateTimePicker } from "./components/HkDateTimePicker";
export { default as HkDatePicker } from "./components/HkDatePicker";
export { default as HkDateTimeField } from "./components/HkDateTimeField";
// The H- alias rides the HCard/HkCard family convention: consumers import
// either name, one component underneath.
export { default as HDateTimeField } from "./components/HkDateTimeField";
export { formatLocalDateTime, parseLocalDateTime } from "./components/localDateTime";
export type { LocalDateTimeParts } from "./components/localDateTime";
export { default as HkTimePicker } from "./components/HkTimePicker";
export { default as HkWeekdayPicker } from "./components/HkWeekdayPicker";
export { default as HkTimeZonePicker } from "./components/HkTimeZonePicker";
export { default as HkTimeline } from "./components/HkTimeline";
export { default as HkInkText } from "./components/HkInkText";
export { default as HkTitleBar } from "./components/HkTitleBar";
export { default as HkStepFlow } from "./components/HkStepFlow";
export { STEPFLOW_SWAP_EVENT } from "./components/HkStepFlow";
export { default as HkScrollPin } from "./components/HkScrollPin";
export {
  default as HkScreenIdentifyCard,
  type ScreenIdentifyPlacement,
} from "./components/HkScreenIdentifyCard";
export { default as HkScreenIdentifyHost } from "./components/HkScreenIdentifyHost";
export { default as HkMediaPlayer } from "./components/HkMediaPlayer";
export { default as HkMediaControlBar } from "./components/HkMediaControlBar";
export { default as HkMediaSlider } from "./components/HkMediaSlider";
export { default as HkMediaVisualizer } from "./components/HkMediaVisualizer";
export { default as HkImageViewer, type HkImageViewerOverlaySlotProps } from "./components/HkImageViewer";
export {
  annotationColorSwatch,
  default as HkImageAnnotator,
} from "./components/HkImageAnnotator";
export { default as HkImageMarkerLayer } from "./components/HkImageMarkerLayer";
export {
  annotationBadgeCenter,
  annotationBounds,
  annotationHandlePoints,
  annotationShapesEqual,
  ANNOTATION_COLOR_PRESETS,
  arrowHeadPolygon,
  clampNumber,
  cloneAnnotationShapes,
  createAnnotationShape,
  defaultAnnotationNumberRadius,
  DEFAULT_ANNOTATION_COLOR,
  DEFAULT_ANNOTATION_STROKE_WIDTH,
  moveAnnotationShape,
  nextAnnotationId,
  resizeAnnotationShape,
  shapeIsRenderable,
  type HkAnnotationColorPreset,
  type HkImageAnnotationArrow,
  type HkImageAnnotationBounds,
  type HkImageAnnotationEllipse,
  type HkImageAnnotationHandle,
  type HkImageAnnotationKind,
  type HkImageAnnotationPoint,
  type HkImageAnnotationRect,
  type HkImageAnnotationShape,
  type HkImageAnnotationTool,
} from "./components/imageAnnotationGeometry";
export {
  exportAnnotatedImage,
  renderAnnotatedImageCanvas,
  type HkAnnotatedImageOptions,
} from "./components/imageAnnotationExport";
export { default as HkZoomControls } from "./components/HkZoomControls";
export { default as HkZoomToolbar } from "./components/HkZoomToolbar";
export { default as HkMinimap } from "./components/HkMinimap";
export {
  default as HkBoard3D,
  BOARD3D_HELPERS_LAYER,
  BOARD3D_MAIN_LAYER,
} from "./components/HkBoard3D";
export { default as HkStarSystem } from "./components/HkStarSystem";
export { default as HStarSystem } from "./components/HkStarSystem";
export type {
  StarSystemBodyInput as HkStarSystemBodyInput,
  FleetBodySpec as HkStarSystemBodySpec,
} from "./scene3d/holographicFleetSpec";
export { default as HkMinimap3D } from "./components/HkMinimap3D";
export { default as HkTrendChart } from "./components/HkTrendChart";
export { default as HMetricCard, type MetricTone as HMetricTone } from "./components/HkMetricCard";
export { default as HkTreemap } from "./components/HkTreemap";
export { default as HkTreemapStage } from "./components/HkTreemapStage";
export { default as HkErrorBoundary } from "./components/HkErrorBoundary";
export { default as HkDraggableList } from "./components/HkDraggableList";
export { default as HkDeleteFact } from "./components/HkDeleteFact";
export { default as HkDeleteGateWindow } from "./components/HkDeleteGateWindow";
export { default as HkDraggableGrid } from "./components/HkDraggableGrid";
export { default as HkSelectionGrid } from "./components/HkSelectionGrid";
export { default as HkBrandMark } from "./components/HkBrandMark";
export { default as HkSelectionWaterfall } from "./components/HkSelectionWaterfall";
export { default as HkMasonry } from "./components/HkMasonry";
export { default as HkLogo } from "./components/HkLogo";
export { default as HkAuthSubmitButton } from "./components/HkAuthSubmitButton";
export { type HkDockBarAnchor as HkDockBarAnchor } from "./components/HkDockBar";
export { type HkDockBarSurface as HkDockBarSurface } from "./components/HkDockBar";
export { HkOtpInput as HkOtpInput } from "./components/HkOtpInput";
export { HkLocalizedInput as HkLocalizedInput } from "./components/HkLocalizedInput";
export { HkTagInput as HkTagInput } from "./components/HkTagInput";
export { default as HkTemplateField } from "./components/HkTemplateField";
export { default as HkTemplateText } from "./components/HkTemplateText";
export {
  formatTokenDisplay,
  parseTemplate,
  serializeTemplate,
  templateTokenIndex,
  type HkTemplateSegment,
  type HkTemplateTokenDef,
} from "./components/templateGrammar";
// The chip grammar lives beside the fill-template grammar it reuses; both
// are exported so hosts can reason about (and test) reference forms
// without mounting a renderer.
export {
  parseInlineChips,
  inlineChipDisplay,
  applyInlineChipsToBody,
  type HkInlineChipSegment,
  type HkInlineChipTokenSegment,
  type HkInlineChipRefSegment,
} from "./components/inlineChips";
export { HkErrorLanding as HkErrorLanding } from "./components/HkErrorLanding";
export { HkErrorReportingOverlay as HkErrorReportingOverlay } from "./errorReporting";
export { HkAdminShell as HkAdminShell } from "./components/HkAdminShell";
export { HkFaceShell as HkFaceShell } from "./components/HkFaceShell";
export type { HkFaceShellFooterSlot, HkFaceShellHeaderSlot, HkFaceShellSidebarSlot, HkFaceShellUserPanelSlot, HkFaceShellSlots } from "./components/HkFaceShell";
export { HkAdminHeader as HkAdminHeader } from "./components/HkAdminHeader";
export type { HkAdminHeaderAvatarModalSlot, HkAdminHeaderLocalePickerSlot, HkAdminHeaderSlots, HkAdminHeaderUserMenuExtraSlot, HkAdminHeaderUserMenuItemsSlot } from "./components/HkAdminHeader";
export { HkAvatarButton as HkAvatarButton } from "./components/HkAvatarButton";
export { HkNavSidebar as HkNavSidebar } from "./components/HkNavSidebar";
export { HkThemeToggle as HkThemeToggle } from "./components/HkThemeToggle";
export { HkThemePanelContent as HkThemePanelContent } from "./components/HkThemePanelContent";
export { HkSolarLocationSetting as HkSolarLocationSetting } from "./components/HkSolarLocationSetting";
export { HkSolarLocationEditor as HkSolarLocationEditor } from "./components/HkSolarLocationEditor";
export { HkDateTag as HkDateTag } from "./components/HkDateTag";
export { HkAuthCard as HkAuthCard } from "./components/HkAuthCard";
export { HkSignInCard as HkSignInCard } from "./components/HkSignInCard";
export { HkMfaVerifyCard as HkMfaVerifyCard } from "./components/HkMfaVerifyCard";
export { type HkMfaFactor as HkMfaFactor } from "./components/HkMfaVerifyCard";
// The step-up header derivation, for hosts that own the card frame and
// render the verify header themselves (HkMfaVerifyCard's `bare` mode):
// one derivation, so a host header can never drift from the card body's.
export {
  hkMfaVerifyTitle as hkMfaVerifyTitle,
  hkMfaVerifySubtitle as hkMfaVerifySubtitle,
  hkMfaFactorLabel as hkMfaFactorLabel,
  type HkMfaTranslate as HkMfaTranslate,
} from "./components/HkMfaVerifyCard";
export { HkAuthScreen as HkAuthScreen } from "./components/HkAuthScreen";
export { type HkAuthScreenComplianceEntry as HkAuthScreenComplianceEntry } from "./components/HkAuthScreen";
/** @deprecated renamed to HkAuthScreenComplianceEntry (#1826 follow-up) — kept for one release. */
export { type HkAuthScreenBeianEntry as HkAuthScreenBeianEntry } from "./components/HkAuthScreen";
export { HkCornerText as HkCornerText } from "./components/HkCornerText";
export { type HkCornerTextEntry as HkCornerTextEntry } from "./components/HkCornerText";
export { HkLoginFlow as HkLoginFlow } from "./components/HkLoginFlow";
export { type HkLoginChannel as HkLoginChannel } from "./components/HkLoginFlow";
export { type HkLoginCredentialsChannel as HkLoginCredentialsChannel } from "./components/HkLoginFlow";
export { type HkLoginSsoChannel as HkLoginSsoChannel } from "./components/HkLoginFlow";
export { type HkLoginSsoProvider as HkLoginSsoProvider } from "./components/HkLoginFlow";
export { HkAuthSsoButton as HkAuthSsoButton } from "./components/HkAuthSsoButton";
export { HkAuthChannelList as HkAuthChannelList } from "./components/HkAuthChannelList";
export { type HkAuthChannelListEntry as HkAuthChannelListEntry } from "./components/HkAuthChannelList";
export { HkAuthHandoff as HkAuthHandoff } from "./components/HkAuthHandoff";
export {
  type HkAuthHandoffAction as HkAuthHandoffAction,
  type HkAuthHandoffStatus as HkAuthHandoffStatus,
} from "./components/HkAuthHandoff";
// Login discovery adapter (pure functions): the login-policy wire document
// → HkLoginFlow channels, or "mount the hand-off screen instead" (relay).
export {
  hkIsSameOriginPath as hkIsSameOriginPath,
  hkLoginPlanFromDiscovery as hkLoginPlanFromDiscovery,
  hkRelayEntryHref as hkRelayEntryHref,
  type HkLoginDiscovery as HkLoginDiscovery,
  type HkLoginMethod as HkLoginMethod,
  type HkLoginMode as HkLoginMode,
  type HkLoginPlan as HkLoginPlan,
  type HkLoginPlanCopy as HkLoginPlanCopy,
} from "./components/loginDiscovery";
// The central identity provider's built-in row (name + mark): one name and
// one 16×16 icon for chest, 0721 and every later front end, applied only when
// the operator left the provider unnamed/uniconed. `hkCentralAuthName()` reads
// hikari's own locale context — the spelling that works for hosts whose i18n
// catalog does not merge the `hikari::` keys.
export {
  HK_CENTRAL_AUTH_NAME_EN as HK_CENTRAL_AUTH_NAME_EN,
  HK_CENTRAL_AUTH_NAME_KEY as HK_CENTRAL_AUTH_NAME_KEY,
  HK_CENTRAL_AUTH_PROVIDER_ID as HK_CENTRAL_AUTH_PROVIDER_ID,
  hkCentralAuthMarkSrc as hkCentralAuthMarkSrc,
  hkCentralAuthName as hkCentralAuthName,
  hkProviderLabelIsId as hkProviderLabelIsId,
} from "./components/loginProviders";
export { HkLocalePicker as HkLocalePicker } from "./components/HkLocalePicker";
export { HkAdminTablePage as HkAdminTablePage } from "./components/HkAdminTablePage";
// The roster+detail twin of the table page (2026-11-23): one standard
// two-pane surface for every host list that picks a row and shows it
// beside the list, instead of each host hand-rolling its own CSS grid.
export { HkMasterDetail as HkMasterDetail } from "./components/HkMasterDetail";
export type { HkMasterDetailSlots } from "./components/HkMasterDetail";
export { HkPageHeader as HkPageHeader } from "./components/HkPageHeader";
export { HkStatCard as HkStatCard } from "./components/HkStatCard";
export { statToneColor, type StatTone as StatTone, type StatVariant as StatVariant } from "./components/HkStatCard";
export { HkStatusPill as HkStatusPill } from "./components/HkStatusPill";
export { default as HkCornerBadge } from "./components/HkCornerBadge";
export { default as HkFilterBar } from "./components/HkFilterBar";
export { default as HkFilterPanel, sanitizeNumberInput, hkConditionMatches, hkFieldMatches } from "./components/HkFilterPanel";
export type { HkFilterOperator, HkFilterFieldDef, HkFilterCondition, HkFilterState } from "./components/HkFilterPanel";
export { default as HkFilterTrigger } from "./components/HkFilterTrigger";
export { default as HkSearchTrigger } from "./components/HkSearchTrigger";
export { HkInfiniteTail } from "./components/HkInfiniteTail";
export { useInfinitePages } from "./composables/useInfinitePages";
export type {
  HkPageQuery,
  HkPageResult,
  HkPageResultLike,
  InfinitePagesOptions,
  InfinitePagesHandle,
} from "./composables/useInfinitePages";
export { default as HkFilterChip } from "./components/HkFilterChip";
export { default as HkPillToggleGroup } from "./components/HkPillToggleGroup";
export type { HkPillToggleGroupOption, HkPillTone } from "./components/HkPillToggleGroup";
export { HkIconChip as HkIconChip } from "./components/HkIconChip";
export { HkIconChip as HIconChip } from "./components/HkIconChip";
export { HkCardList, HkListRow } from "./components/HkCardList";
export type { HkListRowAction, HkListRowActionsMode } from "./components/HkCardList";
export { HkCardList as HCardList, HkListRow as HListRow } from "./components/HkCardList";
export { HkSectionHeader, type SectionHeaderVariant } from "./components/HkSectionHeader";
export { HkSectionHeader as HSectionHeader } from "./components/HkSectionHeader";
export { HkSectionCard } from "./components/HkSectionCard";
export { HkSectionCard as HSectionCard } from "./components/HkSectionCard";
export { default as HFilterBar } from "./components/HkFilterBar";
export { HkShareBar as HkShareBar } from "./components/HkShareBar";
export { HkSecretRevealModal as HkSecretRevealModal } from "./components/HkSecretRevealModal";
export { HkCaptchaWidget as HkCaptchaWidget } from "./components/HkCaptchaWidget";
export { HkCaptchaModal as HkCaptchaModal } from "./components/HkCaptchaModal";
export { HkProtocolModal as HkProtocolModal } from "./components/HkProtocolModal";
export { HkAboutModal as HkAboutModal } from "./components/HkAboutModal";
export { HkAboutBody as HkAboutBody } from "./components/HkAboutModal";
export { HkLogWindow as HkLogWindow } from "./components/HkLogWindow";
export { HkSettingsBody as HkSettingsBody } from "./components/HkSettingsDialog";
export { HkSettingsDialog as HkSettingsDialog } from "./components/HkSettingsDialog";
export { HkSettingsGroup as HkSettingsGroup } from "./components/HkSettingsDialog";
export { HkSettingsSub as HkSettingsSub } from "./components/HkSettingsDialog";
export { HkSettingsHint as HkSettingsHint } from "./components/HkSettingsDialog";
export { HkCookieConsent as HkCookieConsent } from "./components/HkCookieConsent";
export { HkStatusBar as HkStatusBar, hkMergeVersionDisplay, hkParseIdentity } from "./components/HkStatusBar";
export type { HkVersionIdentity } from "./components/HkStatusBar";
export { HkCountdownDigit as HkCountdownDigit } from "./components/HkCountdownDigit";
export { HkCountdownNumber as HkCountdownNumber } from "./components/HkCountdownNumber";
export { HkConnectionStatus as HkConnectionStatus } from "./components/HkConnectionStatus";
export { HkJsonTree as HkJsonTree } from "./components/HkJsonTree";

// Canonical Hk* names for directly-exported types (2026-09-24
// unification follow-up). These types were defined with their H*
// names at the source and exported directly — not aliased from an Hk*
// identifier — so the canonical Hk* form is an alias export here.
export { type HAboutCredit as HkAboutCredit } from "./components/HkAboutModal";
export { type HAboutLink as HkAboutLink } from "./components/HkAboutModal";
export { type HAboutLinkFace as HkAboutLinkFace } from "./components/HkAboutModal";
export { type HAboutLinkIcon as HkAboutLinkIcon } from "./components/HkAboutModal";
export { type HAboutComponentVersion as HkAboutComponentVersion } from "./components/HkAboutModal";
export { type HCustomTheme as HkCustomTheme } from "./components/HkColorSchemeDialog";
export { OVERLAY_ROOT_SELECTOR, OVERLAY_Z, ensureOverlayRoot } from "./overlay/overlayRoot";
export {
  HUD_ROOT_SELECTOR,
  HUD_ROOT_DOCUMENT_Z,
  ensureHudRoot,
} from "./overlay/hudRoot";
export {
  TOP_ROOT_SELECTOR,
  TOP_ROOT_DOCUMENT_Z,
  ensureTopRoot,
} from "./overlay/topRoot";
export { HK_PAD_VAR, hkPadStyle, type HkPad } from "./runtime/containerPad";

// Window-chrome handoff (2026-10-28): the boot bar hikari's Vite plugin draws
// before the app bundle exists hands the window over on `hk:chrome-claim`.
// `claimWindowChrome` is for hosts that paint their OWN title bar instead of
// HkTitleBar/HkWindowControls (both claim automatically). A hand-drawn caption
// band must also claim the LAYER — hang the `.hk-chrome-band` class on the
// band element (styles/admin-tokens.scss) so open modal veils paint under it;
// a host whose wrappers trap the band in a lower stacking context drops
// `--hk-chrome-band-inset` instead, and the veil yields its top edge by
// geometry (components/HkModal.scss).
export {
  claimWindowChrome,
  resolveWindowApi,
  // THE read path for the maximized glyph: consumers (and hosts painting their
  // own caption) should watch through this instead of reading by hand — the
  // 2026-11-12 "square glyph on a maximized window" report was exactly a
  // hand-rolled read that lost the shell receiver.
  watchMaximizedState,
  CHROME_CLAIM_EVENT,
  CHROME_OWNER_ATTR,
  WINDOW_IPC,
  RESIZE_POLL_MS,
  RESIZE_FALLBACK_TICKS,
  // Caption-band contracts (2026-11-12): hosts bind their band's
  // data-tauri-drag-region to CHROME_BAND_DRAG_REGION ("deep" — the bare value
  // only matches the exact event target, so a band of wrappers never dragged or
  // double-click-maximized) and publish their band height under
  // CHROME_BAND_HEIGHT_VAR so hikari's pre-boot bar wears the same height as the
  // app's caption band instead of a thin default it then replaces.
  CHROME_BAND_DRAG_REGION,
  CHROME_BAND_HEIGHT_VAR,
  type WindowApiLike,
} from "./runtime/windowChrome";
// THE hyperlink coordination context (runtime/hyperlink.ts): every link
// activation — markdown anchors, About-dialog rows, host surfaces — goes
// through openHyperlink so the environment picks the destination (new tab
// on the web, the system browser in the native shell) and the webview
// itself never navigates. Hosts register resolve/open overrides once at
// bootstrap with provideHyperlinkCoordinator.
export {
  classifyHyperlink,
  openExternalHyperlink,
  openHyperlink,
  provideHyperlinkCoordinator,
  useHyperlinkCoordinator,
  type HyperlinkCoordinator,
  type HyperlinkInfo,
  type HyperlinkKind,
  type HyperlinkSource,
} from "./runtime/hyperlink";
// Pre-boot caption bar (`bootChromePlugin`) is NOT exported here. It ships from
// its own published subpath — `@celestia-island/hikari/plugins/boot-chrome` —
// resolved to a self-contained ESM module, and that is what a host imports in
// vite.config.ts:
//   1. this entry is what BROWSER bundles import; re-exporting the Node-side
//      plugin from it makes every consumer's build pull the module, and Vite
//      then emits `boot-chrome.js` as a duplicate 28.8 kB asset AND warns
//      "node:fs has been externalized for browser compatibility" (measured with
//      Vite 8; tree-shaking does not remove a statically-referenced asset), and
//   2. the `/plugins` barrel is TypeScript, which Node cannot load from inside
//      node_modules (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`) — the
//      dedicated subpath exists precisely to avoid that.

// ── Remote input (2026-11-15 remote-control direction) ────────────────
// The virtual-mouse / touch-gesture vocabulary for remote-control
// surfaces: the dial (HkRemoteInputDock), the rendered pointer
// (HkVirtualCursor), the state machine (useVirtualPointer), the touch
// grammar (useRemoteTouchGestures) and the fullscreen landscape lock
// (useOrientationLock).
export { default as HkRemoteInputDock, default as HRemoteInputDock } from "./components/HkRemoteInputDock";
export { default as HkVirtualCursor, default as HVirtualCursor } from "./components/HkVirtualCursor";
export type { VirtualCursorSize } from "./components/HkVirtualCursor";
export { default as HkVirtualKeyboard, default as HVirtualKeyboard } from "./components/HkVirtualKeyboard";
export type {
  VirtualKeyboardLayout,
  VirtualKeyboardPlatform,
} from "./components/HkVirtualKeyboard";
export { default as HkVirtualMousePad, default as HVirtualMousePad } from "./components/HkVirtualMousePad";
export type { HkVirtualMousePadButtonsSlot } from "./components/HkVirtualMousePad";
export {
  MASK_LEFT,
  MASK_MIDDLE,
  MASK_RIGHT,
  type HkRemoteDockItem,
  type RemoteButtonActions,
  type RemoteViewport,
  type VirtualPointerState,
} from "./components/remoteInputTypes";
export { useVirtualPointer } from "./composables/useVirtualPointer";
export type {
  VirtualPointerSinks,
  UseVirtualPointer,
} from "./composables/useVirtualPointer";
export { useRemoteTouchGestures } from "./composables/useRemoteTouchGestures";
export type { TouchGestureHandlers } from "./composables/useRemoteTouchGestures";
export { useVirtualPadGestures } from "./composables/useVirtualPadGestures";
export type {
  VirtualPadGestureOptions,
} from "./composables/useVirtualPadGestures";
export { useOrientationLock } from "./composables/useOrientationLock";
// Remote shortcut and action tiles (Vue-only): the shortcut chip bar
// above an on-screen keyboard and the action tile grid beside it.
export { default as HkShortcutBar, default as HShortcutBar } from "./components/HkShortcutBar";
export type { HkShortcutBarItem } from "./components/HkShortcutBar";
export { default as HkActionTileGrid, default as HActionTileGrid } from "./components/HkActionTileGrid";
export type { ActionTileGridColumns, ActionTileGridTone, HkActionTileItem } from "./components/HkActionTileGrid";

export {
  attachOverviewRuler,
  type OverviewRulerAxis,
  type OverviewRulerBand,
  type OverviewRulerCursorMode,
  type OverviewRulerHandle,
  type OverviewRulerOptions,
} from "./composables/useOverviewRuler";

// Site meta — the single upstream definition of host-injected site variables
// (GA measurement id boot tag, compliance/beian footer lines).
export {
  BEIAN_TAG_ID,
  GA_TAG_ID,
  isValidGaMeasurementId,
  readBeianLines,
  readGaMeasurementId,
  readSiteMeta,
  parseBeianLines,
} from "./siteMeta";
export type { SiteBeianLine, SiteMeta } from "./siteMeta";

// Surface wire contract — generated from the `hikari-surface` crate
// (`cargo test -p hikari-surface --lib --features ts export_bindings`), never
// hand-written. `SurfaceMessage` / `ComponentNode` are the types a model-free
// surface producer sends and a host renders; the `*NodeView` twins are the
// same nodes with the shared `id`/`children`/`action` tail factored out.
export type { SurfaceMessage } from "./generated/SurfaceMessage";
export type { SurfaceIcon } from "./generated/SurfaceIcon";
export type { SurfaceId } from "./generated/SurfaceId";
export type { PatchComponents } from "./generated/PatchComponents";
export type { PatchData } from "./generated/PatchData";
export type { ComponentNode } from "./generated/ComponentNode";
export type { ComponentNodeView } from "./generated/ComponentNodeView";
export type { ActionableNode } from "./generated/ActionableNode";
export type { NodeFields } from "./generated/NodeFields";
export type { CardNode } from "./generated/CardNode";
export type { CardNodeView } from "./generated/CardNodeView";
export type { RowNode } from "./generated/RowNode";
export type { RowNodeView } from "./generated/RowNodeView";
export type { ColumnNode } from "./generated/ColumnNode";
export type { ColumnNodeView } from "./generated/ColumnNodeView";
export type { StatCardNode } from "./generated/StatCardNode";
export type { StatCardNodeView } from "./generated/StatCardNodeView";
export type { TrendChartNode } from "./generated/TrendChartNode";
export type { TrendChartNodeView } from "./generated/TrendChartNodeView";
export type { TrendThresholds } from "./generated/TrendThresholds";
export type { ButtonNode } from "./generated/ButtonNode";
export type { ButtonNodeView } from "./generated/ButtonNodeView";
export type { TagNode } from "./generated/TagNode";
export type { TagNodeView } from "./generated/TagNodeView";
export type { DividerNode } from "./generated/DividerNode";
export type { DividerNodeView } from "./generated/DividerNodeView";
export type { EmptyStateNode } from "./generated/EmptyStateNode";
export type { EmptyStateNodeView } from "./generated/EmptyStateNodeView";
export type { EmptyStateFit } from "./generated/EmptyStateFit";
// The Vue component's fit is a superset of the Rust wire enum: `overlay`
// is a Vue-only shell variant (the Rust-rendered mirror cannot emit it).
export type { HkEmptyStateFit } from "./components/HkEmptyState";
// The list-page batch: table / filterBar / loadMore and the vocabulary they
// carry. Same generator, same directory — these are the props a list page
// needs and nothing else, so the renderers cannot invent a fourth opinion.
export type { TableNode } from "./generated/TableNode";
export type { TableNodeView } from "./generated/TableNodeView";
export type { TableColumn } from "./generated/TableColumn";
export type { TableRow } from "./generated/TableRow";
export type { TableSize } from "./generated/TableSize";
export type { TableRowActions } from "./generated/TableRowActions";
export type { SortDirection } from "./generated/SortDirection";
export type { ColumnAlign } from "./generated/ColumnAlign";
export type { ColumnSticky } from "./generated/ColumnSticky";
export type { FilterBarNode } from "./generated/FilterBarNode";
export type { FilterBarNodeView } from "./generated/FilterBarNodeView";
export type { FilterBarMode } from "./generated/FilterBarMode";
export type { LoadMoreNode } from "./generated/LoadMoreNode";
export type { LoadMoreNodeView } from "./generated/LoadMoreNodeView";
export type { LoadMoreState } from "./generated/LoadMoreState";
export type { PagerNode } from "./generated/PagerNode";
export type { PagerNodeView } from "./generated/PagerNodeView";
export type { PaginationSize } from "./generated/PaginationSize";
export type { TypedAction } from "./generated/TypedAction";
export type { FlexGap } from "./generated/FlexGap";
export type { Wrap } from "./generated/Wrap";
export type { Align } from "./generated/Align";
// Five generated names collide with types the components already own:
// ButtonVariant (HkButton.tsx:8), TagVariant (HkTag.tsx:8), StatTone
// (HkStatCard, re-exported at index.ts:1237), and TrendPen / TrendPoint
// (components/trendGeometry, re-exported at index.ts:310-311). Taking them
// under their generated names would be a TS2300 duplicate, so they ship with a
// `Surface` prefix — same values, one unambiguous owner.
export type { ButtonVariant as SurfaceButtonVariant } from "./generated/ButtonVariant";
export type { StatTone as SurfaceStatTone } from "./generated/StatTone";
export type { TagVariant as SurfaceTagVariant } from "./generated/TagVariant";
export type { TrendPen as SurfaceTrendPen } from "./generated/TrendPen";
export type { TrendPoint as SurfaceTrendPoint } from "./generated/TrendPoint";

// The host side of the revision handshake: a value, not a type — the one
// revision string a host compiles in and compares against each
// `openSurface`'s `catalogRevision`. Same generator, same directory; unlike
// the bindings it is not a ts-rs type, so it ships as a plain constant.
export { SURFACE_CATALOG_REVISION } from "./generated/CatalogRevision";

// ---------------------------------------------------------------------------
// The surface HOST — the renderer half of the `hikari-surface` contract.
// ---------------------------------------------------------------------------
// The wire types above are generated; these are hand-written and have to be
// reachable, because the whole point of the directory is that one renderer
// can serve every host. `package.json` maps `./surface` (and `./surface/*`) at the
// same directory, so both the root barrel and the subpath barrel expose the
// same objects; `surface.barrel.test.ts` pins that they do.
export { HkSurfaceHost, applyComponentPatch } from "./surface/HkSurfaceHost";
export type { SurfaceActionContext } from "./surface/HkSurfaceHost";
export {
  applyDataPatch,
  cloneValue,
  decodeSegment,
  pointerSegments,
  readPointer,
  removePointer,
  writePointer,
} from "./surface/dataRef";
