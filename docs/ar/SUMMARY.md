- [Hikari](./README.md)

# الأدلة
- [البنية](./guides/ARCHITECTURE.md)
- [المساهمة](./guides/CONTRIBUTING.md)
- [نظام التحريك](./guides/01-animation-system.md)
- [نظام ClassesBuilder](./guides/02-classesbuilder-system.md)
- [نظام StyleStringBuilder](./guides/03-stylestringbuilder-system.md)
- [دليل الترحيل](./guides/07-migration-guide.md)
- [نمط التبعيات](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [دليل الأصول الثابتة](./guides/static_assets_guide.md)

# التصميم
- [نظرة عامة](./design/overview.md)
- [هيكل الصفحة: قواعد شريط الإجراءات](./design/page-chrome.md)
- [موضع الالتحام: ‏pin أو ride](./design/dock-placement.md)
- [مركز الإشعارات: قواعد الإخفاء](./design/notification-center.md)
- [منتقي الملفات: سطح واحد لكل العائلة](./design/file-picker.md)

# السياقات
- [نظرة عامة](./context/overview.md)
- [التمرير: نطاقٌ واحدٌ وحَكَمٌ واحد](./context/scroll.md)
- [الحافظة: سياقٌ واحدٌ للعائلة](./context/clipboard.md)
- [التنقّل اللطيف: سياقٌ واحدٌ للراوتر في العائلة](./context/soft-navigation.md)
- [i18n: سياق اللغة](./context/i18n.md)
- [السمة: سياق المستند وخطوطه](./context/theme.md)
- [التنبيه والتراكبات: سياقات التغذية الراجعة](./context/toast-and-overlays.md)
- [ناقلات الإطارات والمؤقّتات: المُجدوِلات المشتركة](./context/frame-bus.md)
- [الروابط التشعبية: منسّقٌ واحدٌ للعائلة](./context/hyperlink.md)

# النظام
- [نظرة عامة](./system/overview.md)
- [التحريك](./system/animation.md)
- [الأيقونات](./system/icons.md)
- [لوحة الألوان](./system/palette.md)
- [السمة](./system/theme.md)

<!-- component-nav:start -->
# المكوّنات الأساسية {icon=component}
## الأزرار والإجراءات {icon=pointer}
- [زر](./components/button.md)
- [زر أيقونة](./components/icon-button.md)
- [مجموعة أزرار أيقونات](./components/icon-button-group.md)
- [زر عائم](./components/fab.md)
- [رصيف الإضافة](./components/add-tile.md)
- [إدراج تكميلي](./components/supplement-inset.md)
- [زر إرسال المصادقة](./components/auth-submit-button.md)
- [زر الدخول الموحّد](./components/auth-sso-button.md)
- [إجراء يظهر عند التحويم](./components/hover-reveal-action.md)
- [زر الصورة الرمزية](./components/avatar-button.md)

## إدخال النص {icon=text-cursor-input}
- [حقل الإدخال](./components/input.md)
- [منطقة نص](./components/textarea.md)
- [حقل البحث](./components/search-input.md)
- [حقل رقمي](./components/number-input.md)
- [حقل هاتف](./components/phone-input.md)
- [حقل رمز تحقّق](./components/otp-input.md)
- [حقل مبلغ](./components/money-input.md)
- [حقل الرموز](./components/token-input.md)
- [حقل الوسوم](./components/tag-input.md)
- [حقل القالب](./components/template-field.md)
- [نص قالب](./components/template-text.md)
- [نص نائب متحرك](./components/placeholder-marquee.md)
- [سطح كلمة المرور](./components/password-surface.md)
- [عدّادات الأرقام](./components/number-steppers.md)

## عناصر الاختيار {icon=circle-check}
- [مربّع اختيار](./components/checkbox.md)
- [دائرة اختيار](./components/radio.md)
- [مفتاح](./components/switch.md)
- [منزلق](./components/slider.md)
- [قائمة منسدلة](./components/select.md)
- [منتقي اللون](./components/color-picker.md)
- [مجموعة حبّات تبديل](./components/pill-toggle-group.md)

## عرض البيانات {icon=eye}
- [صورة رمزية](./components/avatar.md)
- [شعار](./components/badge.md)
- [بطاقة](./components/card.md)
- [وسم](./components/tag.md)
- [وسم (Rust)](./components/tag-rust.md)
- [شعار ركني](./components/corner-badge.md)
- [حبّة أيقونة](./components/icon-chip.md)
- [صف نقاط الوسوم](./components/tag-dot-row.md)
- [حبّة الحالة](./components/status-pill.md)
- [صف الحالة](./components/status-row.md)
- [وسم تاريخ](./components/date-tag.md)
- [وسم السرعة](./components/rate-tag.md)
- [رقم عدّ تنازلي](./components/countdown-digit.md)
- [عدد عدّ تنازلي](./components/countdown-number.md)
- [رقم متدحرج](./components/rolling-number.md)
- [سعر](./components/price.md)
- [شريط النسب](./components/share-bar.md)
- [شعار نسخ](./components/copy-badge.md)
- [رمز QR](./components/qr-code.md)

## النص والأيقونات {icon=type}
- [أيقونة](./components/icon.md)
- [شعار](./components/logo.md)
- [شعار (Rust)](./components/logo-rust.md)
- [مفتاح](./components/kbd.md)
- [تسمية](./components/label.md)
- [اقتباس](./components/quote.md)
- [سهم](./components/arrow.md)

## التغذية الراجعة {icon=info}
- [تنبيه](./components/alert.md)
- [شريط التقدّم](./components/progress-bar.md)
- [حلقة التقدّم](./components/progress-ring.md)
- [مؤشر الانشغال](./components/spinner.md)
- [حجاب التحميل](./components/loading-veil.md)
- [هيكل تحميل](./components/skeleton.md)
- [قائمة هياكل التحميل](./components/skeleton-list.md)
- [حالة فارغة](./components/empty-state.md)

# المكوّنات المركّبة {icon=blocks}
## التمرير والتخطيط {icon=rows-3}
- [حاوية تمرير](./components/scroll-container.md)
- [تثبيت أثناء التمرير](./components/scroll-pin.md)
- [ميناء تقدّم التمرير](./components/scroll-progress-dock.md)
- [توهّج الحافة](./components/edge-glow.md)
- [فاصل](./components/divider.md)
- [بطاقة قسم](./components/section-card.md)
- [ترويسة قسم](./components/section-header.md)
- [شريط رصيف](./components/dock-bar.md)
- [شلال](./components/waterfall.md)
- [بناء مرصوص](./components/masonry.md)

## التنقّل {icon=navigation}
- [مسار التنقّل](./components/breadcrumb.md)
- [صف تنقّل](./components/nav-item.md)
- [شريط تنقّل جانبي](./components/nav-sidebar.md)
- [شريط جانبي](./components/sidebar.md)
- [مفتاح سكة الشريط الجانبي](./components/sidebar-rail-toggle.md)
- [تبديل سكة الشريط الجانبي](./components/sidebar-rail-swap.md)
- [مسار النوافذ](./components/modal-breadcrumb.md)
- [تدفّق الخطوات](./components/step-flow.md)
- [خط زمني](./components/timeline.md)
- [مسار التنقّل (Rust)](./components/breadcrumb-rust.md)
- [شريط جانبي (Rust)](./components/sidebar-rust.md)

## القوائم وعلامات التبويب {icon=list}
- [تبويبات](./components/tabs.md)
- [تبويبات (Rust)](./components/tabs-rust.md)
- [قائمة](./components/menu.md)
- [قائمة (Rust)](./components/menu-rust.md)
- [لوحة القائمة](./components/menu-panel.md)
- [عنصر إجراء في القائمة](./components/menu-action-item.md)
- [عنصر هوية في القائمة](./components/menu-identity-item.md)
- [قسم القائمة](./components/menu-section.md)
- [تبويبات متكيّفة](./components/adaptive-tabs.md)
- [لوحة تمدّد](./components/expansion-panel.md)

## الجداول والقوائم {icon=table}
- [جدول](./components/table.md)
- [جدول قابل للتحرير](./components/editable-table.md)
- [قائمة بطاقات](./components/card-list.md)
- [جدول البيانات](./components/data-table.md)
- [صف قائمة](./components/list-row.md)
- [إجراءات الصف](./components/row-actions.md)
- [تحميل المزيد](./components/load-more.md)
- [ذيل لانهائي](./components/infinite-tail.md)
- [قائمة قابلة للسحب](./components/draggable-list.md)
- [شبكة قابلة للسحب](./components/draggable-grid.md)
- [عنصر النافذة](./components/windowed-item.md)
- [شريط تصفية](./components/filter-bar.md)
- [لوحة تصفية](./components/filter-panel.md)
- [ترقيم الصفحات](./components/pagination.md)
- [مشغّل التصفية](./components/filter-trigger.md)
- [مشغّل البحث](./components/search-trigger.md)
- [حبّة تصفية](./components/filter-chip.md)
- [طبقة السحب](./components/drag-layer.md)

## الأشجار {icon=list-tree}
- [شجرة](./components/tree.md)
- [شجرة JSON](./components/json-tree.md)
- [عقدة شجرة](./components/tree-node.md)
- [طيّ](./components/collapse.md)
- [شجرة افتراضية](./components/virtual-tree.md)
- [شجرة السحب والإفلات](./components/drag-drop-tree.md)

## حقول الملفات والحقول المركّبة {icon=file-input}
- [حقل ملف](./components/file-field.md)
- [حقل منتقي ملفات](./components/file-picker-field.md)
- [حوار متصفّح الملفات](./components/file-browser-dialog.md)
- [رفع ملف](./components/file-upload.md)
- [حقل منزلق](./components/slider-field.md)
- [حقل مُعرَّب](./components/localized-input.md)
- [معاينة الصورة](./components/image-preview.md)
- [شريط المرفقات](./components/attachment-strip.md)
- [حقل التاريخ والوقت](./components/date-time-field.md)

## مربعات الحوار والأدراج {icon=panel-top-open}
- [حوار](./components/modal.md)
- [حوار متكيّف](./components/adaptive-dialog.md)
- [حوار تأكيد](./components/confirm-dialog.md)
- [درج](./components/drawer.md)
- [حوار التقدّم](./components/progress-dialog.md)
- [صندوق الرسائل](./components/message-box.md)
- [عارض الصور بملء الشاشة](./components/image-lightbox.md)
- [حوار بروتوكول](./components/protocol-modal.md)
- [حوار البحث بالكلمات المفتاحية](./components/keyword-search-modal.md)
- [حوار كشف السر](./components/secret-reveal-modal.md)

## النوافذ المنبثقة والتنبيهات {icon=message-square}
- [منبثقة](./components/popover.md)
- [تلميح](./components/tooltip.md)
- [مزوّد قائمة السياق](./components/context-menu-provider.md)
- [طبقة عائمة](./components/floating-layer.md)
- [طبقة محيطة](./components/ambient-layer.md)
- [لوحة الاختيار](./components/select-panel.md)
- [منتقي منبثق](./components/popup-select.md)
- [تنبيه](./components/toast.md)
- [تنبيه حاجب](./components/blocking-toast.md)
- [تنبيه مستمر](./components/persistent-toast.md)
- [مجموعة تنبيهات دائمة](./components/persistent-toast-group.md)
- [شريط تلميح اللمس](./components/touch-hint-bar.md)
- [مزوّد البوابة](./components/portal-provider.md)

## الحركة والانتقالات {icon=sparkles}
- [تلاشٍ متقاطع](./components/crossfade.md)
- [تبديل اتجاهي](./components/directional-swap.md)
- [حاوية الانتقال](./components/transition-container.md)
- [انتقال القائمة](./components/list-transition.md)
- [انتقال الأطوار](./components/phase-transition.md)
- [حامل ألواح](./components/pane-holder.md)
- [توهّج](./components/glow.md)

# مكوّنات الأعمال {icon=briefcase}
## المصادقة وتسجيل الدخول {icon=shield-check}
- [بطاقة المصادقة](./components/auth-card.md)
- [صدَف المصادقة](./components/auth-screen.md)
- [تسليم المصادقة](./components/auth-handoff.md)
- [أداة التحقّق الصامت](./components/captcha-widget.md)
- [حوار التحقّق](./components/captcha-modal.md)

## تدفّق الدخول {icon=log-in}
- [تدفّق الدخول](./components/login-flow.md)
- [بطاقة الدخول](./components/sign-in-card.md)
- [تأكيد MFA](./components/mfa-verify-card.md)
- [قائمة قنوات المصادقة](./components/auth-channel-list.md)
- [أوضاع تسجيل الدخول](./components/login-modes.md)

## الحالة والتغذية الراجعة {icon=bell-ring}
- [حدّ الأخطاء](./components/error-boundary.md)
- [صفحة خطأ](./components/error-landing.md)
- [تراكب الإبلاغ عن الأخطاء](./components/error-reporting-overlay.md)
- [جرس الإشعارات](./components/notification-bell.md)
- [تنبيه طارئ](./components/emergency-alert.md)
- [درج تأجيل الطوارئ](./components/emergency-snooze-tray.md)
- [حالة الاتصال](./components/connection-status.md)

## نافذة بوابة الحذف {icon=trash}
- [نافذة بوابة الحذف](./components/delete-gate-window.md)
- [حقيقة الحذف](./components/delete-fact.md)
- [فتح متعرّج](./components/serpentine-unlock.md)

## اللوحة والتمثيل البصري {icon=layout-dashboard}
- [لوحة](./components/board.md)
- [لوحة فارغة](./components/blank-canvas.md)
- [لوحة عُقد](./components/node-canvas.md)
- [لوحة كانبان](./components/kanban.md)
- [لوحة الرسم](./components/canvas.md)
- [العرض الدوّار](./components/carousel.md)
- [مخطط أعمدة](./components/bar-chart.md)
- [مخطط دائري](./components/donut-chart.md)
- [مخطط اتجاه](./components/trend-chart.md)
- [خريطة تقويم حرارية](./components/calendar-heatmap.md)
- [حلقة القياس](./components/gauge-ring.md)
- [تدفّق الاستخدام](./components/usage-flow.md)
- [شريط النطاق](./components/range-ribbon.md)
- [حقل المتجهات](./components/vector-field.md)
- [خريطة شجرية](./components/treemap.md)
- [مسرح الخريطة الشجرية](./components/treemap-stage.md)

## لوحة ثلاثية الأبعاد {icon=boxes}
- [لوحة ثلاثية الأبعاد](./components/board-3d.md)
- [خريطة مصغّرة ثلاثية الأبعاد](./components/minimap-3d.md)
- [نظام نجوم](./components/star-system.md)

## الوسائط والعارضات {icon=clapperboard}
- [مشغّل صوت](./components/audio-player.md)
- [فيديو](./components/video-player.md)
- [شريط التكبير](./components/zoom-toolbar.md)
- [أدوات التكبير](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## مشغّل وسائط {icon=play}
- [مشغّل وسائط](./components/media-player.md)
- [شريط تحكّم الوسائط](./components/media-control-bar.md)
- [منزلق الوسائط](./components/media-slider.md)
- [مرئي الوسائط](./components/media-visualizer.md)

## عارض الصور {icon=scan-eye}
- [عارض الصور](./components/image-viewer.md)
- [خريطة مصغّرة](./components/minimap.md)

## المستندات والشيفرة {icon=file-code}
- [طرفية](./components/terminal.md)
- [عارض الاختلافات](./components/diff-viewer.md)
- [تمييز الشيفرة](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## محرر markdown {icon=file-pen}
- [محرر markdown](./components/markdown-editor.md)
- [عارض markdown](./components/markdown-renderer.md)
- [مخطط Mermaid](./components/mermaid-diagram.md)
- [محرر نص منسَّق](./components/rich-text-editor.md)
- [محرر markdown (Rust)](./components/markdown-editor-rust.md)

## النوافذ وسطح المكتب {icon=app-window}
- [نص ركني](./components/corner-text.md)
- [ميناء الإدخال البعيد](./components/remote-input-dock.md)
- [شريط الاختصارات](./components/shortcut-bar.md)
- [مؤشر افتراضي](./components/virtual-cursor.md)
- [شبكة بلاطات الإجراء](./components/action-tile-grid.md)
- [لوحة مفاتيح افتراضية](./components/virtual-keyboard.md)
- [لوحة لمس افتراضية](./components/virtual-mouse-pad.md)
- [زخرفة السمة](./components/theme-decor.md)
- [خلفية جدارية](./components/wallpaper-backdrop.md)
- [شريط العنوان](./components/title-bar.md)
- [أدوات النافذة](./components/window-controls.md)
- [نافذة السجل](./components/log-window.md)
- [نافذة التصحيح العائمة](./components/debug-float.md)

## مفتاح السمة {icon=palette}
- [مفتاح السمة](./components/theme-toggle.md)
- [متن لوحة السمة](./components/theme-panel-content.md)
- [حوار نظام لوني](./components/color-scheme-dialog.md)
- [محرّر النظام اللوني](./components/color-scheme-editor.md)
- [إعداد موقع الشمس](./components/solar-location-setting.md)
- [محرر موقع الشمس](./components/solar-location-editor.md)

## مضيف تعريف الشاشة {icon=scan-line}
- [مضيف تعريف الشاشة](./components/screen-identify.md)
- [بطاقة تعريف الشاشة](./components/screen-identify-card.md)

## هياكل الصفحات {icon=layout-template}
- [صفحة جدول الإدارة](./components/admin-table-page.md)
- [رئيسي وتفصيل](./components/master-detail.md)
- [ترويسة صفحة](./components/page-header.md)
- [بطاقة إحصاء](./components/stat-card.md)
- [شريط الإجراءات](./components/action-bar.md)

## صدَف الإدارة {icon=layout-panel-left}
- [صدَف الإدارة](./components/admin-shell.md)
- [هيكل الوظيفة](./components/face-shell.md)
- [ترويسة الإدارة](./components/admin-header.md)
- [شريط الحالة](./components/status-bar.md)

## التهيئة وواجهات النظام {icon=compass}
- [موافقة ملفات تعريف الارتباط](./components/cookie-consent.md)
- [بطاقة نموذج](./components/model-card.md)
- [دليل الخطوات](./components/step-guide.md)
- [دليل المستخدم](./components/user-guide.md)
- [شاشة بداية](./components/splash.md)

## حوار التعريف {icon=info}
- [حوار التعريف](./components/about-modal.md)
- [بطاقة التعريف](./components/about-body.md)

## حوار الإعدادات {icon=settings}
- [حوار الإعدادات](./components/settings-dialog.md)
- [متن الإعدادات](./components/settings-body.md)
- [مجموعة إعدادات](./components/settings-group.md)
- [كتلة إعدادات فرعية](./components/settings-sub.md)
- [تلميح إعدادات](./components/settings-hint.md)

<!-- component-nav:end -->
