---
title: 마스터-디테일
icon: columns-2
component:
  layer: layer3
  group: page-scaffold
  order: 400
  vue: HkMasterDetail
---

# MasterDetail 마스터-디테일

`HkMasterDetail`은 가족의 표준 두 판 명부-세부 콘솔입니다 — 받는 편지함, 리플레이 브라우저, 감사 로그, 모드 명부 — 행 하나를 고르면 그 것이 목록 옆에 나타나는 모든 목록입니다. **호스트가 경계를 정하는** 전체 높이 flex 행(루트에 `height: 100%`) 이고, 명부 열은 고정된 밀착 사이드바이며, 세부 영역은 나머지를 차지하고 내부에서 스크롤되며 **카드 프레임이 없습니다** — 라운드도, 그림자도, 거터도 없습니다. 페이지 자체는 절대 스크롤되지 않습니다.

- 행과 그 내용을 동시에 보여야 하고 명부가 자기 스크롤이 필요할 만큼 길 때 쓰십시오.
- 세부는 **레이아웃 영역**이지 뜨는 카드가 아닙니다. 이는 기록된 제품 결정이므로 판을 카드로 감싸지 마십시오.
- 선택은 호스트의 것입니다: 컴포넌트는 `detailOpen`을 받고 `close`를 되돌려 줍니다. 어느 행이 선택되었는지는 절대 소유하지 않습니다.
- 둘 다 보여주는 대신 명부와 세부를 전환하는 페이지는 [AdaptiveDialog](./adaptive-dialog.md)이고, 기록 그리드는 [AdminTablePage](./admin-table-page.md)입니다.

## 임포트

```tsx
import { HkMasterDetail, type HkMasterDetailSlots } from "@celestia-island/hikari";
```

`HkMasterDetail`에는 **Rust 대응물이 없습니다** — 크레이트에 `MasterDetail`이 없습니다 — 따라서 아래 세 섹션은 모두 TSX 펜스입니다.

## 두 판, 헤드 밴드, 닫기 어포던스

명부 열은 `listWidth`(기본값 `"20rem"`)나비이고 1px 구분자가 있으며, 세부는 남은 너비를 차지합니다. `listWidth`는 그리드 트랙이 아니라 평범한 CSS **너비**를 받습니다: 트랙처럼 보이는 값(`minmax(…)`, `1fr`, `repeat(…)`) 은 거부되고 `20rem`으로 대체되며, 서로 다른 잘못된 값마다 개발 전용 경고가 한 번 나옵니다. 폐기된 문법은 트랙이었는데 너비로는 유효하지 않기 때문에 브라우저가 선언을 버리고 열이 접혀버렸습니다.

세부 판의 헤드 밴드(`.hk-master-detail-detail-head`)는 내용이 있을 때만 렌더링됩니다: 호스트의 `actions` 슬롯, 닫기 어포던스, 또는 둘 다. 닫기 어포던스는 세부가 **열려 있고** `close` 리스너가 바인딩되어 있을 때만 렌더링됩니다 — 호스트가 선택 해제할 수 없는 판에는 눌러야 할 버튼이 없고, 닫힌 판에는 닫을 것이 없습니다. 동작은 닫기 버튼 앞에 옵니다.

`detailTitle`은 필수입니다: 세부 영역을 이름붙이고, 좁은 창 형태에서는 창의 보이는 제목이 됩니다.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const messages = [
  { id: "m-1", from: "ada", subject: "Edge rollout", body: "Can we stage the rollout on edge-eu first?" },
  { id: "m-2", from: "grace", subject: "Budget", body: "The October budget is 12% over the plan." },
  { id: "m-3", from: "linus", subject: "Incident 41", body: "Postmortem draft is in the wiki under IR-41." },
];

const selected = ref<string | null>("m-1");

