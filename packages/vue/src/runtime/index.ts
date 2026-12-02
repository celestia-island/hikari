export { credentialAutocomplete } from "./credentialAutofill";
export {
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
} from "./notificationCenter";
export * from "./animationBus";
export * from "./cronBus";
export * from "./intervalBus";
export * from "./pageLifecycle";
export * from "./mobileViewport";
export {
  installHkTooltipBridge,
  type HkTooltipBridgeOptions,
} from "./tooltipBridge";
// The touch half of the tooltip story: the top-docked long-press
// hint bar (bridge installer, bare presenter, component arm hook).
export {
  installHkTouchHintBridge,
  showHkTouchHintBar,
  armTouchHint,
  type HkTouchHintOptions,
  type HkTouchHintArmOptions,
} from "./touchHint";
export {
  installHkImageFallback,
  type HkImageFallbackOptions,
} from "./imageFallback";
export {
  installHkTapHighlight,
  type HkTapHighlightOptions,
  type HkTapHighlightColor,
} from "./tapHighlight";
export {
  tooltipPositionStyle,
  applyTooltipPosition,
  resolveTooltipFlip,
  snapToPixelGrid,
  TOOLTIP_GAP_PX,
  type TooltipPlacement,
} from "./tooltipPosition";
export {
  configurePopupInsets,
  popupInsets,
  popupViewportRect,
  POPUP_INSET_VARS,
  type PopupInsets,
  type PopupViewportOptions,
  type ResolvedPopupInsets,
  type PopupViewportRect,
} from "./popupBounds";
export {
  viewportGutterPx,
  clampWithGutter,
  VIEWPORT_GUTTER_VAR,
  MOBILE_GUTTER_PX,
  DESKTOP_GUTTER_PX,
  GUTTER_MOBILE_MAX_WIDTH,
} from "./viewportGutter";
// The cumulative CSS-zoom factor between a body-teleported element and
// the viewport root (runtime/cssZoom.ts). Hosts that measure anchors
// with gBCR and write fixed px themselves — a horizontal HkDraggableList
// port especially — need the same ghost-math division the components run
// internally; until this re-export existed the factor had to be copied
// verbatim into consumers.
export { ancestorZoom } from "./cssZoom";
export {
  displayWidthUnits,
  glyphWidthUnits,
  clampToDisplayWidth,
  ELLIPSIS,
} from "./displayWidth";
export {
  sanitizeHistoryUrl,
  installHistorySafetyNet,
  type HistorySafetyNetOptions,
  type HistoryCoercion,
} from "./historySafetyNet";
export {
  createPoisonedLocationGuard,
  installNavigationSafetyNet,
  type NavigationSafetyNetOptions,
  type GuardRouter,
  type GuardRoute,
} from "./navigationGuard";
export { createAuthGuard, type AuthGuardOptions } from "./createAuthGuard";
export {
  createBackGuard,
  BACK_GUARD_MARKER,
  BACK_GUARD_DEPTH,
  type BackGuard,
  type BackGuardOptions,
} from "./backStack";
// The family's ONE soft-navigation context (client-side MPA router):
// interception gate, fetch/parse, View-Transition-ordered commit, and the
// full-navigation fallback ladder — hosts wire unmount/rerun, not their
// own fetch/swap sequence.
export {
  installSoftNavigation,
  navigateTo,
  defaultApplyMeta,
  defaultSelect,
  type SoftNavigationHost,
  type SoftNavigationSwap,
  type SoftNavigationOptions,
} from "./softNavigation";
export { useMediaQuery, releaseMediaQuery } from "./useMediaQuery";
export { useOverlay, closeAll, isOverlayOpen, type OverlayHandle, type UseOverlayOptions } from "./useOverlay";
export {
  hasLiveWindow,
  isWindowEntry,
  topWindowZ,
  usePopupManager,
  POPUP_Z_BANDS,
  POPUP_Z_STEP,
  type PopupHandle,
  type PopupKind,
} from "./usePopupManager";
export { useToast, TOAST_DURATION, type ToastAction, type ToastItem, type ToastMessage, type ToastType } from "./useToast";
export { useConfirm } from "./useConfirm";
export { useBlockingToast, showBlockingToast, resolveBlockingToast, clearBlockingToasts, type BlockingToastItem, type BlockingToastOptions, type BlockingToastVariant } from "./useBlockingToast";
export { useEmergencyAlert, raiseEmergencyAlert, clearEmergencyAlert, snoozeEmergencyAlert, unsnoozeEmergencyAlert, resetEmergencyAlerts, emergencySeverityRank, type EmergencyAlertItem, type EmergencyAlertOptions, type EmergencyAction, type EmergencySeverity } from "./useEmergencyAlert";
export {
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  SCREEN_IDENTIFY_DEFAULT_MS,
  SCREEN_IDENTIFY_TICK_MS,
  type ScreenIdentifyRequest,
  type ScreenIdentifyContext,
} from "./useScreenIdentify";
export { useBreakpoint } from "./useBreakpoint";
export { useClipboard, useClipboardWithToast } from "./useClipboard";
export {
  configureClipboardHub,
  clipboardHubConfig,
  getClipboardHub,
  writeClipboardText,
  type ClipboardCopyOptions,
  type ClipboardEntry,
  type ClipboardHub,
  type ClipboardHubConfig,
} from "./clipboardHub";
export { provideScrollWindow, useScrollWindow, type ScrollWindowContext } from "../composables/useScrollWindow";
export { useReportedTransition, type ReportedTransition, type ReportedTransitionTrack } from "../composables/useReportedTransition";
export { showProgressDialog, useProgressDialog, type ProgressDialogHandle, type ProgressDialogState } from "../composables/useProgressDialog";
export { useSafeArea, type SafeAreaInsets } from "../composables/useSafeArea";
export {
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
} from "./registry";
export {
  HK_PAD_VAR,
  hkPadStyle,
  type HkPad,
} from "./containerPad";
export {
  claimWindowChrome,
  resolveWindowApi,
  watchMaximizedState,
  CHROME_CLAIM_EVENT,
  CHROME_OWNER_ATTR,
  WINDOW_IPC,
  RESIZE_POLL_MS,
  RESIZE_FALLBACK_TICKS,
  // The caption-band contracts (2026-11-12): hosts bind their band's drag
  // region to this value and publish their band height under this var, so the
  // "deep" semantics and the boot-strip height agreement live upstream instead
  // of being re-spelled by every host.
  CHROME_BAND_DRAG_REGION,
  CHROME_BAND_HEIGHT_VAR,
  type WindowApiLike,
} from "./windowChrome";
export {
  ackCloseRequest,
  useCloseRequest,
  CLOSE_ACK_COMMAND,
  CLOSE_REQUEST_EVENT,
  DEFAULT_FORCE_CLOSE_AFTER_MS,
} from "./closeGuard";
