---
title: 파일 탐색 대화 상자
icon: folder-search
component:
  layer: layer2
  group: fields
  order: 90
  vue: HkFilePicker
  rust: FileBrowserDialog
---

# File Browser Dialog 파일 탐색 대화 상자

`HkFileBrowserDialog`는 파일 선택기 패밀리의 원격 절반입니다. `RemoteFsAdapter` 뒤의 파일 시스템을 탐색하는 넓은 대화 상자로, 복사 경로 버튼이 달린 브레드크럼 경로 막대, 빠른 링크 칩, 파일 관리 동작이 있는 툴바, 리스트/그리드 레이아웃 토글, 확장자 유형 필터, 그리고 취소 / 확인 푸터로 이루어집니다. 어댑터가 유일한 데이터 원천이며, 내부에서 흉내 내는 것은 아무것도 없습니다.

- 값이 **원격** 경로 — 서버 측 디렉터리 트리, 오브젝트 스토어 목록, 다른 머신의 공유 — 이고, 운영자가 직접 입력하는 대신 그곳으로 이동해야 할 때 사용하십시오.
- 보통은 직접 마운트하지 않습니다. [HkFileField](./file-field.md)가 원격 모드에서 이 대화 상자를 마운트하고, [HkFilePickerField](./file-picker-field.md)가 `remote` 백엔드로 마운트합니다. 트리거가 다른 곳에 있거나, 필드 없이 대화 상자의 `confirm` 페이로드를 원할 때 직접 마운트하십시오.
- 실제 `File` 객체를 고르는 로컬 탐색 선택기가 필요하면 [HkFileField](./file-field.md)를 사용하십시오. 대화 상자의 Rust 형태는 아래에 문서화되어 있으며, 읽고 고르는 표면일 뿐입니다.

## 임포트

