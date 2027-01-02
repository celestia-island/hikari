- [Hikari](./README.md)

# 指南
- [架构](./guides/ARCHITECTURE.md)
- [贡献指南](./guides/CONTRIBUTING.md)
- [动画系统](./guides/01-animation-system.md)
- [ClassesBuilder 系统](./guides/02-classesbuilder-system.md)
- [StyleStringBuilder 系统](./guides/03-stylestringbuilder-system.md)
- [迁移指南](./guides/07-migration-guide.md)
- [依赖样式](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [静态资源指南](./guides/static_assets_guide.md)
- [Markdown 编辑器：视图契约](./guides/markdown-editor.md)

# 设计
- [概览](./design/overview.md)
- [页面骨架：动作区语法](./design/page-chrome.md)
- [停靠位：pin 与 ride](./design/dock-placement.md)
- [通知中心：关闭语法](./design/notification-center.md)
- [文件选择器:全家族唯一浏览面](./design/file-picker.md)

# 上下文
- [概览](./context/overview.md)
- [滚动：一个作用域，一个仲裁者](./context/scroll.md)
- [剪贴板:全家族唯一上下文](./context/clipboard.md)
- [软导航:全家族唯一路由上下文](./context/soft-navigation.md)
- [国际化：语言上下文](./context/i18n.md)
- [主题：文档上下文与字体](./context/theme.md)
- [提示与弹层：反馈上下文](./context/toast-and-overlays.md)
- [帧总线与计时总线：共享调度器](./context/frame-bus.md)
- [超链接：全家族唯一协调器](./context/hyperlink.md)

# 系统
- [概览](./system/overview.md)
- [动画](./system/animation.md)
- [图标](./system/icons.md)
- [调色板](./system/palette.md)
- [主题](./system/theme.md)

<!-- component-nav:start -->
# 基础组件 {icon=component}
## 按钮与动作 {icon=pointer}
- [按钮](./components/button.md)
- [图标按钮](./components/icon-button.md)
- [图标按钮组](./components/icon-button-group.md)
- [悬浮操作按钮](./components/fab.md)
- [虚线添加块](./components/add-tile.md)
- [按钮补充插槽](./components/supplement-inset.md)
- [认证提交按钮](./components/auth-submit-button.md)
- [单点登录按钮](./components/auth-sso-button.md)
- [悬浮显现动作簇](./components/hover-reveal-action.md)
- [头像按钮](./components/avatar-button.md)

## 文本输入 {icon=text-cursor-input}
- [输入框](./components/input.md)
- [多行文本框](./components/textarea.md)
- [搜索框](./components/search-input.md)
- [数字输入框](./components/number-input.md)
- [电话输入框](./components/phone-input.md)
- [验证码输入框](./components/otp-input.md)
- [金额输入框](./components/money-input.md)
- [Token 计数输入框](./components/token-input.md)
- [标签输入框](./components/tag-input.md)
- [模板字段](./components/template-field.md)
- [模板文本](./components/template-text.md)
- [占位跑马灯](./components/placeholder-marquee.md)
- [密码表面](./components/password-surface.md)
- [数字步进器](./components/number-steppers.md)

## 选择控件 {icon=circle-check}
- [复选框](./components/checkbox.md)
- [单选按钮](./components/radio.md)
- [开关](./components/switch.md)
- [滑块](./components/slider.md)
- [下拉选择](./components/select.md)
- [颜色选择器](./components/color-picker.md)
- [药丸切换组](./components/pill-toggle-group.md)

## 数据展示 {icon=eye}
- [头像](./components/avatar.md)
- [徽标](./components/badge.md)
- [卡片](./components/card.md)
- [标签](./components/tag.md)
- [标签（Rust 版）](./components/tag-rust.md)
- [角标](./components/corner-badge.md)
- [图标芯片](./components/icon-chip.md)
- [标签圆点行](./components/tag-dot-row.md)
- [状态胶囊](./components/status-pill.md)
- [状态行](./components/status-row.md)
- [日期标签](./components/date-tag.md)
- [速率标签](./components/rate-tag.md)
- [倒计时位](./components/countdown-digit.md)
- [倒计时数字](./components/countdown-number.md)
- [滚动数字](./components/rolling-number.md)
- [价格](./components/price.md)
- [占比条](./components/share-bar.md)
- [可复制徽标](./components/copy-badge.md)
- [二维码](./components/qr-code.md)

## 文本与图标 {icon=type}
- [图标](./components/icon.md)
- [标志](./components/logo.md)
- [标志（Rust 版）](./components/logo-rust.md)
- [键盘按键](./components/kbd.md)
- [标签文本](./components/label.md)
- [引用块](./components/quote.md)
- [箭头](./components/arrow.md)

## 反馈 {icon=info}
- [警告条](./components/alert.md)
- [进度条](./components/progress-bar.md)
- [进度环](./components/progress-ring.md)
- [加载指示](./components/spinner.md)
- [加载遮罩](./components/loading-veil.md)
- [骨架屏](./components/skeleton.md)
- [骨架列表](./components/skeleton-list.md)
- [空状态](./components/empty-state.md)

# 复合组件 {icon=blocks}
## 滚动与布局 {icon=rows-3}
- [滚动容器](./components/scroll-container.md)
- [滚动吸附](./components/scroll-pin.md)
- [滚动进度停靠](./components/scroll-progress-dock.md)
- [边缘光晕](./components/edge-glow.md)
- [分隔线](./components/divider.md)
- [分区卡片](./components/section-card.md)
- [分区页头](./components/section-header.md)
- [停靠栏](./components/dock-bar.md)
- [瀑布流](./components/waterfall.md)
- [瀑布式排列](./components/masonry.md)

## 导航 {icon=navigation}
- [面包屑](./components/breadcrumb.md)
- [导航项](./components/nav-item.md)
- [导航侧栏](./components/nav-sidebar.md)
- [侧边栏](./components/sidebar.md)
- [侧栏轨道开关](./components/sidebar-rail-toggle.md)
- [侧栏轨道切换](./components/sidebar-rail-swap.md)
- [模态面包屑](./components/modal-breadcrumb.md)
- [步骤流](./components/step-flow.md)
- [时间线](./components/timeline.md)
- [面包屑（Rust 版）](./components/breadcrumb-rust.md)
- [侧边栏（Rust 版）](./components/sidebar-rust.md)

## 菜单与标签页 {icon=list}
- [标签页](./components/tabs.md)
- [标签页（Rust 版）](./components/tabs-rust.md)
- [菜单](./components/menu.md)
- [菜单（Rust 版）](./components/menu-rust.md)
- [菜单面板](./components/menu-panel.md)
- [菜单动作项](./components/menu-action-item.md)
- [菜单身份项](./components/menu-identity-item.md)
- [菜单分组](./components/menu-section.md)
- [自适应标签组](./components/adaptive-tabs.md)
- [展开面板](./components/expansion-panel.md)

## 表格与列表 {icon=table}
- [表格](./components/table.md)
- [可编辑表格](./components/editable-table.md)
- [卡片列表](./components/card-list.md)
- [数据表](./components/data-table.md)
- [列表行](./components/list-row.md)
- [行操作](./components/row-actions.md)
- [加载更多](./components/load-more.md)
- [无限列表尾](./components/infinite-tail.md)
- [可拖拽列表](./components/draggable-list.md)
- [可拖拽网格](./components/draggable-grid.md)
- [窗口化列表项](./components/windowed-item.md)
- [筛选栏](./components/filter-bar.md)
- [筛选面板](./components/filter-panel.md)
- [分页](./components/pagination.md)
- [筛选触发器](./components/filter-trigger.md)
- [搜索触发器](./components/search-trigger.md)
- [筛选芯片](./components/filter-chip.md)
- [拖拽图层](./components/drag-layer.md)

## 树形 {icon=list-tree}
- [树形](./components/tree.md)
- [JSON 树](./components/json-tree.md)
- [树节点](./components/tree-node.md)
- [折叠面板](./components/collapse.md)
- [虚拟树](./components/virtual-tree.md)
- [拖拽排序树](./components/drag-drop-tree.md)

## 文件与复合字段 {icon=file-input}
- [文件字段](./components/file-field.md)
- [文件路径字段](./components/file-picker-field.md)
- [文件浏览对话框](./components/file-browser-dialog.md)
- [文件上传](./components/file-upload.md)
- [滑块字段](./components/slider-field.md)
- [多语言输入框](./components/localized-input.md)
- [图片预览](./components/image-preview.md)
- [附件条](./components/attachment-strip.md)
- [日期时间字段](./components/date-time-field.md)

## 对话框与抽屉 {icon=panel-top-open}
- [对话框](./components/modal.md)
- [自适应对话框](./components/adaptive-dialog.md)
- [确认对话框](./components/confirm-dialog.md)
- [抽屉](./components/drawer.md)
- [进度对话框](./components/progress-dialog.md)
- [消息框](./components/message-box.md)
- [图片灯箱](./components/image-lightbox.md)
- [协议对话框](./components/protocol-modal.md)
- [关键字搜索对话框](./components/keyword-search-modal.md)
- [密钥揭示对话框](./components/secret-reveal-modal.md)

## 浮层与轻提示 {icon=message-square}
- [气泡](./components/popover.md)
- [文字提示](./components/tooltip.md)
- [右键菜单宿主](./components/context-menu-provider.md)
- [浮动层](./components/floating-layer.md)
- [环境标注层](./components/ambient-layer.md)
- [下拉面板](./components/select-panel.md)
- [弹出选择器](./components/popup-select.md)
- [轻提示](./components/toast.md)
- [阻塞提示](./components/blocking-toast.md)
- [常驻提示](./components/persistent-toast.md)
- [常驻提示组](./components/persistent-toast-group.md)
- [触摸提示条](./components/touch-hint-bar.md)
- [传送门宿主](./components/portal-provider.md)

## 动效与过渡 {icon=sparkles}
- [交叉淡入](./components/crossfade.md)
- [定向切换](./components/directional-swap.md)
- [过渡容器](./components/transition-container.md)
- [列表过渡](./components/list-transition.md)
- [相位过渡](./components/phase-transition.md)
- [面板保持器](./components/pane-holder.md)
- [光晕](./components/glow.md)

# 业务组件 {icon=briefcase}
## 认证与身份 {icon=shield-check}
- [认证卡片](./components/auth-card.md)
- [认证屏幕](./components/auth-screen.md)
- [认证交接](./components/auth-handoff.md)
- [验证码组件](./components/captcha-widget.md)
- [验证码对话框](./components/captcha-modal.md)

## 登录流程 {icon=log-in}
- [登录流程](./components/login-flow.md)
- [登录卡片](./components/sign-in-card.md)
- [多因素验证卡片](./components/mfa-verify-card.md)
- [登录渠道列表](./components/auth-channel-list.md)
- [登录模式](./components/login-modes.md)

## 状态与反馈 {icon=bell-ring}
- [错误边界](./components/error-boundary.md)
- [错误落地页](./components/error-landing.md)
- [错误上报覆盖层](./components/error-reporting-overlay.md)
- [通知铃铛](./components/notification-bell.md)
- [紧急告警](./components/emergency-alert.md)
- [紧急告警稍后处理托盘](./components/emergency-snooze-tray.md)
- [连接状态](./components/connection-status.md)

## 删除确认窗 {icon=trash}
- [删除确认窗](./components/delete-gate-window.md)
- [删除关键事实](./components/delete-fact.md)
- [蛇形解锁](./components/serpentine-unlock.md)

## 画布与可视化 {icon=layout-dashboard}
- [画板](./components/board.md)
- [空白画布](./components/blank-canvas.md)
- [节点画布](./components/node-canvas.md)
- [看板](./components/kanban.md)
- [画布](./components/canvas.md)
- [轮播](./components/carousel.md)
- [柱状图](./components/bar-chart.md)
- [环形图](./components/donut-chart.md)
- [趋势图](./components/trend-chart.md)
- [日历热力图](./components/calendar-heatmap.md)
- [仪表环](./components/gauge-ring.md)
- [用量分布](./components/usage-flow.md)
- [区段缎带](./components/range-ribbon.md)
- [向量场](./components/vector-field.md)
- [矩形树图](./components/treemap.md)
- [矩形树图舞台](./components/treemap-stage.md)

## 三维画板 {icon=boxes}
- [三维画板](./components/board-3d.md)
- [三维小地图](./components/minimap-3d.md)
- [星系](./components/star-system.md)

## 媒体与查看器 {icon=clapperboard}
- [音频播放器](./components/audio-player.md)
- [视频播放器](./components/video-player.md)
- [缩放工具栏](./components/zoom-toolbar.md)
- [缩放控件](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## 媒体播放器 {icon=play}
- [媒体播放器](./components/media-player.md)
- [媒体控制栏](./components/media-control-bar.md)
- [媒体滑块](./components/media-slider.md)
- [媒体可视化](./components/media-visualizer.md)

## 图片查看器 {icon=scan-eye}
- [图片查看器](./components/image-viewer.md)
- [小地图](./components/minimap.md)

## 文档与代码 {icon=file-code}
- [终端](./components/terminal.md)
- [差异查看器](./components/diff-viewer.md)
- [代码高亮](./components/code-highlight.md)
- [代码编辑器](./components/code-editor.md)

## Markdown 编辑器 {icon=file-pen}
- [Markdown 编辑器](./components/markdown-editor.md)
- [Markdown 渲染器](./components/markdown-renderer.md)
- [Mermaid 图表](./components/mermaid-diagram.md)
- [富文本编辑器](./components/rich-text-editor.md)
- [Markdown 编辑器（Rust 版）](./components/markdown-editor-rust.md)

## 窗口与桌面 {icon=app-window}
- [角标文本](./components/corner-text.md)
- [远程输入拨号盘](./components/remote-input-dock.md)
- [快捷键栏](./components/shortcut-bar.md)
- [虚拟光标](./components/virtual-cursor.md)
- [动作磁贴网格](./components/action-tile-grid.md)
- [虚拟键盘](./components/virtual-keyboard.md)
- [虚拟鼠标触控板](./components/virtual-mouse-pad.md)
- [主题装饰](./components/theme-decor.md)
- [壁纸背景](./components/wallpaper-backdrop.md)
- [标题栏](./components/title-bar.md)
- [窗口控制](./components/window-controls.md)
- [日志窗口](./components/log-window.md)
- [调试浮窗](./components/debug-float.md)

## 主题切换 {icon=palette}
- [主题切换](./components/theme-toggle.md)
- [主题面板内容](./components/theme-panel-content.md)
- [配色方案对话框](./components/color-scheme-dialog.md)
- [配色方案编辑器](./components/color-scheme-editor.md)
- [太阳能位置设置](./components/solar-location-setting.md)
- [太阳能位置编辑器](./components/solar-location-editor.md)

## 屏幕标识 {icon=scan-line}
- [屏幕标识](./components/screen-identify.md)
- [屏幕标识卡片](./components/screen-identify-card.md)

## 页面骨架 {icon=layout-template}
- [后台表格页](./components/admin-table-page.md)
- [主从视图](./components/master-detail.md)
- [页头](./components/page-header.md)
- [统计卡片](./components/stat-card.md)
- [动作栏](./components/action-bar.md)

## 管理外壳 {icon=layout-panel-left}
- [管理外壳](./components/admin-shell.md)
- [面部外壳](./components/face-shell.md)
- [管理页头](./components/admin-header.md)
- [状态栏](./components/status-bar.md)

## 引导与系统面 {icon=compass}
- [Cookie 同意](./components/cookie-consent.md)
- [模型卡片](./components/model-card.md)
- [步骤引导](./components/step-guide.md)
- [用户引导](./components/user-guide.md)
- [启动屏](./components/splash.md)

## 关于对话框 {icon=info}
- [关于对话框](./components/about-modal.md)
- [关于内容](./components/about-body.md)

## 设置对话框 {icon=settings}
- [设置对话框](./components/settings-dialog.md)
- [设置内容](./components/settings-body.md)
- [设置分组](./components/settings-group.md)
- [设置子项](./components/settings-sub.md)
- [设置提示](./components/settings-hint.md)

<!-- component-nav:end -->
