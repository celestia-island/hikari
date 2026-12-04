---
title: File Field 파일 필드
icon: file
component:
  layer: layer2
  group: fields
  order: 70
  vue: HkFileField
  rust: FileField
---

# File Field 파일 필드

`HkFileField`는 눈에 보이는 파일 입력 필드입니다. 캡션, 테두리 상자, 눌렀을 때 무슨 일이 일어나는지 말해 주는 트리거(파일 플러스 글리프와 플레이스홀더 또는 현재 선택), 무언가 골랐을 때 나타나는 지우기 버튼, 상자 아래의 메시지 줄, 그리고 로컬 모드에서는 자체적인 숨겨진 네이티브 `<input type="file">`로 이루어집니다. 이제 호스트는 맨 파일 입력을 다시 렌더링하지 않습니다

- `modelValue`는 고른 파일들의 리스트이므로, 항목 하나만 허용하든 여러 개를 허용하든(`multiple`) 필드는 같습니다. 각 항목은 `name`을 가지며, 원격 모드에서는 원격 `path`도 가집니다. Vue 항목은 로컬에서 골랐을 때 브라우저의 `File`도 함께 가집니다.
- 이 필드는 선택을 이름 붙일 뿐, 전송하지 않습니다. Vue는 `File` 객체를 넘겨주고, FileUpload(레거시, [File Upload (legacy)](./file-upload.md) 참고)는 점선 클릭/드롭 영역을 그리며, 운영자가 직접 입력할 수도 있는 경로 문자열은 [HkFilePickerField](./file-picker-field.md)에 속합니다.
- 원격 파일 시스템의 폴더 트리가 필요하면, 이 필드의 원격 모드가 [HkFileBrowserDialog](./file-browser-dialog.md)를 직접 마운트합니다.

## 임포트

```tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileField, FileFieldMode, PickedFile
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `FileField(FileFieldProps { … })`입니다. `rsx!` 안에서 모든 prop은 생략할 수 있으며, 생략 시 기본값은 Vue와 같습니다. 선택 없음, `mode: FileFieldMode::Local`, `multiple: false`입니다. 선택은 양쪽에서 제어됩니다. Vue는 `update:modelValue`를 발생시키고, 미러는 `on_files`를 호출합니다. 트리거 누름은 별개의 채널로, Rust에서는 `on_pick`입니다. `[D]` 헤더 차이는 이를 명확히 말합니다. Vue는 자체 선택기를 엽니다(네이티브 입력의 `click()`, 또는 내부에서 마운트한 대화 상자). 미러는 그럴 수 없으므로 Rust 트리거는 누름만 보고하고, 호스트가 가진 선택기를 엽니다.

## 로컬 모드: 네이티브 선택기와 선택 요약

`local` 모드에서 누르면 컴포넌트가 상자 안에 유지하는 자체 `<input type="file">`에 `click()`을 호출합니다. 이 입력은 `tabindex="-1"`과 `aria-hidden="true"`라서 보조 기술과 Tab 순서가 결코 여기에 닿지 않습니다. 눈에 보이는 트리거가 바로 그 어포던스입니다. 변경이 도착하면 Vue는 `input.files`를 항목(`name`, `size`, `file`)으로 매핑하고, `multiple`이 아니면 첫 번째 것만 유지하며, 입력 값을 초기화해 같은 파일을 두 번 골라도 다시 발생하게 합니다.

트리거 텍스트는 아무것도 고르지 않았을 때 플레이스홀더이고, 그 뒤에는 컴팩트한 요약입니다. 이름 하나는 그대로, 여럿이면 `first +N`으로 표시합니다. `accept`는 네이티브 입력에 그대로 실립니다. 브라우저 자체의 필터이며, 컴포넌트는 아무것도 거르지 않습니다.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const picked = ref<PickedFile[]>([]);
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Contract"
      accept=".pdf,.docx"
      hint="PDF or Word, one file."
      modelValue={picked.value}
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <HkFileField
      label="Attachments"
      multiple
      placeholder="Choose one or more files…"
      modelValue={[
        { name: "invoice.csv" },
        { name: "contract.pdf" },
        { name: "notes.md" },
      ]}
      onUpdate:modelValue={() => {}}
    />
  </div>
);
```