export default () => (
  <div style={{ height: "320px", border: "1px solid rgb(var(--color-text) / 12%)" }}>
    <HkMasterDetail
      detailOpen={selected.value != null}
      detailTitle="Message"
      emptyTitle="Pick a message"
      emptyDescription="The roster on the left lists every message in this mailbox."
      listWidth="16rem"
      onClose={() => { selected.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  aria-current={selected.value === message.id ? "true" : undefined}
                  onClick={() => { selected.value = message.id; }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px" }}
                >
                  {message.subject}
                </button>
              </li>
            ))}
          </ul>
        ),
        detail: () => {
          const message = messages.find((entry) => entry.id === selected.value);
          return message ? (
            <article>
              <h2>{message.subject}</h2>
              <p>{message.from}</p>
              <p>{message.body}</p>
            </article>
          ) : null;
        },
      }}
    />
  </div>
);
```

## 좁은 뷰포트: 두 가지 형태

`splitAt`(기본값 `768`, 가족의 휴대폰 브레이크포인트) 미만에는 두 가지 좁은 형태가 있고, 어느 것이 적용되는지는 **닫기 가능성**에 달려 있습니다. 너비가 아닙니다:

- `close`를 바인딩한 호스트는 선택을 해제할 수 있으므로 세부가 `HkModal`을 탄니다(휴대폰에서는 바닥쪽 시트로 도킹). 모달은 **마운트된 채로** 남아 `detailOpen`으로 구동되므로 닫으면 창 자체의 퇴장 모션이 실행되고 포커스가 복원됩니다 — 닫는 중에 언마운트하면 키보드 포커스가 `<body>`에 방치되게 됩니다.
- `close`를 **바인딩하지 않은** 호스트는 선택을 해제할 수 없습니다. 모달은 스크림, 포커스 트랩, 본문 스크롤 잠금 뒤에 사용자를 가둘 것이므로 세부가 열 전체가 되는 대신 호스트 소유 탐색이 되며 오버레이가 전혀 없습니다.

### 형태를 렌더마다 다시 결정하는 이유

그 결정은 의도적으로 매 렌더마다 다시 읽힙니다: `instance.vnode.props.onClose`는 추적되지 않는 읽기므로 computed는 첫 답을 고정해 버리고, 마운트 후에 `close`를 바인딩한 호스트는 잘못된 형태에 갇혀 버립니다.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const items = ["Alpha", "Bravo", "Charlie"];
const picked = ref<string | null>(null);

// A dismissable host: on a narrow viewport this pane becomes the window.
export default () => (
  <div style={{ height: "300px" }}>
    <HkMasterDetail
      detailOpen={picked.value != null}
      detailTitle="Item"
      closeLabel="Close item"
      onClose={() => { picked.value = null; }}
      v-slots={{
        list: () => (
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {items.map((item) => (
              <li key={item}>
                <button type="button" onClick={() => { picked.value = item; }}>{item}</button>
              </li>
            ))}
          </ul>
        ),
        detail: () => <p>{picked.value}</p>,
        actions: () => <button type="button">Copy</button>,
      }}
    />
  </div>
);
```

미리보기를 768px 미만으로 줄이면 같은 마크업이 바닥쪽 시트가 되고, `onClose` 바인딩을 지우면 in-flow 열이 됩니다. 컴포넌트의 다른 것은 아무것도 바뀌지 않습니다.

## 빈 상태, 스크롤 레일, 슬롯

넓은 레이아웃에서 `detailOpen`이 false이면 세부 판은 세부 대신 `HkEmptyState`(`boxed`, `emptyTitle` / `emptyDescription` / `emptyIcon`)를 렌더링됩니다 — 빈 오른쪽 절반은 깨진 레이아웃으로 읽힐 터이기 때문입니다. `emptyTitle`은 현지화된 "선택된 항목 없음"으로 되돌아갑니다.

두 in-flow 형태 모두 스크롤되는 박스가 아니라 판에 붙은 **오버레이 스크롤바 레일**을 소유합니다. 스크롤되는 박스 안의 트랙은 내용과 함께 이동해 버리기 때문입니다. 좁은 **창** 형태는 자체 레일이 없습니다: `HkModal`의 본문이 스크롤되고 그 레일은 모달의 것입니다.

