---
title: TagInput 태그 입력 필드
icon: tags
component:
  layer: layer1
  group: text-inputs
  order: 90
  vue: HkTagInput
  rust: TagInput
---

# TagInput 태그 입력 필드

`HkTagInput`은 태그 편집 필드입니다: 선택된 태그가 필드 안에 닫을 수 있는 칩으로 있고, 하나의 검색 가능한 카탈로그 패널이 포함 여부를 토글합니다. 값은 key의 순서 있는 배열입니다 — 순서는 호스트 상태이고, 추가는 끝에 붙으며, 제거는 제자리에서 잘라 내고, 재정렬은 같은 순서를 그대로 씁니다.

- 표준 십진 텍스트로 된 금액 하나는 [HkMoneyInput](./money-input.md)이고, 단위가 있는 토큰 예산은 [HkTokenInput](./token-input.md)입니다.
- `{{ token }}` 플레이스홀더의 채움 템플릿은 [HkTemplateField](./template-field.md)입니다 — 그곳의 칩은 key 배열이 아니라 문자열의 렌더링입니다.

## 임포트

```tsx
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TagInput, TagOption, TagInputSize
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

이 컴포넌트는 선택 상태를 소유하지 않습니다: `add` / `remove`는 key와 함께, `update:modelValue`는 다음 배열 전체와 함께 발생하며, 호스트가 prop을 되써 넣습니다.

## 카탈로그와 패널

`options`는 패널이 나열하는 카탈로그입니다 — 모든 옵션이 선택되었을 때 체크 글리프와 함께 계속 나열되므로, “이 태그가 쓰였는가”를 한눈에 읽을 수 있습니다. 행들은 그룹을 엄격히 따릅니다: 선택된 옵션이 먼저 호스트의 `modelValue` 순서대로, 그다음 선택되지 않은 옵션이 카탈로그 순서대로 옵니다. 토글은 패널을 결코 닫지 않고, 검색어는 두 그룹 안에서 다시 정렬하지 않고 걸러냅니다. 카탈로그가 갖지 않은 key는 칩의 레이블로 그 raw key를 렌더링하므로, 사용자 정의 태그는 카탈로그가 편집되어도 살아남습니다.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "eu-west", label: "Europe (West)", meta: "fra1", flag: "🇪🇺" },
  { key: "us-east", label: "United States (East)", meta: "iad1", flag: "🇺🇸" },
  { key: "ap-northeast", label: "Asia Pacific (North-East)", meta: "hnd1", flag: "🇯🇵" },
  { key: "legacy", label: "Legacy cluster", meta: "retired", disabled: true },
];
const column: CSSProperties = { maxWidth: "26rem" };
const regions = ref<readonly string[]>(["eu-west", "us-east"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={regions.value}
      onUpdate:modelValue={(keys: string[]) => {
        regions.value = keys;
      }}
      options={catalog}
      label="Deployment regions"
      hint="The first region is the primary one."
    />
  </div>
);
```

```hikari rust
let catalog = vec![
    TagOption { key: "eu-west".to_string(), label: "Europe (West)".to_string(), meta: Some("fra1".to_string()), flag: Some("🇪🇺".to_string()), ..Default::default() },
    TagOption { key: "us-east".to_string(), label: "United States (East)".to_string(), meta: Some("iad1".to_string()), flag: Some("🇺🇸".to_string()), ..Default::default() },
    TagOption { key: "ap-northeast".to_string(), label: "Asia Pacific (North-East)".to_string(), meta: Some("hnd1".to_string()), flag: Some("🇯🇵".to_string()), ..Default::default() },
    TagOption { key: "legacy".to_string(), label: "Legacy cluster".to_string(), meta: Some("retired".to_string()), disabled: true, ..Default::default() },
];
rsx! {
    div { style: "max-width:26rem",
        TagInput {
            model_value: vec!["eu-west".to_string(), "us-east".to_string()],
            options: catalog,
            label: Some("Deployment regions".to_string()),
            hint: Some("The first region is the primary one.".to_string()),
            id: Some("regions".to_string()),
        }
    }
}
```

Rust 미러는 패널을 필드의 마지막 자식으로 제자리에 렌더링합니다. Vue는 이를 공용 팝업 표면(데스크톱에서는 팝아웃, 휴대폰에서는 바텀 시트)으로 텔레포트하며, 바깥 클릭 닫기와 쌓임 순서는 호스트가 소유합니다.

## 자유 텍스트 태그와 용량