```hikari rust
let picked = vec![
    PickedFile { name: "invoice.csv".to_string(), size: Some(4_096), ..Default::default() },
    PickedFile { name: "contract.pdf".to_string(), size: Some(820_000), ..Default::default() },
    PickedFile { name: "notes.md".to_string(), ..Default::default() },
];
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            id: Some("contract".to_string()),
            label: Some("Contract".to_string()),
            accept: Some(".pdf,.docx".to_string()),
            hint: Some("PDF or Word, one file.".to_string()),
        }
        FileField {
            model_value: picked,
            multiple: true,
            id: Some("attachments".to_string()),
            label: Some("Attachments".to_string()),
        }
    }
}
```

Rust 카드는 정지 프레임입니다. 그 위에서는 아무것도 실행되지 않으며, 트리거 텍스트는 현재 prop의 평범한 텍스트에 시트 스타일을 더한 것입니다.

왼쪽의 빈 상태 필드는 결함이 아닙니다. 정지 프레임에는 보고할 변경 이벤트가 없습니다. `[D]` 미러에서 네이티브 입력의 `change`는 `File` 리스트가 아니라 브라우저의 가짜 경로 문자열을 보고합니다. `picked_files_from_change_value`가 말단 이름을 복원하고(`C:\fakepath\a.csv` → `a.csv`, 쉼표로 이어진 항목은 분리됨), 볼 수 없는 크기와 경로는 버립니다. Vue는 `input.files`를 읽어 둘 다 유지합니다.

## 원격 경로, 상태 그리고 메시지 줄

`mode="remote"`는 Vue에서 세 가지를 바꿉니다. 트리거에 `aria-haspopup="dialog"`가 붙고, 플레이스홀더가 원격 문구로 바뀌며, 누르면 `quickLinks`, `initialPath`, `dialogTitle`로 씨앗을 심은 [HkFileBrowserDialog](./file-browser-dialog.md)가 `adapter` 위에서 열립니다. 대화 상자의 `confirm`은 `{ name, path, size }` 형태로 필드의 새 선택이 되고, 외부 초기화(폼 리셋이 `[]`를 쓰는 경우)도 대화 상자를 닫습니다. `adapter`가 없는 원격 필드는 의도적으로 무반응입니다. 목록을 가져올 수 없는 대화 상자를 여는 대신 누름이 아무것도 하지 않습니다.

`disabled`는 상자를 흐리게 하고, 트리거와 네이티브 입력을 비활성화하며, 지우기 버튼을 없앱니다. `error`는 상자를 빨갛게 바꾸고 메시지 줄에서 `hint`를 대체합니다. 둘 중 어느 것이든 빈 문자열이면 줄 자체를 렌더링하지 않습니다. `required`는 캡션에 `*`를 덧붙이고 컨트롤에 `required`를 노출합니다.

```hikari tsx
import { HkFileField } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkFileField
      label="Evidence"
      modelValue={[{ name: "/srv/data/receipt.pdf", path: "/srv/data/receipt.pdf", size: 204_800 }]}
      mode="remote"
      hint="Opens the remote browser."
      onUpdate:modelValue={() => {}}
    />
    <HkFileField label="Signed contract" required modelValue={[]} error="Attach the signed PDF before submitting." onUpdate:modelValue={() => {}} />
    <HkFileField label="Template" disabled placeholder="Set by the workspace" modelValue={[]} onUpdate:modelValue={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        FileField {
            model_value: vec![PickedFile {
                name: "/srv/data/receipt.pdf".to_string(),
                path: Some("/srv/data/receipt.pdf".to_string()),
                size: Some(204_800),
            }],
            mode: FileFieldMode::Remote,
            id: Some("evidence".to_string()),
            label: Some("Evidence".to_string()),
            hint: Some("Opens the remote browser.".to_string()),
        }
        FileField {
            id: Some("signed".to_string()),
            label: Some("Signed contract".to_string()),
            required: true,
            error: Some("Attach the signed PDF before submitting.".to_string()),
        }
        FileField {
            id: Some("template".to_string()),
            label: Some("Template".to_string()),
            disabled: true,
            placeholder: Some("Set by the workspace".to_string()),
        }
    }
}
```

