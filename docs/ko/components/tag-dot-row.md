---
title: TagDotRow 태그 점 행
icon: rainbow
component:
  layer: layer1
  group: data-display
  order: 80
  vue: HkTagDotRow
  rust: TagDotRow
---

# TagDotRow 태그 점 행

`HkTagDotRow`는 토글할 수 있는 색 점들의 가로 스트립입니다: 태그마다 점 하나, 그 아래 캡션, 한 번 누르면 토글 — Finder의 태그 선택기를 컨트롤로 만든 것입니다. 태그는 도메인에 무관한 `{ key, color, label }` 삼조입니다: 호스트가 어휘와 그 번역을 소유하고, 이 행은 기하 구조와 상태만 소유합니다. 통합 메뉴 항목 스펙을 따르므로, 이 스트립은 `HkMenu`의 헤더/푸터 슬롯, `HkMenuPanel`, 또는 팝오버 안에서 메뉴의 리듬을 유지하며, 모바일 시트 안에서는 그 시트의 토큰에 맞춰 자랍니다.

- 누르면 태그 key와 함께 `toggle`만 발생합니다 — 둘러싼 메뉴는 결코 닫지 않으므로, 한 번 방문에 여러 태그를 뒤집을 수 있습니다. 토글이 무엇을 뜻하는지는 호스트가 정합니다.
- *적용된* 태그는 `data-active`, `aria-pressed="true"`, 그리고 자체 색의 부드러운 링을 지닙니다. 적용되지 않은 태그는 사라지는 대신 40% 불투명도로 물러납니다.
- 태그 목록이 길거나, 검색 가능해야 하거나, 인라인으로 만들어야 할 때는 점 스트립이 잘못된 컨트롤입니다 — 자체 검색 필드를 갖춘 태그 선택기를 사용하십시오. 콘텐츠 조각 위의 단일한 읽기 전용 레이블은 [Tag](./tag.md)입니다.

## 임포트

```tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagDotRow, HkTagDot, EventHandler
use hikari_components::prelude::*; // rsx!, VNode
```

## 태그와 그 상태

`tags`의 각 항목은 안정적인 `key`(`toggle`이 돌려주는 값), `color`(어떤 CSS 색이든 — hex, `rgb()`, `var()` 참조 — 점의 `--hk-tag-color`에 그대로 기록됩니다), 선택 사항인 `label`, 그리고 `active` / `disabled` 두 플래그를 가집니다. 레이블이 없는 점은 원반만 렌더링하고, 비활성화된 점은 네이티브 `disabled` 어트리뷰트로 흐려지며 결코 토글되지 않습니다.

```hikari tsx
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const tags: HkTagDot[] = [
  { key: "red", color: "#ef4444", label: "Red", active: true },
  { key: "amber", color: "#f59e0b", label: "Amber" },
  { key: "green", color: "#22c55e", label: "Green" },
  { key: "blue", color: "#3b82f6", label: "Blue", disabled: true },
  { key: "violet", color: "var(--hk-color-primary, #8b5cf6)" },
];

export default () => <HkTagDotRow tags={tags} label="Tags" />;
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "red".to_string(), color: "#ef4444".to_string(), label: Some("Red".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "amber".to_string(), color: "#f59e0b".to_string(), label: Some("Amber".to_string()), ..Default::default() },
            HkTagDot { key: "green".to_string(), color: "#22c55e".to_string(), label: Some("Green".to_string()), ..Default::default() },
            HkTagDot { key: "blue".to_string(), color: "#3b82f6".to_string(), label: Some("Blue".to_string()), disabled: true, ..Default::default() },
            HkTagDot::new("violet", "var(--hk-color-primary, #8b5cf6)"),
        ],
    }
}
```

아래 Vue 스트립은 라이브입니다: 점을 누르면 로컬 상태에서 그 `active` 플래그가 뒤집히므로, 적용된 링과 물러난 원반이 누르는 대로 움직입니다. 위의 Rust 펜스는 같은 스트립을 정지 화면으로 보여 줍니다 — 스냅샷은 적용된 태그 하나, 살아 있는 태그 둘, 비활성화된 태그 하나를 보여 주며, 호스트가 새 `active` 플래그로 다시 렌더링하기 전까지 그 안에서는 아무것도 움직이지 않습니다.

## 토글

