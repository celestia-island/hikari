---
title: 파일 업로드
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  vue: HkFileUpload
  rust: FileUpload
---

# File Upload

`HkFileUpload`(Vue)와 `FileUpload`(Rust)는 같은 컴포넌트입니다: 투명한 네이티브 `<input type="file">`를 감싼 점선 상자에 업로드 글리프, 한 줄의 문구, 선택 사항인 고른 이름 목록이 붙습니다. 상자가 히트 영역이고 그 아래의 입력이 컨트롤이며, 어느 쪽이든 가진 동작은 change 경로 하나뿐입니다 — 누르면 브라우저의 선택기가 열리고, 보고되는 이름은 입력의 원시 값이 쉼표로 분리된 형태로 돌아옵니다. 양쪽 모두 같은 아홉 필드를 받고, 둘 다 의도적으로 드롭을 **처리하지 않습니다**("상태, 그리고 제거된 드롭" 참고).

- 상자가 필드처럼 동작해야 할 때 — 캡션, 메시지 줄, 지우기 버튼, 선택기의 가짜 경로에서 복원한 말단 이름 — 은 [HkFileField](./file-field.md)를 찾으십시오; 같은 입력을 양쪽 모두에서 실제 필드 크롬으로 감쌉니다.
- 값이 파일이 아니라 경로 문자열이면 [HkFilePickerField](./file-picker-field.md)를 쓰십시오.
- 파일이 원격 파일 시스템에 있으면 [HkFileBrowserDialog](./file-browser-dialog.md)를 쓰십시오.

## 가져오기

```tsx
import { HkFileUpload } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // FileUploadProps, rsx!, VNode, EventHandler
```

Rust 형태는 평범한 함수 `FileUpload(FileUploadProps { … })`이며, `rsx!` 안에서 모든 필드를 생략할 수 있습니다. `id`도, `label`도, 메시지 줄도 받지 않습니다 — 상자 안의 문구는 `uploadText` / `upload_text`이고, 보고 채널은 `onFiles` / `on_files`와 선언만 되고 쓰이지 않는 `onError` / `on_error`뿐입니다. Vue 표기는 Rust 필드의 캐멀 형태입니다: `maxSize`, `showPreview`, `uploadText`, `onFiles`, `onError`.

## 상자, 래퍼, 문구

상자는 `.hk-file-upload`(2px 점선 테두리, 2rem 패딩, 가운데 정렬 콘텐츠)이고, 전체 폭을 차지하는 `.hk-file-upload-wrapper` 안에 있습니다. `class`와 `style`은 점선 상자가 아니라 그 **래퍼**에 붙으므로, 호스트 스킨은 하위 선택자로 상자에 닿습니다. 안에는 업로드 글리프, `uploadText` 줄, 그리고 `showPreview`가 켜져 있고 이름이 기록된 동안 이름마다 하나씩 `.hk-file-upload-file` 행이 있습니다.

`accept`는 네이티브 입력에 그대로 전달되는 평범한 문자열이고(기본값이 비어 있으므로 필터 없음 — 어느 쪽에도 검증은 없습니다), `multiple`은 입력으로 전달됩니다. `maxSize`(기본 10 MB)는 양쪽에 선언되어 있지만 **결코 비교되지 않습니다**: 두 컴포넌트 어디에서도 파일을 측정하지 않으므로, 한도가 필요한 호스트는 자체 `onFiles` 핸들러에서 확인합니다.

기본 문구는 카탈로그 키가 아니라 양쪽 모두 크레이트 자체의 영어 리터럴(`"Click or drag file to upload"`)입니다 — 따라서 번역된 `uploadText`를 넘기는 것은 호출자의 몫이고, 그 문장이 애초에 드래그를 약속해야 하는지는 호출자의 판단입니다.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload accept=".csv,.json" multiple uploadText="Click or drag a CSV export" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

카드는 정지 프레임이므로 미리 보기 목록이 없습니다: 이름은 change 핸들러가 기록하며, 스냅숏은 핸들러를 실행하지 않습니다.

## change 경로와 미리 보기 목록

투명한 입력이 상자를 덮고 — 절대 위치, `opacity: 0`, `cursor: pointer` — 그 아래의 보이는 영역은 `pointer-events: none`이므로, 상자 어디를 눌러도 입력에 닿아 선택기가 열립니다. 값이 도착하면 양쪽이 같은 일을 합니다: 쉼표로 나누고, 각 부분을 다듬고, 빈 것을 버리고, 목록을 저장하고, `onFiles` / `on_files`로 보고하고, 상태를 `Success`로 설정합니다. 빈 값은 일찍 반환합니다 — 아무것도 기록되지 않고, 아무것도 보고되지 않습니다.

보고되는 문자열은 입력의 `value`에 담겨 있던 것 그대로입니다: 말단 이름이 아니라 브라우저의 가짜 경로(일부 플랫폼에서는 `C:\fakepath\\…`, 다른 곳에서는 디렉터리 접두사가 붙은 이름)입니다. 이름만 필요한 호스트는 그것을 파싱해야 하며, [HkFileField](./file-field.md)가 바로 그 일을 대신 해 줍니다.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "8px", maxWidth: "420px" };
const readout: CSSProperties = { margin: 0, fontSize: "12px", opacity: 0.7 };