## 상호작용

Vue 카드는 선택을 `ref`에 두고 두 채널 모두에 응답합니다. 선택하면 항목을 되돌려 쓰고, 지우기 버튼은 빈 리스트를 발생시킵니다. 필드 아래의 문단은 같은 ref를 그대로 읽는 것이므로, 카드는 제어 prop이 실제로 유일한 상태임을 보여 줍니다. 컴포넌트는 자체 상태를 갖지 않습니다.

```hikari tsx
import { HkFileField, type PickedFile } from "@celestia-island/hikari";
import { ref } from "vue";

const picked = ref<PickedFile[]>([{ name: "old-invoice.csv" }]);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "360px" }}>
    <HkFileField
      label="Receipt"
      modelValue={picked.value}
      hint="Press the field to pick, the ✕ to clear."
      onUpdate:modelValue={(value: PickedFile[]) => { picked.value = value; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      Selected: {picked.value.length === 0 ? "nothing" : picked.value.map((file) => file.name).join(", ")}
    </p>
  </div>
);
```

Rust 채널도 같은 모양입니다. `on_files`는 다음 선택(네이티브 변경, 또는 지우기 버튼의 빈 리스트)을 받고 `on_pick`은 누름을 받습니다. 정지 프레임은 둘 다 실행하지 않으므로, Rust 호스트는 `model_value`를 진실로 읽고 콜백을 자신의 상태에 되돌려 씁니다. 둘 중 하나만 쓸 수 있습니다. 미러는 아무것도 저장하지 않으므로, 콜백을 무시하는 호스트는 낡은 선택을 영원히 보여 줍니다.

트리거를 연결하기 전에 알아 두어야 할 소스 결함이 있습니다. 미러의 지우기 버튼은 공유 `IconButton`이고, 이 컴포넌트는 자체 `<button>`을 렌더링하며 `hk-file-clear` 클래스는 그 안쪽 요소에 전달됩니다. 따라서 지우기 어포던스는 Vue가 렌더링하는 상자의 형제 버튼이 아니라, 감싸인 형태(`span.hk-icon-button-icon > .hk-file-clear`)로 도착합니다. 직접 작성한 `.hk-file-box > .hk-file-clear` 규칙은 여기에 일치하지 않습니다.

두 번째, 더 작은 결함이 있습니다. 존재 상태 표시가 순수 boolean이 아니라 속성 **값**으로 기록됩니다. 렌더러가 값을 넣는 자리에 키를 넣기 때문에, 마크업에는 `data-filled="data-filled"`가 찍힙니다. Vue는 값을 붙이지 않은 `data-filled`를 씁니다. 존재 선택자(`[data-filled]`)는 어느 쪽이든 일치하지만, 특정 값을 겨냥한 규칙은 일치하지 않습니다.

## 접근성

