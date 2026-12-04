---
title: File Upload (legacy) 파일 업로드 (레거시)
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# File Upload (legacy) 파일 업로드 (레거시)

`FileUpload`는 레거시 Rust 표면입니다. 투명한 네이티브 `<input type="file">`를 감싼 점선 드롭 상자에 큰 업로드 글리프, 한 줄의 문구, 선택 사항인 고른 이름 목록이 붙습니다. 기존 Rust 페이지가 계속 빌드되도록 유지하며, 새 코드에서는 Vue 대응물과 완전한 필드 크롬을 갖춘 [HkFileField](./file-field.md)를 사용해야 합니다.

- 이미 이 모양을 그리는 Rust 페이지를 마이그레이션하는 동안만 사용하십시오. 새 표면에서는 [HkFileField](./file-field.md)를 쓰십시오. 캡션, 메시지 줄, 지우기 버튼, 그리고 같은 숨겨진 네이티브 입력을 가진 필드로, 동작이 양쪽에 문서화되어 있습니다.
- 이 컴포넌트에는 **Vue 대응물이 없습니다**. Vue 배럴에 `HkFileUpload`가 존재하지 않으므로, 이 페이지에 실제 TSX 예제도, Rust 컴포넌트와 비교할 Vue 쪽도 없습니다.
- 어포던스는 "Click or drag file to upload"라고 말하지만, 오늘날 실제로 동작하는 것은 클릭뿐입니다. 아래의 드롭 관련 설명을 참고하십시오.
- 파일이 아니라 경로 문자열이 필요하면 [HkFilePickerField](./file-picker-field.md)를 사용하십시오.

## 임포트

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

컴포넌트는 평범한 함수 `FileUpload(FileUploadProps { … })`이고, `rsx!` 안에서 모든 필드를 생략할 수 있습니다. `id`도, `label`도, 메시지 줄도 받지 않습니다. 상자 안의 문구는 `upload_text`이고, 유일한 보고 채널은 `on_files`와 `on_error`입니다.

## 상자, 문구 그리고 미리 보기 목록

상자는 `.hk-file-upload`(2px 점선 테두리, 2rem 패딩, 가운데 정렬 콘텐츠)이고, 전체 폭을 차지하는 `.hk-file-upload-wrapper` 안에 있습니다. `class`와 `style`은 상자가 아니라 그 래퍼에 추가됩니다. 콘텐츠는 32 크기의 `Icon { MdiIcon::Upload }`, `upload_text` 줄, 그리고 `show_preview`가 켜져 있고 파일이 기록된 동안 이름마다 하나씩 그려지는 `.hk-file-upload-file` 행입니다.

`accept`는 네이티브 입력의 평범한 문자열이며(기본값이 비어 있으므로 필터 없음), `multiple`은 입력으로 전달되고, `max_size`(기본 10 MB)는 prop으로 선언되어 있지만 결코 읽히지 않습니다. 컴포넌트 어디에서도 크기를 비교하지 않습니다. 미리 보기의 이름은 입력의 `change` 값에 담겨 있던 것 그대로이며, 쉼표로 분리됩니다.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

카드는 정지 프레임이므로 미리 보기 목록이 없습니다. 이름은 change 핸들러가 기록하며, 스냅숏은 핸들러를 실행하지 않습니다. 카드가 보여 주는 것은 문구가 만들어 내는 태그라인입니다.

## 상태 열거형과 보고 채널

`FileUploadStatus`에는 다섯 가지 변형이 있습니다. `Idle`(기본값), `Dragging`, `Uploading`, `Success`, `Error`이며, 각각은 상자의 수정자 클래스(`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`)로 매핑됩니다. 컴포넌트 스스로가 도달하는 것은 그중 하나뿐입니다. 비어 있지 않은 change가 `Success`를 설정합니다. `Uploading`, `Error`, `on_error`는 선언만 된 표면으로 어떤 코드 경로도 쓰지 않으므로, 무언가 설정하기 전까지 도달 불가능한 것으로 다루십시오.

