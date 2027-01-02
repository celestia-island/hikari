- [Hikari](./README.md)

# 가이드
- [아키텍처](./guides/ARCHITECTURE.md)
- [기여 가이드](./guides/CONTRIBUTING.md)
- [애니메이션 시스템](./guides/01-animation-system.md)
- [ClassesBuilder 시스템](./guides/02-classesbuilder-system.md)
- [StyleStringBuilder 시스템](./guides/03-stylestringbuilder-system.md)
- [마이그레이션 가이드](./guides/07-migration-guide.md)
- [의존성 스타일](./guides/dependency_style.md)
- [Font Stacks](./guides/fonts.md)
- [I18n](./guides/i18n.md)
- [정적 에셋 가이드](./guides/static_assets_guide.md)

# 디자인
- [개요](./design/overview.md)
- [페이지 크롬: 액션 바 문법](./design/page-chrome.md)
- [독 배치: pin과 ride](./design/dock-placement.md)
- [알림 센터: 닫힘 문법](./design/notification-center.md)
- [파일 피커: 패밀리 유일의 브라우징 서피스](./design/file-picker.md)

# 컨텍스트
- [개요](./context/overview.md)
- [스크롤: 하나의 스코프, 하나의 중재자](./context/scroll.md)
- [클립보드: 패밀리 유일의 컨텍스트](./context/clipboard.md)
- [소프트 내비게이션: 패밀리 유일의 라우터 컨텍스트](./context/soft-navigation.md)
- [i18n: 로케일 컨텍스트](./context/i18n.md)
- [테마: 문서 컨텍스트와 그 폰트](./context/theme.md)
- [토스트와 오버레이: 피드백 컨텍스트](./context/toast-and-overlays.md)
- [프레임과 타이머 버스: 공유 스케줄러](./context/frame-bus.md)
- [하이퍼링크: 패밀리 유일의 코디네이터](./context/hyperlink.md)

# 시스템
- [개요](./system/overview.md)
- [애니메이션](./system/animation.md)
- [아이콘](./system/icons.md)
- [팔레트](./system/palette.md)
- [테마](./system/theme.md)

<!-- component-nav:start -->
# 기본 컴포넌트 {icon=component}
## 버튼과 동작 {icon=pointer}
- [버튼](./components/button.md)
- [아이콘 버튼](./components/icon-button.md)
- [아이콘 버튼 그룹](./components/icon-button-group.md)
- [부유형 동작 버튼](./components/fab.md)
- [추가 타일](./components/add-tile.md)
- [보조 인셋](./components/supplement-inset.md)
- [인증 제출 버튼](./components/auth-submit-button.md)
- [SSO 로그인 버튼](./components/auth-sso-button.md)
- [호버 시 드러나는 동작](./components/hover-reveal-action.md)
- [아바타 버튼](./components/avatar-button.md)

## 텍스트 입력 {icon=text-cursor-input}
- [입력 필드](./components/input.md)
- [여러 줄 텍스트](./components/textarea.md)
- [검색 입력 필드](./components/search-input.md)
- [숫자 입력](./components/number-input.md)
- [전화번호 입력](./components/phone-input.md)
- [OTP 입력](./components/otp-input.md)
- [금액 입력](./components/money-input.md)
- [토큰 입력 필드](./components/token-input.md)
- [태그 입력 필드](./components/tag-input.md)
- [템플릿 필드](./components/template-field.md)
- [템플릿 텍스트](./components/template-text.md)
- [플레이스홀더 마키](./components/placeholder-marquee.md)
- [비밀번호 표면](./components/password-surface.md)
- [숫자 스텝퍼](./components/number-steppers.md)

## 선택 컨트롤 {icon=circle-check}
- [체크박스](./components/checkbox.md)
- [라디오](./components/radio.md)
- [스위치](./components/switch.md)
- [슬라이더](./components/slider.md)
- [셀렉트](./components/select.md)
- [색상 선택기](./components/color-picker.md)
- [필 토글 그룹](./components/pill-toggle-group.md)

## 데이터 표시 {icon=eye}
- [아바타](./components/avatar.md)
- [배지](./components/badge.md)
- [카드](./components/card.md)
- [태그](./components/tag.md)
- [태그 (Rust 버전)](./components/tag-rust.md)
- [모서리 배지](./components/corner-badge.md)
- [아이콘 칩](./components/icon-chip.md)
- [태그 점 행](./components/tag-dot-row.md)
- [상태 필](./components/status-pill.md)
- [상태 행](./components/status-row.md)
- [날짜 태그](./components/date-tag.md)
- [레이트 태그](./components/rate-tag.md)
- [카운트다운 숫자](./components/countdown-digit.md)
- [카운트다운 수치](./components/countdown-number.md)
- [롤링 숫자](./components/rolling-number.md)
- [가격](./components/price.md)
- [비율 막대](./components/share-bar.md)
- [복사 배지](./components/copy-badge.md)
- [QR 코드](./components/qr-code.md)

