- [Hikari](./README.md)

# Guides
- [Architecture](./guides/ARCHITECTURE.md)
- [Contribution](./guides/CONTRIBUTING.md)
- [Système d'animation](./guides/01-animation-system.md)
- [Système ClassesBuilder](./guides/02-classesbuilder-system.md)
- [Système StyleStringBuilder](./guides/03-stylestringbuilder-system.md)
- [Guide de migration](./guides/07-migration-guide.md)
- [Style des dépendances](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [Guide des ressources statiques](./guides/static_assets_guide.md)

# Design
- [Vue d'ensemble](./design/overview.md)
- [Chrome de page : la grammaire de la barre d'actions](./design/page-chrome.md)
- [Placement des docks : pin ou ride](./design/dock-placement.md)
- [Centre de notifications : la grammaire du rejet](./design/notification-center.md)
- [Le sélecteur de fichiers : une seule surface pour la famille](./design/file-picker.md)

# Contextes
- [Vue d'ensemble](./context/overview.md)
- [Défilement : une portée, un arbitre](./context/scroll.md)
- [Le presse-papiers : un seul contexte pour la famille](./context/clipboard.md)
- [Navigation douce : un seul contexte de routeur pour la famille](./context/soft-navigation.md)
- [i18n : le contexte de locale](./context/i18n.md)
- [Thème : le contexte du document et ses polices](./context/theme.md)
- [Notifications et surcouches : les contextes de retour](./context/toast-and-overlays.md)
- [Bus d'images et bus de minutage : les planificateurs partagés](./context/frame-bus.md)
- [Hyperliens : un coordinateur pour la famille](./context/hyperlink.md)

# Système
- [Vue d'ensemble](./system/overview.md)
- [Animation](./system/animation.md)
- [Icônes](./system/icons.md)
- [Palette](./system/palette.md)
- [Thème](./system/theme.md)

<!-- component-nav:start -->
# Composants de base {icon=component}
## Boutons et actions {icon=pointer}
- [Bouton](./components/button.md)
- [Bouton à icône](./components/icon-button.md)
- [Groupe de boutons à icône](./components/icon-button-group.md)
- [Bouton d'action flottant](./components/fab.md)
- [Ajout](./components/add-tile.md)
- [Encart complémentaire](./components/supplement-inset.md)
- [Bouton de soumission](./components/auth-submit-button.md)
- [Bouton SSO](./components/auth-sso-button.md)
- [Action révélée au survol](./components/hover-reveal-action.md)
- [Bouton avatar](./components/avatar-button.md)

## Saisie de texte {icon=text-cursor-input}
- [Champ de saisie](./components/input.md)
- [Zone de texte](./components/textarea.md)
- [Champ de recherche](./components/search-input.md)
- [Champ numérique](./components/number-input.md)
- [Champ téléphone](./components/phone-input.md)
- [Champ OTP](./components/otp-input.md)
- [Champ monétaire](./components/money-input.md)
- [Champ de jetons](./components/token-input.md)
- [Champ d'étiquettes](./components/tag-input.md)
- [Champ de gabarit](./components/template-field.md)
- [Texte de gabarit](./components/template-text.md)
- [Bandeau substitut défilant](./components/placeholder-marquee.md)
- [Surface de mot de passe](./components/password-surface.md)
- [Pas à pas numérique](./components/number-steppers.md)

## Contrôles de choix {icon=circle-check}
- [Case à cocher](./components/checkbox.md)
- [Bouton radio](./components/radio.md)
- [Interrupteur](./components/switch.md)
- [Curseur](./components/slider.md)
- [Sélecteur](./components/select.md)
- [Sélecteur de couleur](./components/color-picker.md)
- [Groupe de bascules en pastilles](./components/pill-toggle-group.md)

## Affichage de données {icon=eye}
- [Avatar](./components/avatar.md)
- [Pastille](./components/badge.md)
- [Carte](./components/card.md)
- [Étiquette](./components/tag.md)
- [Étiquette (Rust)](./components/tag-rust.md)
- [Pastille d'angle](./components/corner-badge.md)
- [Puce à icône](./components/icon-chip.md)
- [Ligne d'étiquettes à points](./components/tag-dot-row.md)
- [Pastille d'état](./components/status-pill.md)
- [Ligne d'état](./components/status-row.md)
- [Étiquette de date](./components/date-tag.md)
- [Étiquette de débit](./components/rate-tag.md)
- [Chiffre de compte à rebours](./components/countdown-digit.md)
- [Nombre de compte à rebours](./components/countdown-number.md)
- [Nombre roulant](./components/rolling-number.md)
- [Prix](./components/price.md)
- [Barre de partage](./components/share-bar.md)
- [Pastille de copie](./components/copy-badge.md)
- [Code QR](./components/qr-code.md)

## Texte et icônes {icon=type}
- [Icône](./components/icon.md)
- [Logo](./components/logo.md)
- [Logo (Rust)](./components/logo-rust.md)
- [Touche clavier](./components/kbd.md)
- [Étiquette](./components/label.md)
- [Citation](./components/quote.md)
- [Flèche](./components/arrow.md)

## Retour d'information {icon=info}
- [Alerte](./components/alert.md)
- [Barre de progression](./components/progress-bar.md)
- [Anneau de progression](./components/progress-ring.md)
- [Indicateur de chargement](./components/spinner.md)
- [Voile de chargement](./components/loading-veil.md)
- [Squelette](./components/skeleton.md)
- [Liste squelette](./components/skeleton-list.md)
- [État vide](./components/empty-state.md)

# Composants composites {icon=blocks}
## Défilement et mise en page {icon=rows-3}
- [Conteneur de défilement](./components/scroll-container.md)
- [Point d'ancrage de défilement](./components/scroll-pin.md)
- [Ancrage de progression de défilement](./components/scroll-progress-dock.md)
- [Lueur de bord](./components/edge-glow.md)
- [Séparateur](./components/divider.md)
- [Carte de section](./components/section-card.md)
- [En-tête de section](./components/section-header.md)
- [Barre d'ancrage](./components/dock-bar.md)
- [Cascade](./components/waterfall.md)
- [Mosaïque](./components/masonry.md)

## Navigation {icon=navigation}
- [Fil d'Ariane](./components/breadcrumb.md)
- [Élément de navigation](./components/nav-item.md)
- [Barre latérale de navigation](./components/nav-sidebar.md)
- [Barre latérale](./components/sidebar.md)
- [Bascule du rail latéral](./components/sidebar-rail-toggle.md)
- [Bascule rail/barre latérale](./components/sidebar-rail-swap.md)
- [Fil d'Ariane du dialogue](./components/modal-breadcrumb.md)
- [Flux par étapes](./components/step-flow.md)
- [Chronologie](./components/timeline.md)
- [Fil d'Ariane (Rust)](./components/breadcrumb-rust.md)
- [Barre latérale (Rust)](./components/sidebar-rust.md)

## Menus et onglets {icon=list}
- [Onglets](./components/tabs.md)
- [Onglets (Rust)](./components/tabs-rust.md)
- [Menu](./components/menu.md)
- [Menu (Rust)](./components/menu-rust.md)
- [Panneau de menu](./components/menu-panel.md)
- [Élément d'action de menu](./components/menu-action-item.md)
- [Élément d'identité de menu](./components/menu-identity-item.md)
- [Section de menu](./components/menu-section.md)
- [Onglets adaptatifs](./components/adaptive-tabs.md)
- [Panneau dépliant](./components/expansion-panel.md)

## Tableaux et listes {icon=table}
- [Tableau](./components/table.md)
- [Tableau éditable](./components/editable-table.md)
- [Liste de cartes](./components/card-list.md)
- [Table de données](./components/data-table.md)
- [Ligne de liste](./components/list-row.md)
- [Actions de ligne](./components/row-actions.md)
- [Charger plus](./components/load-more.md)
- [Défilement infini](./components/infinite-tail.md)
- [Liste déplaçable](./components/draggable-list.md)
- [Grille déplaçable](./components/draggable-grid.md)
- [Élément en fenêtre](./components/windowed-item.md)
- [Barre de filtres](./components/filter-bar.md)
- [Panneau de filtres](./components/filter-panel.md)
- [Pagination](./components/pagination.md)
- [Déclencheur de filtre](./components/filter-trigger.md)
- [Déclencheur de recherche](./components/search-trigger.md)
- [Puce de filtre](./components/filter-chip.md)
- [Couche de glisser](./components/drag-layer.md)

## Arborescences {icon=list-tree}
- [Arborescence](./components/tree.md)
- [Arborescence JSON](./components/json-tree.md)
- [Nœud d'arborescence](./components/tree-node.md)
- [Repli](./components/collapse.md)
- [Arborescence virtuelle](./components/virtual-tree.md)
- [Arborescence par glisser-déposer](./components/drag-drop-tree.md)

## Champs fichier et composés {icon=file-input}
- [Champ fichier](./components/file-field.md)
- [Champ de sélection de fichier](./components/file-picker-field.md)
- [Dialogue de navigation de fichiers](./components/file-browser-dialog.md)
- [Téléversement de fichier](./components/file-upload.md)
- [Champ curseur](./components/slider-field.md)
- [Champ localisé](./components/localized-input.md)
- [Aperçu](./components/image-preview.md)
- [Bande de pièces jointes](./components/attachment-strip.md)
- [Champ date et heure](./components/date-time-field.md)

## Dialogues et tiroirs {icon=panel-top-open}
- [Dialogue](./components/modal.md)
- [Dialogue adaptatif](./components/adaptive-dialog.md)
- [Dialogue de confirmation](./components/confirm-dialog.md)
- [Tiroir](./components/drawer.md)
- [Dialogue de progression](./components/progress-dialog.md)
- [Boîte de message](./components/message-box.md)
- [Visionneuse plein écran](./components/image-lightbox.md)
- [Dialogue de protocole](./components/protocol-modal.md)
- [Dialogue de recherche par mot-clé](./components/keyword-search-modal.md)
- [Dialogue de révélation de secret](./components/secret-reveal-modal.md)

## Infobulles et notifications {icon=message-square}
- [Popover](./components/popover.md)
- [Infobulle](./components/tooltip.md)
- [Fournisseur de menu contextuel](./components/context-menu-provider.md)
- [Couche flottante](./components/floating-layer.md)
- [Couche ambiante](./components/ambient-layer.md)
- [Panneau de sélection](./components/select-panel.md)
- [Sélection en fenêtre](./components/popup-select.md)
- [Notification](./components/toast.md)
- [Notification bloquante](./components/blocking-toast.md)
- [Notification persistante](./components/persistent-toast.md)
- [Groupe de notifications persistantes](./components/persistent-toast-group.md)
- [Barre d'indications tactiles](./components/touch-hint-bar.md)
- [Fournisseur de portail](./components/portal-provider.md)

## Mouvement et transitions {icon=sparkles}
- [Fondu enchaîné](./components/crossfade.md)
- [Bascule directionnelle](./components/directional-swap.md)
- [Conteneur de transition](./components/transition-container.md)
- [Transition de liste](./components/list-transition.md)
- [Transition de phase](./components/phase-transition.md)
- [Support de volets](./components/pane-holder.md)
- [Lueur](./components/glow.md)

# Composants métier {icon=briefcase}
## Authentification et identité {icon=shield-check}
- [Carte d'authentification](./components/auth-card.md)
- [Écran d'authentification](./components/auth-screen.md)
- [Passation d'authentification](./components/auth-handoff.md)
- [Composant CAPTCHA](./components/captcha-widget.md)
- [Dialogue CAPTCHA](./components/captcha-modal.md)

## Parcours de connexion {icon=log-in}
- [Parcours de connexion](./components/login-flow.md)
- [Carte de connexion](./components/sign-in-card.md)
- [Carte de vérification MFA](./components/mfa-verify-card.md)
- [Liste de canaux d'authentification](./components/auth-channel-list.md)
- [Modes de connexion](./components/login-modes.md)

## État et retour d'information {icon=bell-ring}
- [Frontière d'erreur](./components/error-boundary.md)
- [Page d'erreur](./components/error-landing.md)
- [Surcouche de rapport d'erreur](./components/error-reporting-overlay.md)
- [Cloche de notifications](./components/notification-bell.md)
- [Alerte d'urgence](./components/emergency-alert.md)
- [Bandeau de report d'urgence](./components/emergency-snooze-tray.md)
- [État de connexion](./components/connection-status.md)

## Fenêtre de garde de suppression {icon=trash}
- [Fenêtre de garde de suppression](./components/delete-gate-window.md)
- [Confirmation de suppression](./components/delete-fact.md)
- [Déverrouillage serpentin](./components/serpentine-unlock.md)

## Canevas et visualisation {icon=layout-dashboard}
- [Tableau](./components/board.md)
- [Canevas vierge](./components/blank-canvas.md)
- [Canevas de nœuds](./components/node-canvas.md)
- [Tableau kanban](./components/kanban.md)
- [Canevas](./components/canvas.md)
- [Carrousel](./components/carousel.md)
- [Diagramme à barres](./components/bar-chart.md)
- [Diagramme en anneau](./components/donut-chart.md)
- [Diagramme de tendance](./components/trend-chart.md)
- [Carte thermique calendaire](./components/calendar-heatmap.md)
- [Anneau de jauge](./components/gauge-ring.md)
- [Flux d'usage](./components/usage-flow.md)
- [Ruban d'intervalle](./components/range-ribbon.md)
- [Champ vectoriel](./components/vector-field.md)
- [Carte proportionnelle](./components/treemap.md)
- [Scène de carte proportionnelle](./components/treemap-stage.md)

## Tableau 3D {icon=boxes}
- [Tableau 3D](./components/board-3d.md)
- [Mini-carte 3D](./components/minimap-3d.md)
- [Système stellaire](./components/star-system.md)

## Média et visionneuses {icon=clapperboard}
- [Lecteur audio](./components/audio-player.md)
- [Lecteur vidéo](./components/video-player.md)
- [Barre d'outils de zoom](./components/zoom-toolbar.md)
- [Contrôles de zoom](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## Lecteur multimédia {icon=play}
- [Lecteur multimédia](./components/media-player.md)
- [Barre de commandes média](./components/media-control-bar.md)
- [Curseur multimédia](./components/media-slider.md)
- [Visualiseur multimédia](./components/media-visualizer.md)

## Visionneuse d'image {icon=scan-eye}
- [Visionneuse d'image](./components/image-viewer.md)
- [Mini-carte](./components/minimap.md)

## Documents et code {icon=file-code}
- [Terminal](./components/terminal.md)
- [Visionneuse de différences](./components/diff-viewer.md)
- [Coloration de code](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## Éditeur Markdown {icon=file-pen}
- [Éditeur Markdown](./components/markdown-editor.md)
- [Moteur de rendu Markdown](./components/markdown-renderer.md)
- [Diagramme Mermaid](./components/mermaid-diagram.md)
- [Éditeur de texte enrichi](./components/rich-text-editor.md)
- [Éditeur Markdown (Rust)](./components/markdown-editor-rust.md)

## Fenêtres et bureau {icon=app-window}
- [Texte d'angle](./components/corner-text.md)
- [Ancrage de saisie distante](./components/remote-input-dock.md)
- [Barre de raccourcis](./components/shortcut-bar.md)
- [Curseur virtuel](./components/virtual-cursor.md)
- [Grille de tuiles d'action](./components/action-tile-grid.md)
- [Clavier virtuel](./components/virtual-keyboard.md)
- [Pavé tactile virtuel](./components/virtual-mouse-pad.md)
- [Décor de thème](./components/theme-decor.md)
- [Fond d'écran](./components/wallpaper-backdrop.md)
- [Barre de titre](./components/title-bar.md)
- [Contrôles de fenêtre](./components/window-controls.md)
- [Fenêtre de journal](./components/log-window.md)
- [Fenêtre de débogage](./components/debug-float.md)

## Bascule de thème {icon=palette}
- [Bascule de thème](./components/theme-toggle.md)
- [Contenu du panneau de thème](./components/theme-panel-content.md)
- [Dialogue de jeu de couleurs](./components/color-scheme-dialog.md)
- [Éditeur de jeu de couleurs](./components/color-scheme-editor.md)
- [Réglage de lieu solaire](./components/solar-location-setting.md)
- [Éditeur de lieu solaire](./components/solar-location-editor.md)

## Identification d'écran {icon=scan-line}
- [Identification d'écran](./components/screen-identify.md)
- [Carte d'identification d'écran](./components/screen-identify-card.md)

## Squelettes de page {icon=layout-template}
- [Page de tableau d'administration](./components/admin-table-page.md)
- [Maître-détail](./components/master-detail.md)
- [En-tête de page](./components/page-header.md)
- [Carte de statistique](./components/stat-card.md)
- [Barre d'actions](./components/action-bar.md)

## Coquille d'administration {icon=layout-panel-left}
- [Coquille d'administration](./components/admin-shell.md)
- [Coquille de face](./components/face-shell.md)
- [En-tête d'administration](./components/admin-header.md)
- [Barre d'état](./components/status-bar.md)

## Intégration et surfaces système {icon=compass}
- [Consentement aux cookies](./components/cookie-consent.md)
- [Carte de modèle](./components/model-card.md)
- [Guide par étapes](./components/step-guide.md)
- [Guide utilisateur](./components/user-guide.md)
- [Écran de démarrage](./components/splash.md)

## Dialogue À propos {icon=info}
- [Dialogue À propos](./components/about-modal.md)
- [Corps À propos](./components/about-body.md)

## Dialogue de réglages {icon=settings}
- [Dialogue de réglages](./components/settings-dialog.md)
- [Corps des réglages](./components/settings-body.md)
- [Groupe de réglages](./components/settings-group.md)
- [Sous-réglages](./components/settings-sub.md)
- [Indication de réglage](./components/settings-hint.md)

<!-- component-nav:end -->
