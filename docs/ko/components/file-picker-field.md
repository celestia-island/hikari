---
title: File Picker Field 파일 선택기 필드
icon: folder-open
component:
  layer: layer2
  group: fields
  order: 80
  vue: HkFilePickerField
  rust: FilePickerField
---

# File Picker Field 파일 선택기 필드

`HkFilePickerField`는 [HkFileField](./file-field.md)의 경로 값 쪽 형제입니다. 하나의 테두리 상자 안에 오른쪽 끝에 붙은 폴더 배지, 편집 가능한 텍스트 입력, 찾아보기 버튼이 있고, 위에는 캡션이, 아래에는 메시지 줄이 있습니다. 파일 필드가 항목을 돌려주는 곳에서, 이 필드는 운영자가 직접 입력할 수도 있는 **경로 문자열**을 담습니다.

- 값이 페이로드가 아니라 위치일 때 사용하십시오. 워크스페이스 루트, 내보내기 디렉터리, 설정 파일 경로 같은 것입니다.
- Vue 쪽에서 이 필드는 스스로 선택기를 열지 않고, 백엔드에 요청합니다. `backend`로 세 가지 백엔드를 지정할 수 있습니다. `hook`(호스트가 경로를 해석), `remote`(어댑터 위의 내장 [HkFileBrowserDialog](./file-browser-dialog.md)), `native`(브라우저의 FS Access 선택기)입니다. 기본값인 `auto`는 존재하는 prop에 따라 hook → remote → native 순으로 해석합니다.
- 파일 객체와 함께 실제 파일 선택이 필요하면 [HkFileField](./file-field.md)를, 대화 상자만 필요하면 [HkFileBrowserDialog](./file-browser-dialog.md)를 사용하십시오.

## 임포트

```tsx
import { HkFilePickerField } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FilePickerField
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `FilePickerField(FilePickerFieldProps { … })`입니다. `rsx!` 안에서 모든 prop은 생략할 수 있습니다. `[D]` 미러는 세 백엔드를 하나의 요청 채널로 합칩니다. `backend`는 전혀 미러링되지 않습니다. 각 백엔드는 이 호스트가 할 수 없는 일(호스트 promise await, 비동기 어댑터 마운트, FS Access API 호출)을 필요로 하기 때문입니다. 남는 것은 같은 DOM — 호스트가 가진 선택기를 열어 달라고 요청하는 누름 — 이고, `directory`는 여전히 플레이스홀더 문구를 고르고 호스트에게 어떤 종류의 대상인지 알려 주므로 살아남습니다.

## 디렉터리 대상과 직접 입력 경로

`directory`의 기본값은 `true`이며 두 가지를 결정합니다. 플레이스홀더 문구("Choose a folder…" 대 "Choose a file…")와, Vue의 원격 백엔드에서 대화 상자의 `pickDirectory`입니다. 입력 자체는 `spellcheck="false"`가 붙은 자유 텍스트이고, 키 입력마다 전체 값을 발생시킵니다. `mono`의 기본값은 `true`이며 상자에 표시자(`.hk-file-picker-box[data-mono]`)만 남기고, 공유 시트가 이를 모노스페이스 서체에 사용합니다. 경로는 코드이므로 끄지 않는 한 켜져 있습니다.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const root = ref("/srv/data/atlas");
const cover = ref("cover.webp");
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Data root"
      modelValue={root.value}
      hint="Projects are created under this folder."
      onUpdate:modelValue={(value: string) => { root.value = value; }}
    />
    <HkFilePickerField
      label="Cover image"
      modelValue={cover.value}
      directory={false}
      placeholder="Pick the tile art"
      onUpdate:modelValue={(value: string) => { cover.value = value; }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/data/atlas".to_string(),
            id: Some("root-path".to_string()),
            label: Some("Data root".to_string()),
            hint: Some("Projects are created under this folder.".to_string()),
        }
        FilePickerField {
            model_value: "cover.webp".to_string(),
            directory: false,
            id: Some("cover-file".to_string()),
            label: Some("Cover image".to_string()),
            placeholder: Some("Pick the tile art".to_string()),
        }
    }
}
```