## 텍스트와 아이콘 {icon=type}
- [아이콘](./components/icon.md)
- [로고](./components/logo.md)
- [로고 (Rust 버전)](./components/logo-rust.md)
- [키보드 키](./components/kbd.md)
- [레이블](./components/label.md)
- [인용](./components/quote.md)
- [화살표](./components/arrow.md)

## 피드백 {icon=info}
- [알림](./components/alert.md)
- [진행 바](./components/progress-bar.md)
- [진행 링](./components/progress-ring.md)
- [스피너](./components/spinner.md)
- [로딩 베일](./components/loading-veil.md)
- [스켈레톤](./components/skeleton.md)
- [스켈레톤 리스트](./components/skeleton-list.md)
- [빈 상태](./components/empty-state.md)

# 복합 컴포넌트 {icon=blocks}
## 스크롤과 레이아웃 {icon=rows-3}
- [스크롤 컨테이너](./components/scroll-container.md)
- [스크롤 핀](./components/scroll-pin.md)
- [스크롤 진행 도크](./components/scroll-progress-dock.md)
- [가장자리 글로우](./components/edge-glow.md)
- [구분선](./components/divider.md)
- [섹션 카드](./components/section-card.md)
- [섹션 헤더](./components/section-header.md)
- [독 바](./components/dock-bar.md)
- [워터폴](./components/waterfall.md)
- [메이슨리](./components/masonry.md)

## 내비게이션 {icon=navigation}
- [브레드크럼](./components/breadcrumb.md)
- [내비게이션 항목](./components/nav-item.md)
- [내비게이션 사이드바](./components/nav-sidebar.md)
- [사이드바](./components/sidebar.md)
- [사이드바 레일 토글](./components/sidebar-rail-toggle.md)
- [사이드바 레일 스왑](./components/sidebar-rail-swap.md)
- [모달 브레드크럼](./components/modal-breadcrumb.md)
- [스텝 플로우](./components/step-flow.md)
- [타임라인](./components/timeline.md)
- [브레드크럼 (Rust 버전)](./components/breadcrumb-rust.md)
- [사이드바 (Rust 버전)](./components/sidebar-rust.md)

## 메뉴와 탭 {icon=list}
- [탭](./components/tabs.md)
- [탭 (Rust 버전)](./components/tabs-rust.md)
- [메뉴](./components/menu.md)
- [메뉴 (Rust 버전)](./components/menu-rust.md)
- [메뉴 패널](./components/menu-panel.md)
- [메뉴 동작 항목](./components/menu-action-item.md)
- [메뉴 정체성 항목](./components/menu-identity-item.md)
- [메뉴 섹션](./components/menu-section.md)
- [적응형 탭](./components/adaptive-tabs.md)
- [확장 패널](./components/expansion-panel.md)

## 테이블과 목록 {icon=table}
- [테이블](./components/table.md)
- [편집 가능 테이블](./components/editable-table.md)
- [카드 리스트](./components/card-list.md)
- [데이터 테이블](./components/data-table.md)
- [리스트 행](./components/list-row.md)
- [행 동작](./components/row-actions.md)
- [더 보기](./components/load-more.md)
- [무한 꼬리](./components/infinite-tail.md)
- [드래그 가능 리스트](./components/draggable-list.md)
- [드래그 가능 그리드](./components/draggable-grid.md)
- [윈도 항목](./components/windowed-item.md)
- [필터 모음](./components/filter-bar.md)
- [필터 패널](./components/filter-panel.md)
- [페이지네이션](./components/pagination.md)
- [필터 트리거](./components/filter-trigger.md)
- [검색 트리거](./components/search-trigger.md)
- [필터 칩](./components/filter-chip.md)
- [드래그 레이어](./components/drag-layer.md)

## 트리 {icon=list-tree}
- [트리](./components/tree.md)
- [JSON 트리](./components/json-tree.md)
- [트리 노드](./components/tree-node.md)
- [접기](./components/collapse.md)
- [가상 트리](./components/virtual-tree.md)
- [드래그 앤 드롭 트리](./components/drag-drop-tree.md)