export default {
  setup() {
    const reported = ref<string[]>([]);

    return () => (
      <div style={frame}>
        <HkFileUpload
          multiple
          onFiles={(files: string[]) => {
            reported.value = files;
          }}
        />
        <p style={readout}>Reported: {reported.value.length}</p>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:420px",
        FileUpload {
            multiple: true,
            on_files: Some(EventHandler::new(|files: Vec<String>| {
                let _ = files;
            })),
        }
        p { style: "margin:0;font-size:12px;opacity:0.7", "Reported: 0" }
    }
}
```

Rust 쪽은 스냅숏이므로 핸들러는 선언만 되고 결코 호출되지 않습니다; Vue 쪽은 살아 있어서 파일을 고르면 읽어 주는 값이 움직입니다.

## 상태, 그리고 제거된 드롭

`FileUploadStatus`에는 다섯 가지 변형이 있습니다 — `Idle`(기본값), `Dragging`, `Uploading`, `Success`, `Error` — 그리고 각각은 상자의 수정자 클래스(`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`)로 매핑됩니다. 어느 컴포넌트든 그중 하나만 씁니다: 비어 있지 않은 change가 `Success`를 설정합니다. `Dragging`, `Uploading`, `Error`, `onError` / `on_error`는 **어떤 코드 경로도 쓰지 않는** 선언된 표면이며 — 상태를 받는 prop도 없습니다. 플래그는 양쪽 모두에서 비공개이므로, 호스트가 선언된 표면을 통해 이 상태들을 구동할 수는 전혀 없습니다. 변형과 수정자 클래스는 안정적인 모양을 유지하기 위해 남아 있습니다. 무언가 다른 것이 그것을 설정하기 전까지는 도달 불가능한 것으로 다루십시오.

드롭 절반은 양쪽 모두에서 의도적으로 없으며, 문구가 여전히 그것을 약속하므로 그 이유를 알아 둘 가치가 있습니다. 상자는 예전에 `dragover` / `dragleave` / `drop`을 바인딩했지만, 브라우저 글루가 모든 `drag*` 이벤트를 페이로드에 유형 문자열만 담는 일반 채널로 보내므로 타입이 있는 핸들러는 결코 실행되지 않았고, 드롭된 이름의 유일한 출처인 `DataTransfer.files`는 그 채널에 아예 없습니다. 하이라이트만 복원하는 것은 거부되었습니다: 지킬 수 없는 드롭을 권하는 영역은 컴포넌트가 만족할 수 없는 어포던스를 광고하는 것이고, 드롭을 받아들이는 것은 브라우저 자체의 기본 동작(드롭된 파일로 이동)을 삼켜 사용자의 파일을 조용히 버리는 일이 되기 때문입니다. 파일 고르기는 여전히 동작합니다: 입력의 `change` 이벤트는 타입이 있는 채널입니다.

```hikari tsx
import { HkFileUpload } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", maxWidth: "420px" };

export default () => (
  <div style={frame}>
    <HkFileUpload showPreview={false} uploadText="Choose the signed pages" />
    <HkFileUpload uploadText="Attach the manifest" showPreview />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:420px",
        FileUpload {
            upload_text: "Choose the signed pages".to_string(),
            show_preview: false,
        }
        FileUpload {
            upload_text: "Attach the manifest".to_string(),
            show_preview: true,
        }
    }
}
```

`showPreview: false`이면 상자에는 글리프와 줄만 남으며, 목록이 컴포넌트 바깥에 살 때 쓰는 형태가 바로 이것입니다.

## 접근성

- 네이티브 `<input type="file">`가 상호작용 요소입니다: `opacity: 0`으로 상자를 덮으므로, 브라우저 자체의 파일 선택기 의미론과 함께 Tab, Enter, Space로 닿을 수 있습니다.
- 어느 쪽 마크업에도 `label` 요소도, 캡션도, `aria-label`도 없습니다. 보이는 문구는 입력 바깥의 `<p>`이므로 보조 기술은 그 컨트롤에 대해 **이름을 얻지 못합니다** — 상자를 직접 만든 보이는 `<label for>`나 `aria-label`과 짝지으십시오.
- 덮인 영역은 `pointer-events: none`이라서 누름이 입력에 유지됩니다; 따라서 글리프와 텍스트는 별개의 대상이 아닙니다.
- 글리프는 장식입니다: Vue 쪽은 `aria-hidden="true"`를 표시하고, Rust 쪽은 레이블 없이 같은 클래스와 크기를 `Icon`에 넘깁니다. 미리 보기 행은 리스트 의미론이 없는 평범한 `div`입니다.
- 기본 문구는 컴포넌트가 처리하지 않는 드롭을 약속합니다. 그것은 동작 문제만큼이나 문구 문제입니다: 약속이 중요하다면 직접 `uploadText`를 넘기십시오.
- 오류, 힌트, 바쁨 상태 알림은 없습니다: `onError`, `Uploading`, `Error` 변형은 도달 불가능하고, `aria-live`를 쓰는 곳도 없습니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `multiple` | `Boolean` | `false` | — |
| `accept` | `String` | `""` | — |
| `maxSize` | `Number` | `10485760` | — |
| `showPreview` | `Boolean` | `true` | — |
| `uploadText` | `String` | `"Click or drag file to upload"` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `onFiles` | `Function as PropType<(files: string[]) => void>` | `undefined` | — |
| `onError` | `Function as PropType<(message: string) => void>` | `undefined` | — |

### Rust

**속성** — `FileUpload`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->

## 관련 컴포넌트

- [HkFileField](./file-field.md) — 캡션, 메시지 줄, 지우기 버튼을 갖춘 같은 입력입니다.
- [HkFilePickerField](./file-picker-field.md) — 값이 파일이 아니라 경로일 때 사용합니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — 파일이 원격 파일 시스템에 있을 때 사용합니다.
- [HkInput](./input.md) — 아무것도 업로드하지 않을 때의 평범한 텍스트 필드입니다.
