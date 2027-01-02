- [Hikari](./README.md)

# Руководства
- [Архитектура](./guides/ARCHITECTURE.md)
- [Участие в разработке](./guides/CONTRIBUTING.md)
- [Система анимации](./guides/01-animation-system.md)
- [Система ClassesBuilder](./guides/02-classesbuilder-system.md)
- [Система StyleStringBuilder](./guides/03-stylestringbuilder-system.md)
- [Руководство по миграции](./guides/07-migration-guide.md)
- [Стиль зависимостей](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [Руководство по статическим ресурсам](./guides/static_assets_guide.md)

# Дизайн
- [Обзор](./design/overview.md)
- [Каркас страницы: грамматика панели действий](./design/page-chrome.md)
- [Размещение дока: pin или ride](./design/dock-placement.md)
- [Центр уведомлений: грамматика исчезновения](./design/notification-center.md)
- [Селектор файлов: одна поверхность для всего семейства](./design/file-picker.md)

# Контексты
- [Обзор](./context/overview.md)
- [Прокрутка: одна область, один арбитр](./context/scroll.md)
- [Буфер обмена: один контекст на всю семью](./context/clipboard.md)
- [Мягкая навигация: один контекст роутера на всю семью](./context/soft-navigation.md)
- [i18n: контекст локали](./context/i18n.md)
- [Тема: контекст документа и его шрифты](./context/theme.md)
- [Тосты и оверлеи: контексты обратной связи](./context/toast-and-overlays.md)
- [Шины кадров и таймеров: общие планировщики](./context/frame-bus.md)
- [Гиперссылки: один координатор на всю семью](./context/hyperlink.md)

# Система
- [Обзор](./system/overview.md)
- [Анимация](./system/animation.md)
- [Иконки](./system/icons.md)
- [Палитра](./system/palette.md)
- [Темы](./system/theme.md)

<!-- component-nav:start -->
# Базовые компоненты {icon=component}
## Кнопки и действия {icon=pointer}
- [Кнопка](./components/button.md)
- [Кнопка со значком](./components/icon-button.md)
- [Группа кнопок со значками](./components/icon-button-group.md)
- [Плавающая кнопка действия](./components/fab.md)
- [Плитка добавления](./components/add-tile.md)
- [Дополнительный слот](./components/supplement-inset.md)
- [Кнопка отправки авторизации](./components/auth-submit-button.md)
- [Кнопка единого входа](./components/auth-sso-button.md)
- [Действие по наведению](./components/hover-reveal-action.md)
- [Кнопка аватара](./components/avatar-button.md)

## Текстовый ввод {icon=text-cursor-input}
- [Поле ввода](./components/input.md)
- [Многострочное поле](./components/textarea.md)
- [Поле поиска](./components/search-input.md)
- [Числовое поле](./components/number-input.md)
- [Поле телефона](./components/phone-input.md)
- [Поле одноразового кода](./components/otp-input.md)
- [Поле ввода денежной суммы](./components/money-input.md)
- [Поле токенов](./components/token-input.md)
- [Поле тегов](./components/tag-input.md)
- [Поле шаблона](./components/template-field.md)
- [Текст шаблона](./components/template-text.md)
- [Заглушка-бегущая строка](./components/placeholder-marquee.md)
- [Поверхность пароля](./components/password-surface.md)
- [Шаговые кнопки числа](./components/number-steppers.md)

## Элементы выбора {icon=circle-check}
- [Флажок](./components/checkbox.md)
- [Радиокнопки](./components/radio.md)
- [Переключатель](./components/switch.md)
- [Ползунок](./components/slider.md)
- [Селект](./components/select.md)
- [Выбор цвета](./components/color-picker.md)
- [Группа пилюль-переключателей](./components/pill-toggle-group.md)

## Отображение данных {icon=eye}
- [Аватар](./components/avatar.md)
- [Бейдж](./components/badge.md)
- [Карточка](./components/card.md)
- [Тег](./components/tag.md)
- [Тег (Rust)](./components/tag-rust.md)
- [Угловой значок](./components/corner-badge.md)
- [Значок-чип](./components/icon-chip.md)
- [Ряд точек-меток](./components/tag-dot-row.md)
- [Пилюля статуса](./components/status-pill.md)
- [Строка состояния](./components/status-row.md)
- [Дата-бейдж](./components/date-tag.md)
- [Бейдж скорости](./components/rate-tag.md)
- [Цифра обратного отсчёта](./components/countdown-digit.md)
- [Число обратного отсчёта](./components/countdown-number.md)
- [Прокручивающееся число](./components/rolling-number.md)
- [Цена](./components/price.md)
- [Полоса доли](./components/share-bar.md)
- [Копируемый бейдж](./components/copy-badge.md)
- [QR-код](./components/qr-code.md)

## Текст и значки {icon=type}
- [Значок](./components/icon.md)
- [Логотип](./components/logo.md)
- [Логотип (Rust)](./components/logo-rust.md)
- [Клавиша](./components/kbd.md)
- [Подпись](./components/label.md)
- [Цитата](./components/quote.md)
- [Стрелка](./components/arrow.md)

## Обратная связь {icon=info}
- [Оповещение](./components/alert.md)
- [Полоса прогресса](./components/progress-bar.md)
- [Кольцо прогресса](./components/progress-ring.md)
- [Спиннер](./components/spinner.md)
- [Завеса загрузки](./components/loading-veil.md)
- [Скелетон](./components/skeleton.md)
- [Список-скелетон](./components/skeleton-list.md)
- [Пустое состояние](./components/empty-state.md)

# Составные компоненты {icon=blocks}
## Прокрутка и макет {icon=rows-3}
- [Контейнер прокрутки](./components/scroll-container.md)
- [Закреплённый элемент прокрутки](./components/scroll-pin.md)
- [Док прогресса прокрутки](./components/scroll-progress-dock.md)
- [Свечение края](./components/edge-glow.md)
- [Разделитель](./components/divider.md)
- [Карточка раздела](./components/section-card.md)
- [Шапка секции](./components/section-header.md)
- [Док-бар](./components/dock-bar.md)
- [Водопад](./components/waterfall.md)
- [Кладка](./components/masonry.md)

## Навигация {icon=navigation}
- [Хлебные крошки](./components/breadcrumb.md)
- [Навигационная строка](./components/nav-item.md)
- [Боковая панель навигации](./components/nav-sidebar.md)
- [Боковая панель](./components/sidebar.md)
- [Переключатель рейки боковой панели](./components/sidebar-rail-toggle.md)
- [Переключение рейки панели](./components/sidebar-rail-swap.md)
- [Хлебные крошки окон](./components/modal-breadcrumb.md)
- [Поток шагов](./components/step-flow.md)
- [Таймлайн шагов](./components/timeline.md)
- [Хлебные крошки (Rust)](./components/breadcrumb-rust.md)
- [Боковая панель (Rust)](./components/sidebar-rust.md)

## Меню и вкладки {icon=list}
- [Вкладки](./components/tabs.md)
- [Вкладки (Rust)](./components/tabs-rust.md)
- [Меню](./components/menu.md)
- [Меню (Rust)](./components/menu-rust.md)
- [Панель меню](./components/menu-panel.md)
- [Строка действия меню](./components/menu-action-item.md)
- [Строка идентичности меню](./components/menu-identity-item.md)
- [Секция меню](./components/menu-section.md)
- [Адаптивные вкладки](./components/adaptive-tabs.md)
- [Раскрывающаяся панель](./components/expansion-panel.md)

## Таблицы и списки {icon=table}
- [Таблица](./components/table.md)
- [Редактируемая таблица](./components/editable-table.md)
- [Список карточек](./components/card-list.md)
- [Таблица данных](./components/data-table.md)
- [Строка списка](./components/list-row.md)
- [Действия строки](./components/row-actions.md)
- [Загрузить ещё](./components/load-more.md)
- [Хвост бесконечного списка](./components/infinite-tail.md)
- [Перетаскиваемый список](./components/draggable-list.md)
- [Перетаскиваемая сетка](./components/draggable-grid.md)
- [Элемент оконного списка](./components/windowed-item.md)
- [Полоса фильтров](./components/filter-bar.md)
- [Панель фильтров](./components/filter-panel.md)
- [Пагинация](./components/pagination.md)
- [Триггер фильтра](./components/filter-trigger.md)
- [Триггер поиска](./components/search-trigger.md)
- [Чип фильтра](./components/filter-chip.md)
- [Слой перетаскивания](./components/drag-layer.md)

## Деревья {icon=list-tree}
- [Дерево](./components/tree.md)
- [Дерево JSON](./components/json-tree.md)
- [Узел дерева](./components/tree-node.md)
- [Раскрываемая панель](./components/collapse.md)
- [Виртуальное дерево](./components/virtual-tree.md)
- [Дерево перетаскивания](./components/drag-drop-tree.md)

## Файловые и составные поля {icon=file-input}
- [Поле файла](./components/file-field.md)
- [Поле выбора файла](./components/file-picker-field.md)
- [Диалог просмотра файлов](./components/file-browser-dialog.md)
- [Загрузка файлов](./components/file-upload.md)
- [Поле ползунка](./components/slider-field.md)
- [Локализованное поле](./components/localized-input.md)
- [Превью изображения](./components/image-preview.md)
- [Полоса вложений](./components/attachment-strip.md)
- [Поле даты и времени](./components/date-time-field.md)

## Диалоги и панели {icon=panel-top-open}
- [Модальное окно](./components/modal.md)
- [Адаптивный диалог](./components/adaptive-dialog.md)
- [Диалог подтверждения](./components/confirm-dialog.md)
- [Панель (выдвижная)](./components/drawer.md)
- [Диалог прогресса](./components/progress-dialog.md)
- [Окно сообщения](./components/message-box.md)
- [Просмотр изображения](./components/image-lightbox.md)
- [Модальное окно протокола](./components/protocol-modal.md)
- [Модальное окно поиска по ключевым словам](./components/keyword-search-modal.md)
- [Диалог показа секрета](./components/secret-reveal-modal.md)

## Всплывающие элементы и тосты {icon=message-square}
- [Поповер](./components/popover.md)
- [Всплывающая подсказка](./components/tooltip.md)
- [Провайдер контекстного меню](./components/context-menu-provider.md)
- [Плавающий слой](./components/floating-layer.md)
- [Фоновый слой](./components/ambient-layer.md)
- [Панель выбора](./components/select-panel.md)
- [Всплывающий выбор](./components/popup-select.md)
- [Тост](./components/toast.md)
- [Блокирующий тост](./components/blocking-toast.md)
- [Постоянный чип статуса](./components/persistent-toast.md)
- [Группа постоянных чипов](./components/persistent-toast-group.md)
- [Панель сенсорной подсказки](./components/touch-hint-bar.md)
- [Провайдер порталов](./components/portal-provider.md)

## Анимация и переходы {icon=sparkles}
- [Кроссфейд](./components/crossfade.md)
- [Направленная смена](./components/directional-swap.md)
- [Контейнер перехода](./components/transition-container.md)
- [Переход списка](./components/list-transition.md)
- [Переход фаз](./components/phase-transition.md)
- [Держатель панели](./components/pane-holder.md)
- [Свечение](./components/glow.md)

# Бизнес-компоненты {icon=briefcase}
## Аутентификация и вход {icon=shield-check}
- [Карточка авторизации](./components/auth-card.md)
- [Экран авторизации](./components/auth-screen.md)
- [Передача авторизации](./components/auth-handoff.md)
- [Виджет капчи](./components/captcha-widget.md)
- [Модальное окно капчи](./components/captcha-modal.md)

## Поток входа {icon=log-in}
- [Поток входа](./components/login-flow.md)
- [Карточка входа](./components/sign-in-card.md)
- [Карточка подтверждения MFA](./components/mfa-verify-card.md)
- [Список каналов входа](./components/auth-channel-list.md)
- [Режимы входа](./components/login-modes.md)

## Состояние и обратная связь {icon=bell-ring}
- [Граница ошибок](./components/error-boundary.md)
- [Карточка ошибки](./components/error-landing.md)
- [Оверлей сообщения об ошибках](./components/error-reporting-overlay.md)
- [Колокольчик уведомлений](./components/notification-bell.md)
- [Экстренное предупреждение](./components/emergency-alert.md)
- [Лоток отложенных предупреждений](./components/emergency-snooze-tray.md)
- [Статус подключения](./components/connection-status.md)

## Окно подтверждения удаления {icon=trash}
- [Окно подтверждения удаления](./components/delete-gate-window.md)
- [Факт удаления](./components/delete-fact.md)
- [Змеевидный разблокировщик](./components/serpentine-unlock.md)

## Холст и визуализация {icon=layout-dashboard}
- [Доска](./components/board.md)
- [Пустой холст](./components/blank-canvas.md)
- [Холст узлов](./components/node-canvas.md)
- [Канбан-доска](./components/kanban.md)
- [Холст](./components/canvas.md)
- [Карусель](./components/carousel.md)
- [Столбчатая диаграмма](./components/bar-chart.md)
- [Кольцевая диаграмма](./components/donut-chart.md)
- [График тренда](./components/trend-chart.md)
- [Календарная тепловая карта](./components/calendar-heatmap.md)
- [Кольцевой индикатор](./components/gauge-ring.md)
- [Поток использования](./components/usage-flow.md)
- [Лента диапазона](./components/range-ribbon.md)
- [Векторное поле](./components/vector-field.md)
- [Древовидная карта](./components/treemap.md)
- [Сцена древовидной карты](./components/treemap-stage.md)

## Трёхмерная доска {icon=boxes}
- [Трёхмерная доска](./components/board-3d.md)
- [Трёхмерная мини-карта](./components/minimap-3d.md)
- [Звёздная система](./components/star-system.md)

## Медиа и просмотрщики {icon=clapperboard}
- [Аудиоплеер](./components/audio-player.md)
- [Видеоплеер](./components/video-player.md)
- [Панель масштабирования](./components/zoom-toolbar.md)
- [Управление масштабом](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## Медиаплеер {icon=play}
- [Медиаплеер](./components/media-player.md)
- [Панель управления медиа](./components/media-control-bar.md)
- [Дорожка медиа](./components/media-slider.md)
- [Визуализатор медиа](./components/media-visualizer.md)

## Просмотрщик изображений {icon=scan-eye}
- [Просмотрщик изображений](./components/image-viewer.md)
- [Мини-карта](./components/minimap.md)

## Документы и код {icon=file-code}
- [Терминал](./components/terminal.md)
- [Просмотрщик диффов](./components/diff-viewer.md)
- [Подсветка кода](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## Редактор Markdown {icon=file-pen}
- [Редактор Markdown](./components/markdown-editor.md)
- [Рендерер Markdown](./components/markdown-renderer.md)
- [Диаграмма Mermaid](./components/mermaid-diagram.md)
- [Редактор форматированного текста](./components/rich-text-editor.md)
- [Редактор Markdown (Rust)](./components/markdown-editor-rust.md)

## Окна и рабочий стол {icon=app-window}
- [Угловой текст](./components/corner-text.md)
- [Док удалённого ввода](./components/remote-input-dock.md)
- [Панель сочетаний](./components/shortcut-bar.md)
- [Виртуальный курсор](./components/virtual-cursor.md)
- [Сетка плиток действия](./components/action-tile-grid.md)
- [Виртуальная клавиатура](./components/virtual-keyboard.md)
- [Виртуальная сенсорная панель](./components/virtual-mouse-pad.md)
- [Декор темы](./components/theme-decor.md)
- [Фон обоев](./components/wallpaper-backdrop.md)
- [Заголовок окна](./components/title-bar.md)
- [Управление окном](./components/window-controls.md)
- [Окно журнала](./components/log-window.md)
- [Отладочный оверлей](./components/debug-float.md)

## Переключатель темы {icon=palette}
- [Переключатель темы](./components/theme-toggle.md)
- [Содержимое панели темы](./components/theme-panel-content.md)
- [Диалог цветовой схемы](./components/color-scheme-dialog.md)
- [Редактор цветовой схемы](./components/color-scheme-editor.md)
- [Настройка солнечного местоположения](./components/solar-location-setting.md)
- [Редактор местоположения солнца](./components/solar-location-editor.md)

## Хост идентификации экрана {icon=scan-line}
- [Хост идентификации экрана](./components/screen-identify.md)
- [Карточка идентификации экрана](./components/screen-identify-card.md)

## Каркасы страниц {icon=layout-template}
- [Административная табличная страница](./components/admin-table-page.md)
- [Список и детали](./components/master-detail.md)
- [Шапка страницы](./components/page-header.md)
- [Карточка показателя](./components/stat-card.md)
- [Панель действий](./components/action-bar.md)

## Административная оболочка {icon=layout-panel-left}
- [Административная оболочка](./components/admin-shell.md)
- [Оболочка интерфейса](./components/face-shell.md)
- [Шапка административной панели](./components/admin-header.md)
- [Строка состояния](./components/status-bar.md)

## Онбординг и системные экраны {icon=compass}
- [Уведомление о cookie](./components/cookie-consent.md)
- [Карточка модели](./components/model-card.md)
- [Руководство по шагам](./components/step-guide.md)
- [Руководство пользователя](./components/user-guide.md)
- [Заставка](./components/splash.md)

## Диалог «О программе» {icon=info}
- [Диалог «О программе»](./components/about-modal.md)
- [Содержимое «О программе»](./components/about-body.md)

## Диалог настроек {icon=settings}
- [Диалог настроек](./components/settings-dialog.md)
- [Тело настроек](./components/settings-body.md)
- [Группа настроек](./components/settings-group.md)
- [Подраздел настроек](./components/settings-sub.md)
- [Подсказка настроек](./components/settings-hint.md)

<!-- component-nav:end -->