`allowCustom`이 있으면 입력한 검색어에 뒤쪽 “Use …” 행이 제시되어, 필드가 값을 새로 만들 수도 있습니다. `maxTags`는 용량 상한입니다: 상한에 도달하면 모든 추가 동작이 무력해지지만 칩의 ×는 계속 제거합니다 — 가득 찬 필드는 언제든 비울 수 있습니다.

```hikari tsx
import { ref, type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "cors", label: "CORS origin", keywords: "http tls" },
  { key: "admin", label: "Admin keyword" },
  { key: "beta", label: "Beta flag" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "26rem" };
const keywords = ref<readonly string[]>(["cors", "beta"]);

export default () => (
  <div style={column}>
    <HkTagInput
      modelValue={keywords.value}
      onUpdate:modelValue={(keys: string[]) => {
        keywords.value = keys;
      }}
      options={catalog}
      allowCustom
      maxTags={3}
      label="Request filters"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:26rem",
        TagInput {
            model_value: vec!["cors".to_string(), "beta".to_string()],
            options: vec![
                TagOption { key: "cors".to_string(), label: "CORS origin".to_string(), keywords: Some("http tls".to_string()), ..Default::default() },
                TagOption { key: "admin".to_string(), label: "Admin keyword".to_string(), ..Default::default() },
                TagOption { key: "beta".to_string(), label: "Beta flag".to_string(), ..Default::default() },
            ],
            allow_custom: true,
            max_tags: 3,
            label: Some("Request filters".to_string()),
            id: Some("filters".to_string()),
        }
    }
}
```

## 크기

`size`는 필드의 높이를 고르고 — `sm`, `md`(기본값), `lg` — 칩도 그에 맞춰 크기가 조정됩니다: `sm`은 작은 칩을 유지하고 다른 모든 단계는 중간 칩을 씁니다. `disabled`는 인라인 입력을 완전히 없애는데, 비활성화된 컨트롤은 포커스 가능해서는 안 되기 때문이며, 플레이스홀더를 정적 텍스트로 렌더링합니다. 그러면 박스가 `role="group"`과 함께 캡션을 직접 지닙니다.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkTagInput, type HkTagOption } from "@celestia-island/hikari";

const catalog: HkTagOption[] = [
  { key: "ops", label: "Ops" },
  { key: "billing", label: "Billing" },
];
const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "24rem" };