- 캡션은 트리거에 묶인 실제 `<label>`입니다. `id`를 생략하면 Vue가 `useId()`로 id를 생성하므로 `label`과 `for`가 바로 동작합니다. `[D]` 미러는 `id`를 넘길 때만 `for`를 씁니다. 캡션과 트리거를 프로그램적으로 묶어야 한다면 항상 `id`를 넘기십시오.
- 트리거는 자기 텍스트(플레이스홀더 또는 선택 요약)로 이름이 정해지는 `<button type="button">`이므로, 눈에 보이는 문구가 접근 가능한 이름입니다. `aria-haspopup="dialog"`는 누름이 실제로 대화 상자를 여는 원격 모드에서만 출력됩니다.
- 네이티브 입력은 두 번째 대상이 아닙니다. `tabindex="-1"`과 `aria-hidden="true"`가 이를 Tab 순서와 접근성 트리 밖에 둡니다. 키보드 사용자는 트리거와 지우기 버튼에 닿으며, 둘 다 평범한 버튼입니다.
- 지우기 버튼은 i18n 키 `hikari::filePicker.fieldClear`("Clear selection")로 이름이 붙은 `HkIconButton`이며, 무언가 선택되어 있고 필드가 활성 상태일 때만 존재합니다.
- `error`는 상자 아래의 보이는 텍스트이지 라이브 영역이 아닙니다. 알림이 다시 렌더링을 넘어 살아남아야 한다면 직접 `aria-describedby`를 붙이시고, 요구 사항이 알려지도록 필드에 `required`를 유지하십시오.

## 관련 컴포넌트

- [HkFilePickerField](./file-picker-field.md) — 경로 문자열 쪽 형제: 입력된 경로를 같은 크롬으로 감싼 필드입니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — 이 필드가 원격 모드에서 마운트하는 원격 탐색기입니다.
- [File Upload (legacy)](./file-upload.md) — 레거시 Rust 점선 드롭 영역입니다. 새 코드에서는 이 필드를 선호하십시오.
- [HkImagePreview](./image-preview.md) — 고른 파일이 제자리에서 미리 보여야 하는 이미지일 때 사용합니다.
- [HkInput](./input.md) — 같은 캡션과 메시지 줄을 가진 평범한 텍스트 필드입니다.
- [HkSliderField](./slider-field.md) — 파일 트리거 대신 라이브 슬라이더를 담은, 필드 패밀리의 다른 상자형 행입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Array as () => PickedFile[]` | `() => []` | — |
| `mode` | <code>String as () =&gt; "local" &#124; "remote"</code> | `"local"` | — |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `undefined` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `error` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `required` | `Boolean` | `false` | — |
| `name` | `String` | `undefined` | — |
| `id` | `String` | `undefined` | — |
| `adapter` | `Object as () => RemoteFsAdapter` | `undefined` | — |
| `quickLinks` | `Array as () => FileQuickLink[]` | `() => []` | — |
| `initialPath` | `String` | `"/"` | — |
| `dialogTitle` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `PickedFile[]` |

### Rust

**속성** — `FileField`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `Vec<PickedFile>` | `[]` | The current selection (Vue: `modelValue`, default `[]`). |
| `mode` | `FileFieldMode` | `FileFieldMode::Local` | Which picker the trigger requests (see the header delta). |
| `multiple` | `bool` | `false` | Multi-selection toggle (also the native input's `multiple`). |
| `accept` | `Option<String>` | `None` | Native accept string (`.csv,.json`); omitted when unset. |
| `label` | `Option<String>` | `None` | Caption above the box (Vue: `label`). |
| `placeholder` | `Option<String>` | `None` | Trigger copy while empty; falls back to the localized default. |
| `hint` | `Option<String>` | `None` | Secondary message line, shown only without an error. |
| `error` | `Option<String>` | `None` | Error ink + message line; wins over `hint`. |
| `disabled` | `bool` | `false` | — |
| `required` | `bool` | `false` | Appends the `*` marker to the caption. |
| `name` | `Option<String>` | `None` | `name` for the internal native input (local mode). |
| `id` | `Option<String>` | `None` | Trigger id and the caption's `for` target (Vue generates one). |
| `on_files` | `Option<EventHandler<Vec<PickedFile>>>` | `None` | Fires with the new selection — a pick, a drop, a native change, or an empty vec for the clear button (Vue: `update:modelValue`). |
| `on_pick` | `Option<EventHandler<()>>` | `None` | Fires on a trigger press: the host opens its picker / mounts the browser dialog (see the header delta; Vue opens one internally). |

<!-- api:end -->
