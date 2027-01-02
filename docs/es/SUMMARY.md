- [Hikari](./README.md)

# Guías
- [Arquitectura](./guides/ARCHITECTURE.md)
- [Contribución](./guides/CONTRIBUTING.md)
- [Sistema de animación](./guides/01-animation-system.md)
- [Sistema ClassesBuilder](./guides/02-classesbuilder-system.md)
- [Sistema StyleStringBuilder](./guides/03-stylestringbuilder-system.md)
- [Guía de migración](./guides/07-migration-guide.md)
- [Estilo de dependencias](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [Guía de recursos estáticos](./guides/static_assets_guide.md)

# Diseño
- [Descripción general](./design/overview.md)
- [Cromo de página: la gramática de la barra de acciones](./design/page-chrome.md)
- [Ubicación del dock: pin o ride](./design/dock-placement.md)
- [Centro de notificaciones: la gramática del descarte](./design/notification-center.md)
- [El selector de archivos: una sola superficie para la familia](./design/file-picker.md)

# Contextos
- [Descripción general](./context/overview.md)
- [Desplazamiento: un ámbito, un árbitro](./context/scroll.md)
- [El portapapeles: un solo contexto para la familia](./context/clipboard.md)
- [Navegación suave: un único contexto de router para la familia](./context/soft-navigation.md)
- [i18n: el contexto de locale](./context/i18n.md)
- [Tema: el contexto del documento y sus fuentes](./context/theme.md)
- [Toasts y superposiciones: los contextos de retroalimentación](./context/toast-and-overlays.md)
- [Bus de fotogramas y bus de temporizadores: los planificadores compartidos](./context/frame-bus.md)
- [Hiperenlaces: un coordinador para la familia](./context/hyperlink.md)

# Sistema
- [Descripción general](./system/overview.md)
- [Animación](./system/animation.md)
- [Iconos](./system/icons.md)
- [Paleta](./system/palette.md)
- [Tema](./system/theme.md)

<!-- component-nav:start -->
# Componentes básicos {icon=component}
## Botones y acciones {icon=pointer}
- [Botón](./components/button.md)
- [Botón de icono](./components/icon-button.md)
- [Grupo de botones de icono](./components/icon-button-group.md)
- [Botón de acción flotante](./components/fab.md)
- [Mosaico de añadir](./components/add-tile.md)
- [Inserción complementaria](./components/supplement-inset.md)
- [Botón de envío de autenticación](./components/auth-submit-button.md)
- [Botón de inicio de sesión SSO](./components/auth-sso-button.md)
- [Acción revelada al pasar por encima](./components/hover-reveal-action.md)
- [Botón de avatar](./components/avatar-button.md)

## Entrada de texto {icon=text-cursor-input}
- [Campo](./components/input.md)
- [Área de texto](./components/textarea.md)
- [Campo de búsqueda](./components/search-input.md)
- [Campo numérico](./components/number-input.md)
- [Campo de teléfono](./components/phone-input.md)
- [Campo OTP](./components/otp-input.md)
- [Campo de importe monetario](./components/money-input.md)
- [Campo de tokens](./components/token-input.md)
- [Campo de etiquetas](./components/tag-input.md)
- [Campo de plantilla](./components/template-field.md)
- [Texto de plantilla](./components/template-text.md)
- [Marquesina de marcador de posición](./components/placeholder-marquee.md)
- [Superficie de contraseña](./components/password-surface.md)
- [Pasos numéricos](./components/number-steppers.md)

## Controles de selección {icon=circle-check}
- [Casilla](./components/checkbox.md)
- [Opción exclusiva](./components/radio.md)
- [Conmutador](./components/switch.md)
- [Deslizador](./components/slider.md)
- [Selector](./components/select.md)
- [Selector de color](./components/color-picker.md)
- [Grupo de píldoras alternables](./components/pill-toggle-group.md)

## Visualización de datos {icon=eye}
- [Avatar](./components/avatar.md)
- [Insignia](./components/badge.md)
- [Tarjeta](./components/card.md)
- [Etiqueta](./components/tag.md)
- [Etiqueta (Rust)](./components/tag-rust.md)
- [Insignia de esquina](./components/corner-badge.md)
- [Chip de icono](./components/icon-chip.md)
- [Fila de puntos de etiqueta](./components/tag-dot-row.md)
- [Píldora de estado](./components/status-pill.md)
- [Fila de estado](./components/status-row.md)
- [Etiqueta de fecha](./components/date-tag.md)
- [Etiqueta de velocidad](./components/rate-tag.md)
- [Dígito de cuenta atrás](./components/countdown-digit.md)
- [Número de cuenta atrás](./components/countdown-number.md)
- [Número rodante](./components/rolling-number.md)
- [Precio](./components/price.md)
- [Barra de proporción](./components/share-bar.md)
- [Insignia de copia](./components/copy-badge.md)
- [Código QR](./components/qr-code.md)

## Texto e iconos {icon=type}
- [Icono](./components/icon.md)
- [Logotipo](./components/logo.md)
- [Logotipo (Rust)](./components/logo-rust.md)
- [Tecla](./components/kbd.md)
- [Etiqueta](./components/label.md)
- [Cita](./components/quote.md)
- [Indicador de dirección](./components/arrow.md)

## Retroalimentación {icon=info}
- [Alerta](./components/alert.md)
- [Barra de progreso](./components/progress-bar.md)
- [Anillo de progreso](./components/progress-ring.md)
- [Indicador de carga](./components/spinner.md)
- [Velo de carga](./components/loading-veil.md)
- [Esqueleto](./components/skeleton.md)
- [Lista de esqueletos](./components/skeleton-list.md)
- [Estado vacío](./components/empty-state.md)

# Componentes compuestos {icon=blocks}
## Desplazamiento y diseño {icon=rows-3}
- [Contenedor de desplazamiento](./components/scroll-container.md)
- [Fijación de desplazamiento](./components/scroll-pin.md)
- [Acople de progreso de desplazamiento](./components/scroll-progress-dock.md)
- [Resplandor de borde](./components/edge-glow.md)
- [Separador](./components/divider.md)
- [Tarjeta de sección](./components/section-card.md)
- [Cabecera de sección](./components/section-header.md)
- [Barra de acople](./components/dock-bar.md)
- [Cascada](./components/waterfall.md)
- [Mampostería](./components/masonry.md)

## Navegación {icon=navigation}
- [Ruta de navegación](./components/breadcrumb.md)
- [Elemento de navegación](./components/nav-item.md)
- [Barra lateral de navegación](./components/nav-sidebar.md)
- [Barra lateral](./components/sidebar.md)
- [Conmutador de raíl de barra lateral](./components/sidebar-rail-toggle.md)
- [Intercambio de raíl de barra lateral](./components/sidebar-rail-swap.md)
- [Migaja de ventana](./components/modal-breadcrumb.md)
- [Flujo de pasos](./components/step-flow.md)
- [Línea de tiempo](./components/timeline.md)
- [Ruta de navegación (Rust)](./components/breadcrumb-rust.md)
- [Barra lateral (Rust)](./components/sidebar-rust.md)

## Menús y pestañas {icon=list}
- [Pestañas](./components/tabs.md)
- [Pestañas (Rust)](./components/tabs-rust.md)
- [Menú](./components/menu.md)
- [Menú (Rust)](./components/menu-rust.md)
- [Panel de menú](./components/menu-panel.md)
- [Elemento de acción de menú](./components/menu-action-item.md)
- [Elemento de identidad de menú](./components/menu-identity-item.md)
- [Sección de menú](./components/menu-section.md)
- [Pestañas adaptables](./components/adaptive-tabs.md)
- [Panel expandible](./components/expansion-panel.md)

## Tablas y listas {icon=table}
- [Tabla](./components/table.md)
- [Tabla editable](./components/editable-table.md)
- [Lista de tarjetas](./components/card-list.md)
- [Tabla de datos](./components/data-table.md)
- [Fila de lista](./components/list-row.md)
- [Acciones de fila](./components/row-actions.md)
- [Cargar más](./components/load-more.md)
- [Cola infinita](./components/infinite-tail.md)
- [Lista arrastrable](./components/draggable-list.md)
- [Cuadrícula arrastrable](./components/draggable-grid.md)
- [Elemento con ventana](./components/windowed-item.md)
- [Barra de filtros](./components/filter-bar.md)
- [Panel de filtros](./components/filter-panel.md)
- [Paginación](./components/pagination.md)
- [Disparador de filtros](./components/filter-trigger.md)
- [Disparador de búsqueda](./components/search-trigger.md)
- [Chip de filtro](./components/filter-chip.md)
- [Capa de arrastre](./components/drag-layer.md)

## Árboles {icon=list-tree}
- [Árbol](./components/tree.md)
- [Árbol JSON](./components/json-tree.md)
- [Nodo de árbol](./components/tree-node.md)
- [Colapso](./components/collapse.md)
- [Árbol virtual](./components/virtual-tree.md)
- [Árbol de arrastrar y soltar](./components/drag-drop-tree.md)

## Campos de archivo y compuestos {icon=file-input}
- [Campo de archivo](./components/file-field.md)
- [Campo selector de archivos](./components/file-picker-field.md)
- [Diálogo de exploración de ficheros](./components/file-browser-dialog.md)
- [Carga de archivos](./components/file-upload.md)
- [Campo deslizador](./components/slider-field.md)
- [Campo localizado](./components/localized-input.md)
- [Previsualización de imagen](./components/image-preview.md)
- [Franja de adjuntos](./components/attachment-strip.md)
- [Campo de fecha y hora](./components/date-time-field.md)

## Diálogos y cajones {icon=panel-top-open}
- [Diálogo](./components/modal.md)
- [Diálogo adaptable](./components/adaptive-dialog.md)
- [Diálogo de confirmación](./components/confirm-dialog.md)
- [Cajón](./components/drawer.md)
- [Diálogo de progreso](./components/progress-dialog.md)
- [Cuadro de mensaje](./components/message-box.md)
- [Lightbox de imagen](./components/image-lightbox.md)
- [Modal de protocolo](./components/protocol-modal.md)
- [Buscador modal](./components/keyword-search-modal.md)
- [Modal de revelación de secreto](./components/secret-reveal-modal.md)

## Emergentes y avisos {icon=message-square}
- [Popover](./components/popover.md)
- [Información sobre herramientas](./components/tooltip.md)
- [Proveedor de menú contextual](./components/context-menu-provider.md)
- [Capa flotante](./components/floating-layer.md)
- [Capa ambiental](./components/ambient-layer.md)
- [Panel de selección](./components/select-panel.md)
- [Selector emergente](./components/popup-select.md)
- [Notificación](./components/toast.md)
- [Aviso bloqueante](./components/blocking-toast.md)
- [Toast persistente](./components/persistent-toast.md)
- [Grupo de toasts persistentes](./components/persistent-toast-group.md)
- [Barra de sugerencias táctiles](./components/touch-hint-bar.md)
- [Proveedor de portal](./components/portal-provider.md)

## Movimiento y transiciones {icon=sparkles}
- [Fundido cruzado](./components/crossfade.md)
- [Intercambio direccional](./components/directional-swap.md)
- [Contenedor de transición](./components/transition-container.md)
- [Transición de lista](./components/list-transition.md)
- [Transición de fases](./components/phase-transition.md)
- [Contenedor de panel](./components/pane-holder.md)
- [Resplandor](./components/glow.md)

# Componentes de negocio {icon=briefcase}
## Autenticación e identidad {icon=shield-check}
- [Tarjeta de autenticación](./components/auth-card.md)
- [Pantalla de autenticación](./components/auth-screen.md)
- [Traspaso de autenticación](./components/auth-handoff.md)
- [Widget de captcha](./components/captcha-widget.md)
- [Modal de captcha](./components/captcha-modal.md)

## Flujo de inicio de sesión {icon=log-in}
- [Flujo de inicio de sesión](./components/login-flow.md)
- [Tarjeta de inicio de sesión](./components/sign-in-card.md)
- [Tarjeta de verificación MFA](./components/mfa-verify-card.md)
- [Lista de canales de autenticación](./components/auth-channel-list.md)
- [Modos de inicio de sesión](./components/login-modes.md)

## Estado y retroalimentación {icon=bell-ring}
- [Frontera de errores](./components/error-boundary.md)
- [Landing de errores](./components/error-landing.md)
- [Superposición de reporte de errores](./components/error-reporting-overlay.md)
- [Campana de notificaciones](./components/notification-bell.md)
- [Alerta de emergencia](./components/emergency-alert.md)
- [Bandeja de alertas pospuestas](./components/emergency-snooze-tray.md)
- [Estado de conexión](./components/connection-status.md)

## Ventana de puerta de eliminación {icon=trash}
- [Ventana de puerta de eliminación](./components/delete-gate-window.md)
- [Dato de eliminación](./components/delete-fact.md)
- [Desbloqueo serpenteante](./components/serpentine-unlock.md)

## Lienzo y visualización {icon=layout-dashboard}
- [Tablero](./components/board.md)
- [Lienzo en blanco](./components/blank-canvas.md)
- [Lienzo de nodos](./components/node-canvas.md)
- [Tablero Kanban](./components/kanban.md)
- [Lienzo](./components/canvas.md)
- [Carrusel](./components/carousel.md)
- [Gráfico de barras](./components/bar-chart.md)
- [Gráfico de anillo](./components/donut-chart.md)
- [Gráfico de tendencia](./components/trend-chart.md)
- [Mapa de calor de calendario](./components/calendar-heatmap.md)
- [Anillo de medidor](./components/gauge-ring.md)
- [Flujo de uso](./components/usage-flow.md)
- [Cinta de rango](./components/range-ribbon.md)
- [Campo vectorial](./components/vector-field.md)
- [Mapa de árbol](./components/treemap.md)
- [Escenario de mapa de árbol](./components/treemap-stage.md)

## Tablero 3D {icon=boxes}
- [Tablero 3D](./components/board-3d.md)
- [Minimapa 3D](./components/minimap-3d.md)
- [Sistema estelar](./components/star-system.md)

## Multimedia y visores {icon=clapperboard}
- [Reproductor de audio](./components/audio-player.md)
- [Reproductor de vídeo](./components/video-player.md)
- [Barra de zoom](./components/zoom-toolbar.md)
- [Controles de zoom](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## Reproductor multimedia {icon=play}
- [Reproductor multimedia](./components/media-player.md)
- [Barra de control de medios](./components/media-control-bar.md)
- [Deslizador de medios](./components/media-slider.md)
- [Visualizador de medios](./components/media-visualizer.md)

## Visor de imagen {icon=scan-eye}
- [Visor de imagen](./components/image-viewer.md)
- [Minimapa](./components/minimap.md)

## Documentos y código {icon=file-code}
- [Terminal](./components/terminal.md)
- [Visor de diferencias](./components/diff-viewer.md)
- [Resaltado de código](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## Editor de Markdown {icon=file-pen}
- [Editor de Markdown](./components/markdown-editor.md)
- [Renderizador de Markdown](./components/markdown-renderer.md)
- [Diagrama Mermaid](./components/mermaid-diagram.md)
- [Editor de texto enriquecido](./components/rich-text-editor.md)
- [Editor de markdown (Rust)](./components/markdown-editor-rust.md)

## Ventanas y escritorio {icon=app-window}
- [Texto de esquina](./components/corner-text.md)
- [Acople de entrada remota](./components/remote-input-dock.md)
- [Barra de atajos](./components/shortcut-bar.md)
- [Cursor virtual](./components/virtual-cursor.md)
- [Cuadrícula de tejas de acción](./components/action-tile-grid.md)
- [Teclado virtual](./components/virtual-keyboard.md)
- [Panel táctil virtual](./components/virtual-mouse-pad.md)
- [Decoración de tema](./components/theme-decor.md)
- [Fondo de pantalla](./components/wallpaper-backdrop.md)
- [Barra de título](./components/title-bar.md)
- [Controles de ventana](./components/window-controls.md)
- [Ventana de registro](./components/log-window.md)
- [Flotante de depuración](./components/debug-float.md)

## Conmutador de tema {icon=palette}
- [Conmutador de tema](./components/theme-toggle.md)
- [Contenido del panel de tema](./components/theme-panel-content.md)
- [Diálogo de esquema de color](./components/color-scheme-dialog.md)
- [Editor de esquema de color](./components/color-scheme-editor.md)
- [Ajuste de ubicación solar](./components/solar-location-setting.md)
- [Editor de ubicación solar](./components/solar-location-editor.md)

## Host de identificación de pantalla {icon=scan-line}
- [Host de identificación de pantalla](./components/screen-identify.md)
- [Tarjeta de identificación de pantalla](./components/screen-identify-card.md)

## Esqueletos de página {icon=layout-template}
- [Página de tabla de administración](./components/admin-table-page.md)
- [Maestro-detalle](./components/master-detail.md)
- [Cabecera de página](./components/page-header.md)
- [Tarjeta de estadística](./components/stat-card.md)
- [Barra de acciones](./components/action-bar.md)

## Shell de administración {icon=layout-panel-left}
- [Shell de administración](./components/admin-shell.md)
- [Shell de cara](./components/face-shell.md)
- [Cabecera de administración](./components/admin-header.md)
- [Barra de estado](./components/status-bar.md)

## Incorporación y superficies del sistema {icon=compass}
- [Consentimiento de cookies](./components/cookie-consent.md)
- [Tarjeta de modelo](./components/model-card.md)
- [Guía de pasos](./components/step-guide.md)
- [Guía de usuario](./components/user-guide.md)
- [Pantalla de presentación](./components/splash.md)

## Diálogo «Acerca de» {icon=info}
- [Diálogo «Acerca de»](./components/about-modal.md)
- [Cuerpo de «Acerca de»](./components/about-body.md)

## Diálogo de ajustes {icon=settings}
- [Diálogo de ajustes](./components/settings-dialog.md)
- [Cuerpo de ajustes](./components/settings-body.md)
- [Grupo de ajustes](./components/settings-group.md)
- [Subbloque de ajustes](./components/settings-sub.md)
- [Pista de ajustes](./components/settings-hint.md)

<!-- component-nav:end -->