export default () => (
  <div style={column}>
    <HkTagInput modelValue={["ops"]} options={catalog} size="sm" label="Small" />
    <HkTagInput modelValue={["ops", "billing"]} options={catalog} size="md" label="Medium" />
    <HkTagInput modelValue={["ops"]} options={catalog} size="lg" label="Large" />
    <HkTagInput modelValue={["ops"]} options={catalog} disabled label="Disabled" placeholder="No tags" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:24rem",
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Sm,
            label: Some("Small".to_string()),
            id: Some("tags-sm".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string(), "billing".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Md,
            label: Some("Medium".to_string()),
            id: Some("tags-md".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            size: TagInputSize::Lg,
            label: Some("Large".to_string()),
            id: Some("tags-lg".to_string()),
        }
        TagInput {
            model_value: vec!["ops".to_string()],
            options: vec![
                TagOption { key: "ops".to_string(), label: "Ops".to_string(), ..Default::default() },
                TagOption { key: "billing".to_string(), label: "Billing".to_string(), ..Default::default() },
            ],
            disabled: true,
            label: Some("Disabled".to_string()),
            placeholder: Some("No tags".to_string()),
            id: Some("tags-off".to_string()),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `modelValue` | `Array as PropType<readonly string[]>` | `() => [] as readonly string[]` | — |
| `options` | `Array as PropType<readonly HkTagOption[]>` | `() => [] as readonly HkTagOption[]` | — |
| `allowCustom` | `Boolean` | `false` | — |
| `label` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `hint` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `maxTags` | `Number` | `undefined` | — |
| `searchPlaceholder` | `String` | `undefined` | — |
| `emptyText` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:modelValue` | `string[]` |
| `add` | `string` |
| `remove` | `string` |
| `update:open` | `boolean` |

### Rust

**속성** — `TagInput`

| 속성 | 타입 | 기본값 | 설명 |
| --- | --- | --- | --- |
| `model_value` | `Vec<String>` | `[]` | Selected keys, IN HOST ORDER (order is meaningful to hosts; add appends, remove splices). |
| `options` | `Vec<TagOption>` | `[]` | The catalog the panel lists. |
| `allow_custom` | `bool` | `false` | Offer the trailing "Use “&lt;query&gt;”" row (free-text tags). |
| `label` | `Option<String>` | `None` | Field caption; also names the panel and the control. |
| `placeholder` | `Option<String>` | `None` | Shown inside the field while no tag &amp; query — the inline input's placeholder. |
| `hint` | `Option<String>` | `None` | Muted helper line under the field. |
| `disabled` | `bool` | `false` | — |
| `size` | `TagInputSize` | `TagInputSize::Md` | — |
| `max_tags` | `u32` | `0` | Capacity cap; 0 means unlimited. |
| `search_placeholder` | `Option<String>` | `None` | Search field placeholder; falls back to `t("hikari::tagInput.search", "Search")`. |
| `empty_text` | `Option<String>` | `None` | "No matches" row text; falls back to `t("hikari::tagInput.empty", "No matches")`. |
| `id` | `Option<String>` | `None` | Element id the caption's `for` points at, and the seed of the listbox / row / custom stop ids (Vue generates one with `useId`; tairitsu has no analogue, so nothing is emitted when this is `None`). |
| `listbox_id` | `Option<String>` | `None` | Explicit listbox id; derived as `{id}-listbox` when omitted. |
| `open` | `bool` | `false` | Panel visibility (Vue: the local `open`). |
| `query` | `String` | `""` | The inline query (Vue: the local `query`). |
| `active_index` | `i32` | `-1` | The keyboard cursor: an index into the stops, `-1` = nothing active (Vue: the local `activeIndex`). |
| `onupdate_model_value` | `Option<EventHandler<Vec<String>>>` | `None` | Vue: `update:modelValue` — the full next array. |
| `onadd` | `Option<EventHandler<String>>` | `None` | Vue: the `add` emit (fires before `update:modelValue`). |
| `onremove` | `Option<EventHandler<String>>` | `None` | Vue: the `remove` emit (fires before `update:modelValue`). |
| `onupdate_open` | `Option<EventHandler<bool>>` | `None` | Vue: the `open` emit (every open/close edge). |
| `onquery` | `Option<EventHandler<String>>` | `None` | The inline query's writer — the Rust-side stand-in for Vue's local `query` ref writes (row filtering, "Use …" consumption). |
| `onactive` | `Option<EventHandler<i32>>` | `None` | The cursor's writer — the Rust-side stand-in for Vue's local `activeIndex` writes. |

<!-- api:end -->

## 접근성

- 인라인 입력은 콤보박스입니다: `role="combobox"`, `aria-expanded`, `aria-controls`(리스트박스 id), `aria-autocomplete="list"`가 있고, 행들은 `aria-selected`를 가진 `role="option"`이며, 활성 행은 `aria-activedescendant`로 게시되므로 포커스는 결코 필드를 떠나지 않습니다.
- ArrowDown / ArrowUp은 보이는 행들과 사용자 정의 행(항상 마지막 지점)을 순회하며 양 끝에서 감쌉니다. Enter는 활성 행을 활성화하고, 활성이 없으면 검색어가 아직 추가할 수 있는 첫 행을 추가합니다 — 선택된 행은 맹목적인 Enter 대상이 되지 않으므로, Enter가 사용자가 보고 있는 태그를 제거할 수는 없습니다.
- 빈 검색어에서 Backspace는 마지막 태그를 제거하고, Escape는 패널을 한 번 접으며 커밋된 태그를 결코 버리지 않습니다.
- Alt+ArrowUp / Alt+ArrowDown은 선택 그룹 안에서 활성 선택 행을 한 칸 옮깁니다 — 재정렬의 키보드 부분이며, 그룹 가장자리에서 단단히 멈춥니다.
- 셰브론은 필드의 제목(`label`, 없으면 지역화된 “Tags”)으로 이름 붙은 실제 버튼이고, 각 칩의 ×는 자기가 제거하는 태그의 이름을 댑니다.

## 관련 컴포넌트

- [HkMoneyInput](./money-input.md) — 표준 십진 텍스트 위의 통화 금액입니다.
- [HkTokenInput](./token-input.md) — 단위 선택기가 있는 토큰 예산입니다.
- [HkTemplateField](./template-field.md) — `{{ token }}` 채움 템플릿용 편집기입니다.
- [HkPlaceholderMarquee](./placeholder-marquee.md) — 들어맞지 않는 플레이스홀더를 위한 오버플로 전략입니다.