`toggle`은 태그의 `key`와 함께 발생합니다 — 누를 때마다, 살아 있는 점에서만 한 번씩입니다. 이 행은 자체 상태를 유지하지 않습니다: 되돌려 받은 `tags`로 다시 렌더링되므로, 이벤트를 무시하는 호스트는 결코 변하지 않는 스트립을 렌더링합니다. Vue 예제에서는 눌린 key가 로컬 배열에서 뒤집히고, Rust 미러는 핸들러를 받아 같은 정지 스트립을 렌더링합니다 — 게이트가 브라우저 없이 실행되기 때문입니다.

```hikari tsx
import { ref } from "vue";
import { HkTagDotRow, type HkTagDot } from "@celestia-island/hikari";

const palette: HkTagDot[] = [
  { key: "urgent", color: "#ef4444", label: "Urgent" },
  { key: "review", color: "#f59e0b", label: "Review" },
  { key: "shipped", color: "#22c55e", label: "Shipped" },
];
const applied = ref<string[]>([]);

const onToggle = (key: string) => {
  applied.value = applied.value.includes(key)
    ? applied.value.filter((entry) => entry !== key)
    : [...applied.value, key];
};

export default () => (
  <HkTagDotRow
    label="Tags"
    tags={palette.map((tag) => ({ ...tag, active: applied.value.includes(tag.key) }))}
    onToggle={onToggle}
  />
);
```

```hikari rust
rsx! {
    TagDotRow {
        label: Some("Tags".to_string()),
        tags: vec![
            HkTagDot { key: "urgent".to_string(), color: "#ef4444".to_string(), label: Some("Urgent".to_string()), active: true, ..Default::default() },
            HkTagDot { key: "review".to_string(), color: "#f59e0b".to_string(), label: Some("Review".to_string()), ..Default::default() },
            HkTagDot { key: "shipped".to_string(), color: "#22c55e".to_string(), label: Some("Shipped".to_string()), ..Default::default() },
        ],
        on_toggle: Some(EventHandler::new(|_key: String| {})),
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `tags` | `Array as PropType<HkTagDot[]>` | — | ✓ |
| `label` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `toggle` | — |

### Rust

**속성** — `TagDotRow`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `tags` | `Vec<HkTagDot>` | `[]` | The tags in render order (Vue: `tags`, required there; the Rust default is the empty strip, which renders the group shell only). |
| `label` | `Option<String>` | `None` | Accessible name for the whole group (Vue: `label`; absent → no `aria-label` attribute, exactly like Vue's undefined). |
| `on_toggle` | `Option<EventHandler<String>>` | `None` | A dot was pressed; carries the tag `key` (Vue: the `toggle` emit). |

<!-- api:end -->

## 접근성

- 루트는 `role="group"`을 가진 `div`이며, `label`이 그 `aria-label`이 됩니다. 이것이 없으면 그룹에는 자체 이름이 없습니다 — 개별 버튼에는 여전히 이름이 있습니다.
- 모든 점은 실제 `<button type="button">`이며, 그 접근 가능한 이름은 `label`, 캡션이 없는 태그라면 `key`입니다. 색이 유일한 채널이 되는 일은 없습니다: 적용된 점은 `aria-pressed="true"`이기도 합니다.
- `aria-pressed`는 항상 존재하며(생략되는 일이 없습니다) 켜짐과 꺼짐 상태를 모두 안내하므로, 링을 위해 시트가 쓰는 존재 여부만의 `data-active` 표식과 다릅니다.
- 비활성화된 태그는 네이티브 `disabled` 어트리뷰트를 지니므로, Tab 순서에서 건너뛰어지고 누름을 조용히 무시하는 대신 사용할 수 없음으로 안내됩니다.
- 네이티브 `title`은 의도적인 차이입니다: Vue는 의도적으로 이를 생략하고(캡션 span이 이미 레이블을 보여 주고 `aria-label`이 점만 있는 경우를 커버합니다), Rust 미러는 캡션이 있을 때마다 `title={label}`을 내보냅니다 — 따라서 포인터 툴팁은 그쪽에만 존재합니다.

## 관련 컴포넌트

- [Tag](./tag.md) — 콘텐츠 조각에 대한 단일한 읽기 전용 레이블입니다.
- [HkIconChip](./icon-chip.md) — 표시가 색이 아니라 아이콘일 때의 장식용 선행 글리프입니다.
- [HkStatusPill](./status-pill.md) — 컨트롤이 아닌 간결한 상태 판독값입니다.