Rust 카드는 정지 프레임입니다. 두 입력 모두 `model_value`를 보여 주고, 첫 번째에는 폴더 문구가 붙으며, 두 번째에는 사용자 지정 플레이스홀더가 문구를 이깁니다. 찾아보기 버튼을 보십시오. 미러는 `on_browse` 핸들러가 연결되지 않았을 때마다 버튼 하나를 비활성화하는데, 이 펜스의 두 필드 중 어느 것도 연결하지 않으므로 둘 다 비활성화되어 렌더링됩니다. 이것이 문서화된 게이트입니다. 호스트가 열 것이 생기면 버튼이 활성화됩니다.

## 백엔드, 찾아보기 게이트 그리고 대화 상자

Vue에서 찾아보기 누름은 해석된 백엔드를 실행합니다. `hook`은 `pick()`을 await하고, 참 같은 값이면 해석된 문자열을 되돌려 씁니다. `remote`는 [HkFileBrowserDialog](./file-browser-dialog.md)를 열고 확인된 항목의 `path`를 씁니다. `native`는 `showDirectoryPicker` / `showOpenFilePicker`를 호출하며 핸들의 말단 이름만 읽을 수 있습니다. 상대 경로에는 충분하지만 절대 경로에는 쓸모가 없으며, 그래서 설치 프로그램은 hook을 사용합니다. 네이티브 선택기가 닫히면 조용히 무시됩니다.

찾아보기 버튼은 필드가 비활성 상태이거나 **또는** 해석된 백엔드가 실행될 수 없을 때(`canBrowse`) 비활성화됩니다. `pick`이 없는 hook, `adapter`가 없는 원격 백엔드가 그렇습니다. 미러는 "백엔드가 있다"의 자리에 `on_browse`를 두고 정확히 이 게이트를 유지합니다.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkFilePickerField
      label="Export folder"
      modelValue="/srv/exports/2026-12"
      directory
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField
      label="Manifest"
      modelValue="auto"
      directory={false}
      error="Point at a real file before saving."
      onUpdate:modelValue={() => {}}
    />
    <HkFilePickerField label="Locked by policy" modelValue="/var/lib/atlas" disabled mono={false} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FilePickerField {
            model_value: "/srv/exports/2026-12".to_string(),
            id: Some("export-folder".to_string()),
            label: Some("Export folder".to_string()),
            on_browse: Some(EventHandler::new(|_: ()| {})),
        }
        FilePickerField {
            model_value: "auto".to_string(),
            directory: false,
            id: Some("manifest".to_string()),
            label: Some("Manifest".to_string()),
            error: Some("Point at a real file before saving.".to_string()),
        }
        FilePickerField {
            model_value: "/var/lib/atlas".to_string(),
            disabled: true,
            mono: false,
            id: Some("locked".to_string()),
            label: Some("Locked by policy".to_string()),
        }
    }
}
```

첫 번째 Rust 필드에서만 찾아보기 버튼이 활성화되어 렌더링됩니다. `on_browse`를 가진 유일한 필드이기 때문입니다. 나머지 둘은 게이트가 가진 서로 다른 두 이유로 비활성화됩니다. 하나는 채널이 없고, 하나는 필드가 비활성입니다.

## 상호작용

직접 입력과 탐색 모두 같은 prop으로 끝납니다. Vue 카드는 경로를 `ref`에 둡니다. 아래의 `pick` 훅은 실제 호스트 대화 상자를 대신하므로, 찾아보기를 눌러도 컴포넌트 자체의 대화 상자 없이 필드에 바로 경로가 기록됩니다.

```hikari tsx
import { HkFilePickerField } from "@celestia-island/hikari";
import { ref } from "vue";

const path = ref("/srv/data/atlas");