## 파일 및 복합 필드 {icon=file-input}
- [파일 필드](./components/file-field.md)
- [파일 선택기 필드](./components/file-picker-field.md)
- [파일 탐색 대화 상자](./components/file-browser-dialog.md)
- [파일 업로드](./components/file-upload.md)
- [슬라이더 필드](./components/slider-field.md)
- [다국어 입력 필드](./components/localized-input.md)
- [이미지 미리 보기](./components/image-preview.md)
- [첨부 스트립](./components/attachment-strip.md)
- [날짜 및 시간 필드](./components/date-time-field.md)

## 대화상자와 서랍 {icon=panel-top-open}
- [모달](./components/modal.md)
- [적응형 대화 상자](./components/adaptive-dialog.md)
- [확인 대화 상자](./components/confirm-dialog.md)
- [서랍](./components/drawer.md)
- [진행 대화 상자](./components/progress-dialog.md)
- [메시지 상자](./components/message-box.md)
- [이미지 라이트박스](./components/image-lightbox.md)
- [약관 모달](./components/protocol-modal.md)
- [키워드 검색 모달](./components/keyword-search-modal.md)
- [비밀 값 표시 모달](./components/secret-reveal-modal.md)

## 팝오버와 토스트 {icon=message-square}
- [팝오버](./components/popover.md)
- [툴팁](./components/tooltip.md)
- [컨텍스트 메뉴 프로바이더](./components/context-menu-provider.md)
- [플로팅 레이어](./components/floating-layer.md)
- [앰비언트 레이어](./components/ambient-layer.md)
- [셀렉트 패널](./components/select-panel.md)
- [팝업 선택기](./components/popup-select.md)
- [토스트](./components/toast.md)
- [차단 토스트](./components/blocking-toast.md)
- [상시 토스트](./components/persistent-toast.md)
- [상시 토스트 그룹](./components/persistent-toast-group.md)
- [터치 힌트 바](./components/touch-hint-bar.md)
- [포털 공급자](./components/portal-provider.md)

## 모션과 전환 {icon=sparkles}
- [크로스페이드](./components/crossfade.md)
- [방향 전환](./components/directional-swap.md)
- [전환 컨테이너](./components/transition-container.md)
- [리스트 전환](./components/list-transition.md)
- [단계 전환](./components/phase-transition.md)
- [패널 유지자](./components/pane-holder.md)
- [글로우](./components/glow.md)

# 업무 컴포넌트 {icon=briefcase}
## 인증 및 로그인 {icon=shield-check}
- [인증 카드](./components/auth-card.md)
- [인증 화면](./components/auth-screen.md)
- [인증 핸드오프](./components/auth-handoff.md)
- [캡차 위젯](./components/captcha-widget.md)
- [캡차 모달](./components/captcha-modal.md)

## 로그인 흐름 {icon=log-in}
- [로그인 흐름](./components/login-flow.md)
- [로그인 카드](./components/sign-in-card.md)
- [2단계 인증 확인 카드](./components/mfa-verify-card.md)
- [인증 채널 목록](./components/auth-channel-list.md)
- [로그인 모드](./components/login-modes.md)

## 상태 및 피드백 {icon=bell-ring}
- [에러 경계](./components/error-boundary.md)
- [에러 랜딩](./components/error-landing.md)
- [에러 보고 오버레이](./components/error-reporting-overlay.md)
- [알림 종](./components/notification-bell.md)
- [긴급 경보](./components/emergency-alert.md)
- [긴급 스누즈 트레이](./components/emergency-snooze-tray.md)
- [연결 상태](./components/connection-status.md)

## 게이트 창 {icon=trash}
- [게이트 창](./components/delete-gate-window.md)
- [삭제 사실](./components/delete-fact.md)
- [구불구불 잠금 해제](./components/serpentine-unlock.md)

## 캔버스 및 시각화 {icon=layout-dashboard}
- [보드](./components/board.md)
- [빈 캔버스](./components/blank-canvas.md)
- [노드 캔버스](./components/node-canvas.md)
- [칸반](./components/kanban.md)
- [캔버스](./components/canvas.md)
- [캐러셀](./components/carousel.md)
- [막대 차트](./components/bar-chart.md)
- [도넛 차트](./components/donut-chart.md)
- [추세 차트](./components/trend-chart.md)
- [달력 히트맵](./components/calendar-heatmap.md)
- [게이지 링](./components/gauge-ring.md)
- [사용 흐름](./components/usage-flow.md)
- [범위 리본](./components/range-ribbon.md)
- [벡터 필드](./components/vector-field.md)
- [트리맵](./components/treemap.md)
- [트리맵 스테이지](./components/treemap-stage.md)