```tsx
import { HkFileBrowserDialog, type RemoteFsAdapter, type RemoteFileEntry } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileBrowserDialog, FileBrowserLayout, FileBrowserGridSize, FileQuickLink,
                                   // RemoteFileEntry, RemoteEntryKind, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `FileBrowserDialog(FileBrowserDialogProps { … })`입니다. `rsx!` 안에서 모든 prop은 생략할 수 있으며, 닫힌 기본값은 아무것도 렌더링하지 않습니다. `[D]` 패밀리에서 가장 큰 차이가 여기에 있습니다. **어댑터가 사라지고** 호스트가 목록을 공급합니다. Vue는 `RemoteFsAdapter`를 받아 자신의 상태에서 `adapter.list(path)`를 await하는데, tairitsu는 호스트의 promise를 await할 수 없으므로 목록은 가져오기 상태(`loading`, `load_error`)와 함께 `entries`로 들어옵니다. 그리고 Vue의 내부 상태 전부(`currentPath`, `selected`, `viewMode`, `filterExt`)가 각각 제어 prop이 되어 `on_navigate`, `on_selection_change`, `on_view_mode_change`, `on_filter_change`로 되돌아 보고됩니다. 따라서 Vue의 open 감시자가 하던 세션 초기화도 호스트의 일이 됩니다. 미러는 어떤 prop도 초기화하지 않습니다.

## 탐색: 경로 막대, 빠른 링크, 레이아웃 그리고 선택 자체

어댑터 계약은 필수 메서드 하나인 `list(path)`로, 정규화된 `path`와 그 `entries`를 반환합니다. `mkdir` / `rename` / `copy` / `move`는 선택 사항이며, 각 툴바 동작은 대응하는 핸들러가 생기기 전까지 비활성화된 채로 남으므로, 읽기 전용 호스트는 읽기 전용 탐색기를 얻습니다. 항목은 디렉터리를 먼저, 그다음 이름순으로 정렬됩니다. 디렉터리 행은 그 안으로 이동하고, 파일 행은 그 파일을 선택합니다(`multiple`은 토글되며, 단일 선택에서 두 번째 클릭은 선택을 해제합니다). 파일을 더블클릭하면 그 파일만 확인하고 닫히며, 다중 선택 모드에서도 마찬가지입니다.

`pickDirectory`는 대화 상자 전체를 폴더 선택기로 바꿉니다. 행은 이동만 하며, 확인은 현재 나열된 디렉터리를 반환하고 표시 이름으로 말단 이름을 씁니다(`/`는 `/`로 남습니다). `accept`는 유형 필터의 씨앗이 됩니다. 그 확장자들이 필터 옵션이 되고, 파일은 선택된 확장자로 끝나야 하는 반면 디렉터리는 항상 통과합니다. `quickLinks`는 한 번의 클릭으로 이동하는 북마크 칩이고, 경로 막대의 복사 버튼은 토스트와 함께 현재 경로를 클립보드에 씁니다.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const files = [
  { name: "reports", kind: "dir" as const },
  { name: "contract.pdf", kind: "file" as const, size: 820_000 },
];

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: files }),
};

const open = ref(true);

export default () => (
  <HkFileBrowserDialog
    modelValue={open.value}
    adapter={adapter}
    title="Attach a document"
    accept=".pdf,.csv"
    multiple
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onConfirm={() => {}}
  />
);
```

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        title: Some("Attach a document".to_string()),
        current_path: "/srv/data".to_string(),
        entries: entries,
        multiple: true,
        accept: Some(".csv,.pdf".to_string()),
        selected: vec!["contract.pdf".to_string()],
    }
}
```

두 카드 모두 정지 프레임입니다. Vue 카드는 렌더링할 때 실제로 어댑터를 통해 목록을 가져옵니다. Rust 카드는 넘겨받은 목록을 그려 내며 `contract.pdf`가 이미 선택되어 있고, 아무것도 실행하지 않습니다. 스냅숏은 행 핸들러를 실행하지 않습니다. Rust 스냅숏의 유형 필터는 `All`, `.csv`, `.pdf`를 담은 네이티브 `<select>`입니다.

## Rust 부분집합: 읽고 고르기, 호스트 주도

미러는 탐색 표면 — 브레드크럼, 칩, 툴바, 행 또는 타일, 스피너, Retry가 달린 오류 띠, 비어 있음 힌트, 푸터 — 은 유지하고 파일 관리 동작은 뺍니다. 잘라내기, 복사, 붙여넣기, 이름 바꾸기는 각각 비동기 어댑터 변경과 준비 상태(클립보드 항목, 인라인 이름 바꾸기 프롬프트와 그 검증)가 필요한데, 항목 영역은 읽기 전용으로 남고 항상 사용 가능한 Refresh 동작만 있습니다. 유형 필터는 같은 필터 상자 안의 네이티브 `<select>`로 격하됩니다. 미러링된 `Select`는 제어 prop이 두 개 더 필요하기 때문입니다. 복사 경로는 더 이상 클립보드에 쓰지 않고 `on_copy_path`로 경로를 보고하며, 호스트(와 그 토스트)가 판단합니다.

`formatModified`도 지역화할 수 없습니다. Vue는 epoch 밀리초를 `formatDateTime`으로 렌더링하지만, 미러는 넘겨받은 문자열을 그대로 전달하므로 표시 문자열을 넘기십시오. 토스트 없는 크롬 해제는 미러링된 [HkModal](./modal.md)을 탑니다. ✕, 오버레이, Escape는 모두 `on_close`로 끝나며, `on_close`가 연결되지 않으면 프레임은 아예 닫을 수 없습니다.

```hikari rust
let entries = vec![
    RemoteFileEntry { name: "reports".to_string(), kind: RemoteEntryKind::Dir, ..Default::default() },
    RemoteFileEntry { name: "contract.pdf".to_string(), kind: RemoteEntryKind::File, size: Some(820_000), ..Default::default() },
];
rsx! {
    FileBrowserDialog {
        open: true,
        pick_directory: true,
        title: Some("Choose the export folder".to_string()),
        current_path: "/srv/exports/2026-12".to_string(),
        entries: entries,
        quick_links: vec![FileQuickLink { label: "Exports".to_string(), path: "/srv/exports".to_string() }],
    }
}
```

여기서는 푸터 문구가 폴더 표현("Choose this folder")으로 바뀌고, 확인 버튼은 선택 없이도 활성화됩니다. 나열된 폴더가 바로 답이기 때문입니다. 첫 번째 카드의 확인은 대신 `selected` prop으로 활성화됩니다.

## 상호작용

Vue에서도 대화 상자는 완전히 제어됩니다. `modelValue`가 유일한 열림 상태이며, ✕, 오버레이, Escape, 취소는 모두 하나의 `update:modelValue` 채널로 `false`를 발생시킵니다. 확인은 `{ name, path, size }` 항목과 함께 `confirm`을 발생시키고 스스로 닫히며, 폴더 선택은 항목 하나를 발생시킵니다.

```hikari tsx
import { HkFileBrowserDialog, type RemoteFsAdapter } from "@celestia-island/hikari";
import { ref } from "vue";

