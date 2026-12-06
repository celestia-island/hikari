---
title: 게이트 창
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow 삭제 게이트 창

- 확인 표면은 평범한 창입니다(아래는 [HkModal](./modal.md)) — 제목, 본문, 닫기. 게이트가 새로운 오버레이를 만들지는 않습니다.
- 확인 컨트롤은 `danger` 톤으로 마운트된 [HkSerpentineUnlock](./serpentine-unlock.md)이고, 레인, 손잡이, 키보드 경로, 스냅백을 모두 소유합니다.
- 메시지 슬롯은 핵심 사실마다 [HkDeleteFact](./delete-fact.md) 칩 하나씩로 채워야 합니다. 그러면 익명의 덕어리를 가리키는 대신 그 동작이 대상을 눈에 보이게 이름붙입니다.

- 비용이 다른 사람의 데이터로 측정되는 모든 삭제류 동작에 쓰십시오: 워크스페이스, 저장소 집합, 첨부 물이 있는 계정.
- 슬롯의 HOUSE RULE은 스타일 제안이 아니라 계약의 일부입니다: 문구는 대상의 이름(있다면 로케일별 별칭도), 소유자, 크기 또는 카운터, 그리고 그에 붙은 모든 것의 이름을 담아야 하며, 각각을 사실 칩으로 감싸야 합니다.
- 단지 버튼만 필요한 확인은 [HkConfirmDialog](./confirm-dialog.md)입니다. 이 창은 사용자에게 실제의 손 집중력을 요구하므로, 바로 그래서 되돌일 수 없는 동작에만 쓰입니다.

## 임포트

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow`는 Vue 전용입니다: `packages/components/src`에는 `delete_gate_window.rs`도 `pub fn DeleteGateWindow`도 없으므로 이 페이지의 Rust 쪽은 이 웨이브에서 대응물이 없습니다. 이 컴포넌트는 얕은 조합입니다 — `HkSerpentineUnlock` 주위에 `HkModal`을 렌더링하고 메시지 슬롯을 전달하므로, 같은 게이트가 필요한 Rust 호스트는 미러 모달과 자기의 확인 컨트롤을 조합합니다.

## 창과 그 메시지

`open`은 창의 표시 여부(`v-model:open`), `title`은 창 제목, 기본 슬롯은 메시지 영역입니다 — 창이 그 주위에 래퍼를 렌더링하므로 칩은 클래스 이름을 모르고도 들어갑니다. 창을 닫으면 동작이 중단됩니다: `update:open`이 false가 되고 다른 일은 없습니다. `confirm`은 완전한 이동을 목표에서 놓은 뒤 정확히 한 번 발생하고 실제 삭제는 부모가 거기서 수행합니다.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label`은 확인하는 사용자가 삭제하려는 대상("이 워크스페이스")입니다: 게이트 자체의 힌트 줄과 접근 가능한 이름에서 이동을 이름붙이므로 문장에 들어가는 명사구로 유지하십시오. `grabHint`는 손잡이를 잡기 전의 안내이고 `trackingHint`는 추적 중의 안내입니다.

## 이동과 톤, 그리고 비용

`turns`는 모서리 수 범위 `[min, max]`(양편 포함)이고 실제 수는 그 안에서 시드로 뽑아 센구성 가능한 홀수 값으로 맞추는데, 레인의 마지막 구간은 구조적이므로 짝수 요청은 내려 클램프되고 범위를 생략하면 기본값 `[3, 5]`을 유지합니다. 더 중대한 삭제는 더 많은 턴을 요구하며, 이것이 제스처의 비용을 조정하는 유일한 노브입니다.

`seed`는 레인을 재현 가능하게 합니다. 프로덕션은 그것을 생략하여 마운트마다 새 랜덤 미로를 생성하고, 테스트와 디자인 리뷰는 고정된 시드를 전달합니다. `disabled`는 삭제 RPC가 진행 중일 때 게이트를 끄니다. 레인은 마운트당 한 번 생성되므로 같은 창을 다시 여더라도 새 미로가 그려지지 않습니다. 두 번째 대상에 새 레인이 필요한 호출자는 창을 다시 마운트해야 하는데(변경되는 `key`), 게이트 컴포넌트자체의 `resetKey`는 이 래퍼가 전달하지 않기 때문입니다.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## 이벤트와 부모의 역할

창은 세 가지를 보고합니다: `update:open`(창이 닫히길 요청), `confirm`(이동 완료), `cancel(progress)`(조기 놓음 — 손잡이가 레인을 얼마나 진행했는지 `0..1`를 담으며, 부모가 기록하거나 무시할 수 있습니다). `confirm` 시 부모의 역할은 삭제 자체이고, 그것이 실행되는 동안 게이트는 바쁘게 유지되며 그것이 `disabled`의 용도입니다.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

위의 `onConfirm`은 `disabled`를 바꿀어 게이트를 얼립니다 — 삭제가 도는 동안 두 번째 누름으로 레인이 다시 장전되지 않습니다. 새 대상으로 창을 다시 여는 부모는 대상의 신원도 바꿔야 하는데, 레인 자체는 `seed` 또는 재마운트로만 다시 시드되기 때문입니다.

**Vue 전용.** 이 페이지의 모든 예제는 Import 절에서 밝힌 이유로 TSX 전용입니다: 조합에는 Rust 쌍이 없습니다. Rust 페이지는 미러 모달을 자기의 확인 표면과 함께 마운트하여 같은 형태에 도달하고, 레인 자체의 계약은 [SerpentineUnlock](./serpentine-unlock.md)를 참조합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## 접근성

- 창은 평범한 모달 표면입니다: `h1` 제목, 메시지 슬롯, 닫기 경로. Escape와 오버레이는 모달 자체의 닫기 규칙을 따르므로 게이트는 새로운 계약을 만들지 않고 가족의 닫기 계약을 상속합니다.
- 게이트자체는 `label`로 이름 붙은 `role="group"`입니다 — 스크린 리더 사용자는 "이 워크스페이스, 그룹"을 듣고 다음 힌트 줄을 듣는데, 그 줄은 `aria-live="polite"`이고 시도가 진행되면서 바뀝니다.
- 게이트는 포커스 가능하고(활성 시 `tabindex="0"`, `disabled` 시 `-1`) 완전한 키보드 경로를 가집니다: `Space`를 누르고 있으면 잡고, 화살표 키로 조종하며, 목표에서 `Enter`를 누르고, `Escape`는 취소합니다. 따라서 게이트는 포인터 전용 컨트롤이 아닙니다.
- 부모가 완료된 이동에 대해 작업하는 동안 게이트는 `aria-busy`이고 힌트 줄은 성공 표시 대신 스피너를 보여 줍니다 — 게이트는 삭제 성공 여부를 알 수 없으며, 여기에 반드시 표시를 둔다면 자기가 소유하지 않은 완료를 주장하게 됩니다.
- 사실 칩은 레이블과 값을 가진 평범한 span이고 메시지 안에서 텍스트로 읽히므로 그 주변의 문장 구조는 부모가 작성할 몸입니다 ("삭제 중: … 에서 생성된 …").

## 관련 컴포넌트

- [SerpentineUnlock](./serpentine-unlock.md) — 이 창이 유일한 확인 경로로 마운트하는, 의도적인 동작을 위한 컨트롤입니다.