## 3D 보드 {icon=boxes}
- [3D 보드](./components/board-3d.md)
- [3차원 미니맵](./components/minimap-3d.md)
- [스타 시스템](./components/star-system.md)

## 미디어 및 뷰어 {icon=clapperboard}
- [오디오 플레이어](./components/audio-player.md)
- [비디오 플레이어](./components/video-player.md)
- [줌 툴바](./components/zoom-toolbar.md)
- [줌 컨트롤](./components/zoom-controls.md)
- [ImageAnnotator](./components/image-annotator.md)
- [ImageMarkerLayer](./components/image-marker-layer.md)

## 미디어 플레이어 {icon=play}
- [미디어 플레이어](./components/media-player.md)
- [미디어 컨트롤 바](./components/media-control-bar.md)
- [미디어 슬라이더](./components/media-slider.md)
- [미디어 시각화](./components/media-visualizer.md)

## 이미지 뷰어 {icon=scan-eye}
- [이미지 뷰어](./components/image-viewer.md)
- [미니맵](./components/minimap.md)

## 문서 및 코드 {icon=file-code}
- [터미널](./components/terminal.md)
- [차이 보기](./components/diff-viewer.md)
- [코드 하이라이트](./components/code-highlight.md)
- [CodeEditor](./components/code-editor.md)

## 마크다운 편집기 {icon=file-pen}
- [마크다운 편집기](./components/markdown-editor.md)
- [마크다운 렌더러](./components/markdown-renderer.md)
- [머메이드 다이어그램](./components/mermaid-diagram.md)
- [리치 텍스트 에디터](./components/rich-text-editor.md)
- [마크다운 편집기 (Rust 버전)](./components/markdown-editor-rust.md)

## 창 및 데스크톱 {icon=app-window}
- [모서리 텍스트](./components/corner-text.md)
- [원격 입력 독](./components/remote-input-dock.md)
- [단축키 바](./components/shortcut-bar.md)
- [가상 커서](./components/virtual-cursor.md)
- [동작 타일 그리드](./components/action-tile-grid.md)
- [가상 키보드](./components/virtual-keyboard.md)
- [가상 마우스 패드](./components/virtual-mouse-pad.md)
- [테마 데코](./components/theme-decor.md)
- [배경화면 백드롭](./components/wallpaper-backdrop.md)
- [제목 표시줄](./components/title-bar.md)
- [창 컨트롤](./components/window-controls.md)
- [로그 창](./components/log-window.md)
- [디버그 플로팅 창](./components/debug-float.md)

## 테마 토글 {icon=palette}
- [테마 토글](./components/theme-toggle.md)
- [테마 패널 콘텐츠](./components/theme-panel-content.md)
- [색 구성표 대화 상자](./components/color-scheme-dialog.md)
- [색 구성표 편집기](./components/color-scheme-editor.md)
- [일광 위치 설정](./components/solar-location-setting.md)
- [일광 위치 편집기](./components/solar-location-editor.md)

## 화면 식별 호스트 {icon=scan-line}
- [화면 식별 호스트](./components/screen-identify.md)
- [화면 식별 카드](./components/screen-identify-card.md)

## 페이지 골격 {icon=layout-template}
- [관리자 테이블 페이지](./components/admin-table-page.md)
- [마스터-디테일](./components/master-detail.md)
- [페이지 헤더](./components/page-header.md)
- [통계 카드](./components/stat-card.md)
- [액션 바](./components/action-bar.md)

## 관리자 셸 {icon=layout-panel-left}
- [관리자 셸](./components/admin-shell.md)
- [페이스 셰](./components/face-shell.md)
- [관리자 헤더](./components/admin-header.md)
- [상태 바](./components/status-bar.md)

## 온보딩 및 시스템 화면 {icon=compass}
- [쿠키 동의](./components/cookie-consent.md)
- [모델 카드](./components/model-card.md)
- [단계 안내](./components/step-guide.md)
- [사용자 가이드](./components/user-guide.md)
- [스플래시](./components/splash.md)

## 정보 모달 {icon=info}
- [정보 모달](./components/about-modal.md)
- [정보 본문](./components/about-body.md)

## 설정 대화 상자 {icon=settings}
- [설정 대화 상자](./components/settings-dialog.md)
- [설정 본문](./components/settings-body.md)
- [설정 그룹](./components/settings-group.md)
- [설정 하위 블록](./components/settings-sub.md)
- [설정 힌트](./components/settings-hint.md)

<!-- component-nav:end -->
