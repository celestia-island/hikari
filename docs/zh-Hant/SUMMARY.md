- [Hikari](./README.md)

# 指南
- [架構](./guides/ARCHITECTURE.md)
- [貢獻指南](./guides/CONTRIBUTING.md)
- [動畫系統](./guides/01-animation-system.md)
- [ClassesBuilder 系統](./guides/02-classesbuilder-system.md)
- [StyleStringBuilder 系統](./guides/03-stylestringbuilder-system.md)
- [遷移指南](./guides/07-migration-guide.md)
- [依賴風格](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [i18n 國際化](./guides/i18n.md)
- [靜態資源指南](./guides/static_assets_guide.md)

# 設計
- [總覽](./design/overview.md)
- [頁面骨架：動作區語法](./design/page-chrome.md)
- [停靠位置：pin 與 ride](./design/dock-placement.md)
- [通知中心：關閉語法](./design/notification-center.md)
- [檔案選擇器:全家族唯一瀏覽面](./design/file-picker.md)

# 上下文
- [總覽](./context/overview.md)
- [捲動：一個作用域，一個仲裁者](./context/scroll.md)
- [剪貼板:全家族唯一上下文](./context/clipboard.md)
- [軟導覽:全家族唯一路由上下文](./context/soft-navigation.md)
- [國際化：語言上下文](./context/i18n.md)
- [主題：文件上下文與字體](./context/theme.md)
- [輕提示與覆蓋層：回饋上下文](./context/toast-and-overlays.md)
- [幀匯流排與計時匯流排：共享排程器](./context/frame-bus.md)
- [超連結：全家族唯一協調器](./context/hyperlink.md)

# 系統
- [總覽](./system/overview.md)
- [動畫系統](./system/animation.md)
- [圖示系統](./system/icons.md)
- [調色板系統](./system/palette.md)
- [主題系統](./system/theme.md)

<!-- component-nav:start -->
# 基礎元件 {icon=component}
## 按鈕與動作 {icon=pointer}
- [按鈕](./components/button.md)
- [圖示按鈕](./components/icon-button.md)
- [圖示按鈕組](./components/icon-button-group.md)
- [懸浮操作按鈕](./components/fab.md)
- [虛線新增磚](./components/add-tile.md)
- [補充插槽](./components/supplement-inset.md)
- [認證提交按鈕](./components/auth-submit-button.md)
- [單點登入按鈕](./components/auth-sso-button.md)
- [懸停顯現動作簇](./components/hover-reveal-action.md)
- [頭像按鈕](./components/avatar-button.md)

## 文字輸入 {icon=text-cursor-input}
- [輸入框](./components/input.md)
- [多行文字框](./components/textarea.md)
- [搜尋輸入框](./components/search-input.md)
- [數字輸入框](./components/number-input.md)
- [電話輸入框](./components/phone-input.md)
- [驗證碼輸入框](./components/otp-input.md)
- [金額輸入框](./components/money-input.md)
- [Token 預算輸入](./components/token-input.md)
- [標籤輸入框](./components/tag-input.md)
- [模板欄位](./components/template-field.md)
- [模板文字](./components/template-text.md)
- [佔位跑馬燈](./components/placeholder-marquee.md)
- [密碼輸入表面](./components/password-surface.md)
- [數字步進器](./components/number-steppers.md)

## 選擇控制項 {icon=circle-check}
- [複選框](./components/checkbox.md)
- [單選按鈕](./components/radio.md)
- [開關](./components/switch.md)
- [滑桿](./components/slider.md)
- [下拉選擇](./components/select.md)
- [顏色選擇器](./components/color-picker.md)
- [藥丸切換組](./components/pill-toggle-group.md)

## 資料展示 {icon=eye}
- [頭像](./components/avatar.md)
- [徽標](./components/badge.md)
- [卡片](./components/card.md)
- [標籤](./components/tag.md)
- [標籤（Rust 版）](./components/tag-rust.md)
- [角標](./components/corner-badge.md)
- [圖示芯片](./components/icon-chip.md)
- [標籤點列](./components/tag-dot-row.md)
- [狀態藥丸](./components/status-pill.md)
- [狀態列](./components/status-row.md)
- [日期標籤](./components/date-tag.md)
- [速率標籤](./components/rate-tag.md)
- [倒數位](./components/countdown-digit.md)
- [倒數數字](./components/countdown-number.md)
- [滾動數字](./components/rolling-number.md)
- [價格](./components/price.md)
- [佔比條](./components/share-bar.md)
- [可複製徽標](./components/copy-badge.md)
- [二維碼](./components/qr-code.md)

## 文字與圖示 {icon=type}
- [圖示](./components/icon.md)
- [標誌](./components/logo.md)
- [標誌（Rust 版）](./components/logo-rust.md)
- [鍵盤按鍵](./components/kbd.md)
- [標籤文字](./components/label.md)
- [引用塊](./components/quote.md)
- [箭頭](./components/arrow.md)

## 回饋 {icon=info}
- [警告條](./components/alert.md)
- [進度條](./components/progress-bar.md)
- [進度環](./components/progress-ring.md)
- [載入轉圈](./components/spinner.md)
- [載入遮罩](./components/loading-veil.md)
- [骨架屏](./components/skeleton.md)
- [骨架清單](./components/skeleton-list.md)
- [空狀態](./components/empty-state.md)

# 複合元件 {icon=blocks}
## 捲動與版面 {icon=rows-3}
- [捲動容器](./components/scroll-container.md)
- [捲動釘住](./components/scroll-pin.md)
- [捲動進度停靠](./components/scroll-progress-dock.md)
- [邊緣光暈](./components/edge-glow.md)
- [分隔線](./components/divider.md)
- [區段卡片](./components/section-card.md)
- [區段頁首](./components/section-header.md)
- [停靠欄](./components/dock-bar.md)
- [瀑布流](./components/waterfall.md)
- [瀑布式排列](./components/masonry.md)

## 導覽 {icon=navigation}
- [麵包屑](./components/breadcrumb.md)
- [導航項](./components/nav-item.md)
- [導航側欄](./components/nav-sidebar.md)
- [側欄](./components/sidebar.md)
- [側欄軌道切換器](./components/sidebar-rail-toggle.md)
- [側欄軌道切換](./components/sidebar-rail-swap.md)
- [模態麵包屑](./components/modal-breadcrumb.md)
- [步驟流程](./components/step-flow.md)
- [時間線](./components/timeline.md)
- [麵包屑（Rust 版）](./components/breadcrumb-rust.md)
- [側欄（Rust 版）](./components/sidebar-rust.md)

## 選單與標籤頁 {icon=list}
- [標籤頁](./components/tabs.md)
- [標籤頁（Rust 版）](./components/tabs-rust.md)
- [選單](./components/menu.md)
- [選單（Rust 版）](./components/menu-rust.md)
- [菜單面板](./components/menu-panel.md)
- [選單動作項](./components/menu-action-item.md)
- [選單身份項](./components/menu-identity-item.md)
- [菜單分組](./components/menu-section.md)
- [自適應標籤組](./components/adaptive-tabs.md)
- [展開面板](./components/expansion-panel.md)

## 表格與清單 {icon=table}
- [表格](./components/table.md)
- [可編輯表格](./components/editable-table.md)
- [卡片列表](./components/card-list.md)
- [資料表](./components/data-table.md)
- [列表行](./components/list-row.md)
- [行操作](./components/row-actions.md)
- [載入更多](./components/load-more.md)
- [無限列表尾](./components/infinite-tail.md)
- [可拖拽列表](./components/draggable-list.md)
- [可拖拽網格](./components/draggable-grid.md)
- [視窗化項目](./components/windowed-item.md)
- [篩選列](./components/filter-bar.md)
- [篩選面板](./components/filter-panel.md)
- [分頁](./components/pagination.md)
- [篩選觸發器](./components/filter-trigger.md)
- [搜尋觸發器](./components/search-trigger.md)
- [篩選晶片](./components/filter-chip.md)
- [拖拽圖層](./components/drag-layer.md)

## 樹狀 {icon=list-tree}
- [樹](./components/tree.md)
- [JSON 樹](./components/json-tree.md)
- [樹節點](./components/tree-node.md)
- [折疊面板](./components/collapse.md)
- [虛擬樹](./components/virtual-tree.md)
- [拖拽排序樹](./components/drag-drop-tree.md)

## 檔案與複合欄位 {icon=file-input}
- [檔案欄位](./components/file-field.md)
- [檔案路徑欄位](./components/file-picker-field.md)
- [檔案瀏覽對話框](./components/file-browser-dialog.md)
- [檔案上傳](./components/file-upload.md)
- [滑桿欄位](./components/slider-field.md)
- [多語言輸入框](./components/localized-input.md)
- [圖片預覽](./components/image-preview.md)
- [附件列](./components/attachment-strip.md)
- [日期時間欄位](./components/date-time-field.md)

## 對話框與抽屜 {icon=panel-top-open}
- [對話框](./components/modal.md)
- [自適應對話框](./components/adaptive-dialog.md)
- [確認對話框](./components/confirm-dialog.md)
- [抽屜](./components/drawer.md)
- [進度對話框](./components/progress-dialog.md)
- [消息框](./components/message-box.md)
- [圖片燈箱](./components/image-lightbox.md)
- [協議對話框](./components/protocol-modal.md)
- [關鍵字搜尋對話框](./components/keyword-search-modal.md)
- [密鑰顯示對話框](./components/secret-reveal-modal.md)

## 浮層與輕提示 {icon=message-square}
- [氣泡](./components/popover.md)
- [提示](./components/tooltip.md)
- [右鍵選單宿主](./components/context-menu-provider.md)
- [浮動層](./components/floating-layer.md)
- [環境標註層](./components/ambient-layer.md)
- [下拉表面](./components/select-panel.md)
- [彈出選擇器](./components/popup-select.md)
- [輕提示](./components/toast.md)
- [阻塞提示](./components/blocking-toast.md)
- [常駐提示](./components/persistent-toast.md)
- [常駐提示組](./components/persistent-toast-group.md)
- [觸控提示條](./components/touch-hint-bar.md)
- [傳送門宿主](./components/portal-provider.md)

## 動效與過渡 {icon=sparkles}
- [交叉淡入](./components/crossfade.md)
- [定向切換](./components/directional-swap.md)
- [過渡容器](./components/transition-container.md)
- [列表過渡](./components/list-transition.md)
- [相位過渡](./components/phase-transition.md)
- [面板保持器](./components/pane-holder.md)
- [光暈](./components/glow.md)

# 業務元件 {icon=briefcase}
## 驗證與身分 {icon=shield-check}
- [認證卡片](./components/auth-card.md)
- [認證畫面](./components/auth-screen.md)
- [認證交接](./components/auth-handoff.md)
- [驗證碼小工具](./components/captcha-widget.md)
- [驗證碼對話框](./components/captcha-modal.md)

## 登入流程 {icon=log-in}
- [登入流程](./components/login-flow.md)
- [登入卡片](./components/sign-in-card.md)
- [多因素驗證卡片](./components/mfa-verify-card.md)
- [登入渠道列表](./components/auth-channel-list.md)
- [登入模式](./components/login-modes.md)

## 狀態與回饋 {icon=bell-ring}
- [錯誤邊界](./components/error-boundary.md)
- [錯誤落地頁](./components/error-landing.md)
- [錯誤上報覆蓋層](./components/error-reporting-overlay.md)
- [通知鈴鐺](./components/notification-bell.md)
- [緊急警告](./components/emergency-alert.md)
- [緊急警告稍後處理托盤](./components/emergency-snooze-tray.md)
- [連接狀態](./components/connection-status.md)

## 刪除確認窗 {icon=trash}
- [刪除確認窗](./components/delete-gate-window.md)
- [刪除關鍵事實](./components/delete-fact.md)
- [蛇形解鎖](./components/serpentine-unlock.md)

## 畫布與視覺化 {icon=layout-dashboard}
- [畫板](./components/board.md)
- [空白畫布](./components/blank-canvas.md)
- [節點畫布](./components/node-canvas.md)
- [看板](./components/kanban.md)
- [畫布](./components/canvas.md)
- [輪播](./components/carousel.md)
- [柱狀圖](./components/bar-chart.md)
- [環形圖](./components/donut-chart.md)
- [趨勢圖](./components/trend-chart.md)
- [日曆熱力圖](./components/calendar-heatmap.md)
- [儀表環](./components/gauge-ring.md)
- [用量流向](./components/usage-flow.md)
- [區段緞帶](./components/range-ribbon.md)
- [向量場](./components/vector-field.md)
- [矩形樹圖](./components/treemap.md)
- [矩形樹圖舞台](./components/treemap-stage.md)

## 三維畫板 {icon=boxes}
- [三維畫板](./components/board-3d.md)
- [三維小地圖](./components/minimap-3d.md)
- [星系場景](./components/star-system.md)

## 媒體與查看器 {icon=clapperboard}
- [音訊播放器](./components/audio-player.md)
- [影片播放器](./components/video-player.md)
- [縮放工具列](./components/zoom-toolbar.md)
- [縮放控制項](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## 媒體播放器 {icon=play}
- [媒體播放器](./components/media-player.md)
- [媒體控制列](./components/media-control-bar.md)
- [媒體滑塊](./components/media-slider.md)
- [媒體可視化](./components/media-visualizer.md)

## 圖片查看器 {icon=scan-eye}
- [圖片查看器](./components/image-viewer.md)
- [小地圖](./components/minimap.md)

## 文件與程式碼 {icon=file-code}
- [終端機](./components/terminal.md)
- [差異查看器](./components/diff-viewer.md)
- [代碼高亮](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## Markdown 編輯器 {icon=file-pen}
- [Markdown 編輯器](./components/markdown-editor.md)
- [Markdown 渲染器](./components/markdown-renderer.md)
- [Mermaid 圖表](./components/mermaid-diagram.md)
- [富文本編輯器](./components/rich-text-editor.md)
- [Markdown 編輯器（Rust 版）](./components/markdown-editor-rust.md)

## 視窗與桌面 {icon=app-window}
- [角標文字](./components/corner-text.md)
- [遠端輸入撥號盤](./components/remote-input-dock.md)
- [快速鍵列](./components/shortcut-bar.md)
- [虛擬游標](./components/virtual-cursor.md)
- [動作磁貼網格](./components/action-tile-grid.md)
- [虛擬鍵盤](./components/virtual-keyboard.md)
- [虛擬滑鼠觸控板](./components/virtual-mouse-pad.md)
- [主題裝飾](./components/theme-decor.md)
- [壁紙背景](./components/wallpaper-backdrop.md)
- [標題列](./components/title-bar.md)
- [視窗控制](./components/window-controls.md)
- [日誌視窗](./components/log-window.md)
- [除錯浮窗](./components/debug-float.md)

## 主題切換 {icon=palette}
- [主題切換](./components/theme-toggle.md)
- [主題面板內容](./components/theme-panel-content.md)
- [配色方案對話框](./components/color-scheme-dialog.md)
- [配色方案編輯器](./components/color-scheme-editor.md)
- [日光位置設定](./components/solar-location-setting.md)
- [日光位置編輯器](./components/solar-location-editor.md)

## 螢幕識別宿主 {icon=scan-line}
- [螢幕識別宿主](./components/screen-identify.md)
- [螢幕識別卡片](./components/screen-identify-card.md)

## 頁面骨架 {icon=layout-template}
- [後台表格頁](./components/admin-table-page.md)
- [主從視圖](./components/master-detail.md)
- [頁頭](./components/page-header.md)
- [統計卡](./components/stat-card.md)
- [動作列](./components/action-bar.md)

## 管理外殼 {icon=layout-panel-left}
- [管理外殼](./components/admin-shell.md)
- [面部外殼](./components/face-shell.md)
- [管理頁頭](./components/admin-header.md)
- [狀態列](./components/status-bar.md)

## 引導與系統面 {icon=compass}
- [Cookie 同意](./components/cookie-consent.md)
- [模型卡片](./components/model-card.md)
- [步驟指南](./components/step-guide.md)
- [使用指南](./components/user-guide.md)
- [開場屏](./components/splash.md)

## 關於對話框 {icon=info}
- [關於對話框](./components/about-modal.md)
- [關於內容](./components/about-body.md)

## 設定對話框 {icon=settings}
- [設定對話框](./components/settings-dialog.md)
- [設定內容體](./components/settings-body.md)
- [設定組](./components/settings-group.md)
- [設定子區塊](./components/settings-sub.md)
- [設定提示](./components/settings-hint.md)

<!-- component-nav:end -->