const tree: Record<string, { name: string; kind: "file" | "dir"; size?: number }[]> = {
  "/": [{ name: "srv", kind: "dir" }],
  "/srv": [{ name: "exports", kind: "dir" }, { name: "contract.pdf", kind: "file", size: 820_000 }],
  "/srv/exports": [{ name: "2026-12", kind: "dir" }],
  "/srv/exports/2026-12": [{ name: "atlas.zip", kind: "file", size: 12_000_000 }],
};

const adapter: RemoteFsAdapter = {
  list: async (path: string) => ({ path, entries: tree[path] ?? [] }),
};

const open = ref(true);
const picked = ref("nothing yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Open browser</button>
    <p style={{ margin: 0, fontSize: "12px" }}>Picked: {picked.value}</p>
    <HkFileBrowserDialog
      modelValue={open.value}
      adapter={adapter}
      title="Attach a document"
      initialPath="/srv"
      accept=".pdf,.zip"
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onConfirm={(files) => { picked.value = files.map((file) => file.path).join(", "); }}
    />
  </div>
);
```

그 루프의 Rust 쪽은 넘겨받은 prop입니다. `current_path`, `entries`, `selected`, `loading`, `load_error`는 호스트의 상태이고 `on_navigate` / `on_selection_change` / `on_confirm`으로 되돌아 기록됩니다. 정지 프레임은 어느 것도 실행하지 않으므로, 카드에는 넘겨준 상태가 그대로 보입니다.

## 접근성

- 대화 상자는 미러링된 `Modal` 프레임입니다. `role="dialog"`, `aria-modal="true"`가 붙고, 접근 가능한 이름은 `title`에서 지역화된 "Browse files" / "Browse folders"로 대체됩니다. Vue는 추가로 Tab을 가두고, 열릴 때 포커스를 옮기며 닫힐 때 복원합니다. `[D]` Rust 프레임은 포커스 관리를 제공하지 않으므로 호스트가 직접 포커스를 배치하고 복원해야 합니다.
- 경로 막대는 `<nav aria-label="Current path">`이고, 그 조상은 버튼이며 현재 구간은 `<span data-current>`입니다. 복사 경로 버튼의 이름은 "Copy path"입니다.
- 모든 파일 행은 `aria-pressed`를 가진 실제 버튼이므로 스크린 리더가 선택 상태를 알립니다. 열 머리는 `aria-hidden="true"`이고, 값은 각 행과 함께 전달됩니다.
- Vue에서는 툴바 동작이 `aria-label`이 붙은 버튼(`title`은 마우스 사용자를 위해 이름을 그대로 반영)이고, 레이아웃 토글은 아이콘 전용 `role="radiogroup"`으로, 각 항목은 `aria-checked`를 가지며 호버 툴팁으로 이름을 알립니다. `[D]` Rust 툴바는 Refresh만 담고 있으며, 유형 필터는 "All"이라는 레이블이 붙은 네이티브 `<select>`입니다. `HkSelect` 대신 평범한 폼 컨트롤입니다.
- 이름 바꾸기 프롬프트는 Enter와 Escape를 삼켜 모달의 Escape 닫기까지 도달하지 않게 합니다. 그 프롬프트가 있는 것은 Vue뿐입니다. Rust 대화 상자는 파일 관리 동작을 미러링하지 않기 때문입니다.
- 로드 실패는 Retry 버튼이 있는 `role="alert"` 띠입니다. 대화 상자가 포커스 이동 없이 스스로를 알리는 유일한 지점입니다.

## 관련 컴포넌트

- [HkFileField](./file-field.md) — 원격 모드에서 이 대화 상자를 마운트하는 항목 값 필드입니다.
- [HkFilePickerField](./file-picker-field.md) — `remote` 백엔드가 이 대화 상자를 마운트하는 경로 필드입니다.
- [File Upload](./file-upload.md) — 대상이 로컬 파일일 때 쓰는, 양쪽 반쪽의 벌거벗은 점선 피커 상자입니다.
- [HkModal](./modal.md) — 두 구현 모두가 이 표면을 담는 창 프레임입니다.
- [HkInput](./input.md) — 탐색이 필요 없는 경로를 위한 평범한 텍스트 필드입니다.
- [HkSliderField](./slider-field.md) — 대화 상자의 입력이 숫자 설정일 때 쓰는, 필드 패밀리의 상자형 행입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `adapter` | `Object as PropType<RemoteFsAdapter>` | — | ✓ |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `initialPath` | `String` | `"/"` | — |
| `quickLinks` | `Array as PropType<FileQuickLink[]>` | `() => []` | — |
| `pickDirectory` | `Boolean` | `false` | — |
| `confirmLabel` | `String` | `undefined` | — |
| `cancelLabel` | `String` | `undefined` | — |
| `viewMode` | `String as PropType<FilePickerViewMode>` | `undefined` | — |
| `defaultViewMode` | `String as PropType<FilePickerViewMode>` | `"list"` | — |
| `gridSize` | `String as PropType<FilePickerGridSize>` | `undefined` | — |
| `defaultGridSize` | `String as PropType<FilePickerGridSize>` | `FILE_PICKER_DEFAULT_GRID_SIZE` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `boolean` |
| `confirm` | `ConfirmedFile[]` |
| `update:viewMode` | `FilePickerViewMode` |
| `update:gridSize` | `FilePickerGridSize` |

### Rust

**속성** — `FileBrowserDialog`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Header title; falls back to the localized default. |
| `current_path` | `String` | `"/".to_string()` | The directory currently listed (Vue: internal `currentPath`, seeded by `initialPath`). |
| `entries` | `Vec<RemoteFileEntry>` | `[]` | The listing, fetched by the host (see the header delta on the adapter). |
| `loading` | `bool` | `false` | Busy flag while the host fetches (Vue: `loading`). |
| `load_error` | `Option<String>` | `None` | Last lister failure message; `None`/empty = healthy (Vue: `loadError`). |
| `selected` | `Vec<String>` | `[]` | Selected entry NAMES (Vue: internal `Set`); directories never select. |
| `multiple` | `bool` | `false` | Allow multi-selection (a file click toggles instead of replacing). |
| `accept` | `Option<String>` | `None` | Native accept string driving the type filter (`.csv,.json`). |
| `filter_ext` | `String` | `""` | Active type filter: `""` = All, otherwise an extension (`.csv`). |
| `view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | Entries layout (Vue: `viewMode` — the controlled list/grid switch). |
| `default_view_mode` | `FileBrowserLayout` | `FileBrowserLayout::List` | &#91;carrier&#93; Vue's uncontrolled starting layout (Vue: `defaultViewMode`, default `list`). |
| `grid_size` | `Option<FileBrowserGridSize>` | `None` | &#91;carrier&#93; Vue's controlled grid-size ladder stop (Vue: `gridSize`, default `undefined`). |
| `default_grid_size` | `FileBrowserGridSize` | `FileBrowserGridSize::Medium` | &#91;carrier&#93; Vue's uncontrolled starting grid-size stop (Vue: `defaultGridSize`, default `medium`). |
| `quick_links` | `Vec<FileQuickLink>` | `[]` | Bookmark chips above the toolbar. |
| `pick_directory` | `bool` | `false` | Directory-picking mode: confirm chooses the folder currently listed (entries only navigate) instead of selecting files. |
| `confirm_label` | `Option<String>` | `None` | — |
| `cancel_label` | `Option<String>` | `None` | — |
| `footer_form` | `Option<Element>` | `None` | Extra form fields rendered ABOVE the footer action buttons (Vue: the `#footerForm` slot). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Fired when the user asks to close (✕ / overlay / Esc / Cancel, and after a confirm). |
| `on_navigate` | `Option<EventHandler<String>>` | `None` | Fired with the requested directory (breadcrumb, chip, or a directory row click). |
| `on_selection_change` | `Option<EventHandler<Vec<String>>>` | `None` | Fired with the whole next selection (a file click). |
| `on_filter_change` | `Option<EventHandler<String>>` | `None` | Fired with the chosen extension filter (or `""` for All). |
| `on_view_mode_change` | `Option<EventHandler<FileBrowserLayout>>` | `None` | Fired with the requested layout. |
| `on_refresh` | `Option<EventHandler<()>>` | `None` | Fired on a Refresh press: the host re-lists the current path. |
| `on_copy_path` | `Option<EventHandler<String>>` | `None` | Fired with the path to copy (the mirror writes no clipboard). |
| `on_confirm` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fired with the confirmed files (Vue: the `confirm` emit). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — 같은 양면 표면을 가진 필드 패밀리의 형제 페이지입니다.
