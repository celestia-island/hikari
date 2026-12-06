---
title: 삭제 사실
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact 삭제 사실

- 사용자가 대상을 인지하는 데 필요한 사실마다 칩을 하나씩 제공하십시오: 이름(있다면 별칭도), 소유자, 크기 또는 카운터, 그리고 붙은 자원의 이름.
- 칩은 의도적으로 아주 작고 상태가 없습니다: 레이블 부분과 값 부분을 가진 `<span>` 쌍이고 포커스할 것도 닫을 것도 없습니다.
- 이를 품는 게이트는 [DeleteGateWindow](./delete-gate-window.md)이고, 삭제를 실제로 확인하는 컨트롤은 [SerpentineUnlock](./serpentine-unlock.md)입니다.

## 임포트

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact`는 Vue 전용입니다: `packages/components/src`에는 `delete_fact.rs`도 `pub fn DeleteFact`도 없으므로 이 페이지의 Rust 쪽은 이 웨이브에서 대응물이 없습니다. 두 prop 모두 필수 문자열입니다 — `label`은 사실의 이름("이름", "소유자", "저장소")이고 `value`는 그 사실의 값("ml-lab", "demiurge", "7")입니다.

## 레이블과 값

컴포넌트는 자기 래퍼 안에 정확히 두 개의 span을 렌더링합니다: 사실의 이름을 위한 `.hk-delete-fact-label`과 값을 위한 `.hk-delete-fact-value`입니다. 구분자도, 아이콘도, 슬롯도 없습니다 — 둘 사이의 시각적 구분은 시트가 관리하므로 칩은 독자적인 카드가 아니라 메시지 중간의 두 단어 구절로 남습니다.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

위의 두 값은 모두 평범한 문자열이고 그것이 prop 범위 전체입니다: 칩은 마크업이나 중첩 태그, 링크를 렌더링할 수 없습니다. 값 자체가 목록인 사실("ci-cache, datasets, checkpoints")은 하나의 문자열로 써지고 나머지는 메시지의 본문이합니다.

## 게이트 메시지 안에서

칩의 진짜 자리는 삭제 창의 기본 슬롯입니다. 그 창이 메시지 래퍼를 직접 렌더링하므로 칩은 그대로 들어갑니다 — 클래스 이름도, 레이아웃 걱정도 없습니다 — 그리고 각각은 사용자가 손잡이를 잡기 전에 읽는 문장의 일부가 됩니다.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## 사실마다 하나씩

이 태그를 컴포넌트로 만들 가치가 있게 하는 규칙은 다음과 같습니다: 삭제 게이트는 아무것도 익명으로 남기지 않아야 합니다. 사용자가 대상을 아는 별칭, 그것을 알아차릴 소유자, 한눈에 확인할 수 있는 카운터, 그리고 함께 사라지는 것들의 이름 — 각 사실에 저마다 칩이 붙는데, 칩은 눈이 바로 줄 수 있는 것이고 문단은 버튼에 이르는 길에서 눈이 건너뜁는 것이기 때문입니다.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

두 번째 문단은 이 태그가 만들어진 목적을 하는 모습을 보여 줍니다: 칩은 문장 *안에* 놓이므로 읽는 순서도 표가 아니라 문장의 순서를 따릅니다. **Vue 전용.** 이 컴포넌트에는 Rust 쌍이 없으므로 이 페이지의 모든 예제는 TSX 전용입니다. Rust 삭제 게이트는 같은 사실을 자기의 확인 컨트롤 옆에 평범한 span으로 렌더링합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## 접근성

- 칩은 래퍼 `<span>` 안의 두 개의 평범한 `<span>`입니다: 역할도, `aria-label`도, 포커스 가능한 부분도 없으므로 주변 문장 안에서 그자체로 — "이름 ml-lab" — 읽힙니다.
- 레이블과 값이 시각적으로는 구분되지만 쌍으로 알려지지 않으므로, 레이블은 온전한 문장보다 짧은 명사("이름", "소유자")여야 합니다. 스크린 리더는 두 단어를 연속으로 듣고 래퍼는 아무것도 말해 주지 않습니다.
- 칩 내부에는 상호작용하는 것이 없으므로 Tab 정지점이 되지 않고, 아래에 있는 게이트의 손잡이에서 누름을 가로채갈 수도 없습니다.
- 칩은 색상만으로 신호를 전달하지 않습니다: 강조는 타이포그래피이고, 레이블과 값의 구분은 둘 다 텍스트로 남으므로 강제 색상 모드에서도 살아남습니다.
- 칩은 제목이나 랜드마크가 아닙니다 — 여러 사실이 있는 게이트도 접근성 구조는 하나로, 창의 제목과 메시지 슬롯 뿐입니다.

## 관련 컴포넌트

- [DeleteGateWindow](./delete-gate-window.md) — 이 칩이 채우기 위해 존재하는 확인 창으로, 그 메시지 슬롯이 칩의 유일한 의도된 자리입니다.