세 슬롯은 평범한 렌더링됩니다이고 판은 **상태를 내주지 않습니다**: `list`는 명부 열, `detail`은 선택된 본문, `actions`는 후미 헤드 동작(닫기 어포던스 앞에 렌더링됩니다)입니다.

```hikari tsx
import { HkMasterDetail } from "@celestia-island/hikari";
import { ref } from "vue";

const entries = Array.from({ length: 24 }, (_, i) => ({ id: `row-${i}`, label: `Replay ${i + 1}` }));
const open = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ height: "260px" }}>
      <HkMasterDetail
        detailOpen={open.value}
        detailTitle="Replay"
        emptyTitle="No replay selected"
        emptyDescription="Pick a replay from the roster."
        splitAt={4000}
        v-slots={{
          list: () => (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "8px", fontSize: "12px" }}>
                <span>Replays</span>
                <span>{entries.length}</span>
              </div>
              <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {entries.map((entry) => (
                  <li key={entry.id}>
                    <button type="button" onClick={() => { open.value = true; }} style={{ width: "100%", textAlign: "left", padding: "6px 8px" }}>
                      {entry.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ),
          detail: () => {
            const last = entries[entries.length - 1];
            return (
              <div>
                <p>Frame timeline for {last?.label}.</p>
                {Array.from({ length: 20 }, (_, i) => (
                  <p key={i} style={{ margin: 0 }}>t = {i * 0.5}s</p>
                ))}
              </div>
            );
          },
        }}
      />
    </div>
    <button type="button" onClick={() => { open.value = !open.value; }}>Toggle detail</button>
  </div>
);
```

`splitAt={4000}`은 실제 뷰포트에서 좁은 in-flow 형태를 강제하므로, 명부 없이도 판의 레일과 스크롤이 작동하는지 보기에 가장 쉬운 방법입니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `detailOpen` | `Boolean` | `false` | — |
| `detailTitle` | `String` | — | ✓ |
| `emptyTitle` | `String` | `""` | — |
| `emptyDescription` | `String` | `undefined` | — |
| `emptyIcon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `listWidth` | `String` | `"20rem"` | — |
| `splitAt` | `Number` | `768` | — |
| `closeLabel` | `String` | `undefined` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `close` | — |

<!-- api:end -->

## 접근성

- 세부 영역은 `detailTitle`로 이름 붙은 `role="region"` 의 `section`이므로 스크린 리더 사용자가 건너뛸 수 있는 랜드마크입니다 — `detailTitle`이 선택 사항이 아니라 필수인 이유가 바로 그것입니다.
- 닫기 어포던스는 `aria-label`이 `closeLabel`(기본적으로 현지화된 "닫기")인 아이콘 전용 `HkIconButton`이고, `close` 리스너가 있고 세부가 열려 있을 때만 렌더링됩니다 — 아무 일도 할 수 없는 컨트롤은 탭 순서에 절대 들어가지 않습니다.
- 좁은 창 형태에서는 같은 `closeLabel`이 모달 자체의 닫기 버튼에도 전달되므로 호스트의 사용자 정의 레이블이 두 형태에서 동일하게 읽힙니다.
- 명부 열에는 내장 역할이나 이름이 **없습니다**: `list` 슬롯의 내용이 자기 의미를 소유합니다(`ul`, 테이블, `HkScrollContainer`). 컴포넌트는 이름을 지정하지 않습니다.
- 빈 상태는 `emptyTitle`로 스스로 이름을 지정하는 `HkEmptyState`입니다. 두 판이 스크린 리더에게 모호하다면 호스트의 `list` 슬롯가 어느 판이 무엇인지 말해야 합니다.
- 판의 스크롤 레일은 장식적인 크롬입니다. 스크롤 자체는 네이트브이므로 키보드 사용자는 레일이 아니라 평범한 포커스로 판을 이동합니다.

## 관련 컴포넌트

- [AdminTablePage](./admin-table-page.md) — 세부가 화면에 남을 필요가 없을 때 쓰는, 헤더와 상태를 가진 전체 페이지 목록인 명부 페이지입니다.