`[D]` **드롭 부분은 이 호스트에서 의도적으로 제거되었습니다.** 이 영역은 예전에 `dragover` / `dragleave` / `drop`을 바인딩했지만, 브라우저 글루가 모든 `drag*` 이벤트를 페이로드에 유형 문자열만 담는 일반 채널로 보내므로 타입이 있는 핸들러는 결코 실행되지 않았고, 드롭된 이름의 유일한 출처인 `DataTransfer.files`도 그 채널에 없습니다. 제거가 선택이었습니다. 지킬 수 없는 드롭을 권하는 하이라이트는 컴포넌트가 만족할 수 없는 어포던스를 광고하는 것이고, 브라우저 기본 동작(드롭된 파일로 이동)이 적어도 정직하기 때문입니다. 그래서 `FileUploadStatus::Dragging`과 `.hk-file-upload-dragging` 규칙이 도달 불가능하고, 기본 문구가 여전히 "Click or drag file to upload"인 것입니다.

보고 채널은 하나의 `ChangeEvent`입니다. 값은 쉼표로 분리되고, 다듬어지고, 필터링된 뒤 미리 보기 목록이 저장되는 것과 동시에 `Vec<String>`으로 `on_files`에 전달됩니다. 빈 값의 change는 일찍 반환합니다. 아무것도 기록되지 않고, 아무것도 보고되지 않습니다.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

`show_preview: false`이면 상자에는 글리프와 줄만 남으며, 자체 목록이 컴포넌트 바깥에 있을 때 쓰는 모양이 바로 이것입니다.

## 상호작용과 대체재

이 페이지에서 시연할 상호작용은 없습니다. 컴포넌트에 **Vue 쪽이 없고**, Rust 스냅숏은 아무것도 실행하지 않으므로, 여기에 TSX 펜스를 두면 컴파일할 대상이 없습니다. 알아 두어야 할 동작은 `change` 경로입니다. 운영자가 상자를 누르고(투명 입력이 상자를 덮습니다), 브라우저가 선택기를 열고, 변경 값이 가짜 경로로 도착하며, 컴포넌트는 말단 이름이 아니라 그 원시 문자열을 보고합니다. `[D]` [HkFileField](./file-field.md)가 같은 영역을 더 잘 다룹니다. 가짜 경로에서 말단 이름을 복원하고(`picked_files_from_change_value`), 캡션과 메시지 줄을 그리고, 지우기 버튼과 선택 요약을 제공하고, Vue에도 미러링되어 있습니다.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

카드의 두 번째 상자는 대체재를 나란히 둔 것입니다. 문서화된 필드 아래에 같은 숨겨진 네이티브 입력이 있습니다.

## 접근성

- 네이티브 `<input type="file">`가 상호작용 요소입니다. `opacity: 0`으로 상자를 덮도록 절대 위치되므로, 브라우저 자체의 파일 선택기 의미론과 함께 Tab, Enter, Space로 닿을 수 있습니다. 마크업에는 `label` 요소도, 캡션도, `aria-label`도 없습니다. 보이는 문구는 입력 바깥의 `<p>`이며, 보조 기술은 그것에서 이름을 얻지 못합니다.
- 그 입력이 덮는 영역은 `pointer-events: none`이라서 클릭은 입력으로 유지됩니다. 따라서 글리프와 텍스트는 별개의 대상이 아닙니다.
- 업로드 글리프는 텍스트 대안이 없는 `Icon`이고, 미리 보기 행은 리스트 의미론이 없는 평범한 `div`입니다.
- 문구는 컴포넌트가 처리하지 않는 드롭을 약속하며, 이는 동작 문제만큼이나 문구 사안입니다. 약속이 중요하다면 직접 `upload_text`를 넘기십시오.
- 오류, 힌트, 바쁨 상태 알림은 없습니다. `on_error`, `Uploading`, `Error`는 도달 불가능하고, `aria-live`를 쓰는 곳도 없습니다.

## 관련 컴포넌트

- [HkFileField](./file-field.md) — 대체재: 미러링되고, 캡션이 있으며, 메시지 줄과 지우기 버튼을 갖춥니다.
- [HkFilePickerField](./file-picker-field.md) — 값이 파일이 아니라 경로일 때 사용합니다.
- [HkFileBrowserDialog](./file-browser-dialog.md) — 파일이 원격 파일 시스템에 있을 때 사용합니다.
- [HkInput](./input.md) — 아무것도 업로드하지 않을 때의 평범한 텍스트 필드입니다.

<!-- api:start -->
## API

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