const pick = (): Promise<string | null> =>
  Promise.resolve("/srv/data/atlas/_incoming");

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkFilePickerField
      label="Destination"
      modelValue={path.value}
      backend="hook"
      pick={pick}
      onUpdate:modelValue={(value: string) => { path.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Value: {path.value || "empty"}</p>
  </div>
);
```

Rust 채널도 같은 두 번의 쓰기입니다. `oninput`은 필드의 전체 텍스트를 전달하고, `on_browse`는 누름을 보고하며, 호스트는 자신의 선택기를 열고 답을 `model_value`로 되돌려 씁니다. 미러 내부의 어떤 것도 경로를 보관하지 않습니다.

## 접근성

- 캡션은 입력을 가리키는 실제 `<label>`입니다. `id`를 생략하면 Vue가 `useId()`로 id를 생성합니다. `[D]` 미러는 `id`를 넘길 때만 `for`를 쓰므로, 캡션을 프로그램적으로 묶어야 한다면 항상 `id`를 넘기십시오.
- 폴더 배지는 `aria-hidden="true"` 장식입니다. 캡션과 플레이스홀더가 이미 말하는 것을 반복할 뿐이며, 필드의 이름은 여전히 레이블에서 옵니다.
- 찾아보기 버튼은 크레이트의 표준 버튼(고스트, 작음)으로 i18n 문구 `hikari::filePicker.browse`("Browse…")를 렌더링하므로, 입력 바로 뒤의 Tab 순서에서 키보드로 닿을 수 있는 컨트롤입니다. 그 비활성 상태는 스크린 리더 사용자에게 사용 가능한 선택기가 없음을 알려 줍니다.
- `error`와 `hint`는 하나의 문단 클래스를 공유하며, `data-error`를 가진 것은 error 쪽입니다. 어느 것도 라이브 영역이 아닙니다. 메시지를 변경 시 알려야 한다면 직접 `aria-describedby`를 붙이십시오.
- 입력은 `spellcheck="false"`를 유지하며, 이로써 브라우저가 단어가 아닌 경로에 빨간 밑줄을 긋지 않습니다.

## 관련 컴포넌트

- [HkFileField](./file-field.md) — 항목 값 쪽 형제: 경로 문자열 대신 파일 객체를 다룹니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — `remote` 백엔드가 마운트하는 원격 탐색 표면입니다.
- [File Upload (legacy)](./file-upload.md) — 네이티브 파일 입력을 감싼 레거시 Rust 점선 드롭 영역입니다.
- [HkInput](./input.md) — 배지나 찾아보기 버튼이 필요 없을 때의 평범한 텍스트 필드입니다.
- [HkSliderField](./slider-field.md) — 값이 경로가 아니라 숫자일 때 쓰는, 안에 라이브 컨트롤을 담은 상자형 행입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `backend` | `String as () => FilePickerBackend` | `"auto"` | — |
| `directory` | `Boolean` | `true` | — |
| `pick` | `Function as PropType<FilePickerHook>` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `mono` | `Boolean` | `true` | — |
| `id` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string` |

### Rust

**속성** — `FilePickerField`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `String` | `""` | The current path (Vue: `modelValue`, default `""`). |
| `directory` | `bool` | `true` | Directory target (Vue default `true`): picks the placeholder copy and is the host's `pick_directory` hint for its own dialog. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Input placeholder; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `mono` | `bool` | `true` | Render the path in the mono face (Vue: `mono`, default `true`). |
| `id` | `Option<String>` | `None` | Input id and the caption's `for` target (Vue generates one). |
| `oninput` | `Option<EventHandler<String>>` | `None` | Fires with the new path text as the operator types (Vue: `update:modelValue`, which reads `target.value` — the convention the crate's other field mirrors use). |
| `on_browse` | `Option<EventHandler<()>>` | `None` | Fires on a Browse press: the host opens its picker / mounts the browser dialog (see the header delta). |

<!-- api:end -->
- [HkSliderField](./slider-field.md) — 같은 양면 표면을 가진 필드 패밀리의 형제 페이지입니다.
