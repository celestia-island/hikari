---
title: 데이터 테이블
icon: table
component:
  layer: layer2
  group: tables-lists
  order: 30
  vue: HkDataTable
---

# 데이터 테이블

`HkDataTable`는 타입 있는 필드 그리드 — Feishu/Airtable 형태 — 를 [HkTable](./table.md) 위에 **조합한** 것입니다. 열은 필드 모델(`HkDataField`: 텍스트, 숫자, 단일 선택, 다중 선택, 날짜, 불리언, 상태, 수식, 관계)에서 나오고, 행은 안정적인 id를 가진 레코드이며, 셀은 필드 키로 주소화합니다. 그리드(헤더 리듬, 섹션 밴드, 스크롤 등록, 접근성)는 HkTable에 남기고, 이 컴포넌트가 필드 헤더(`header-<key>` 슬롯), 타입 있는 셀 렌더링(`cell-<key>` 슬롯), 정렬, 편집, 수식/관계 접점을 더합니다.

**Vue 전용**입니다 — Rust 쌍둥이가 없어 이 페이지에는 `hikari rust` 펜스가 없습니다. 데이터 계층은 `HkDataTable.ops.ts`의 순수 함수들(정렬, 필터, 검색, 변환, CSV, 그룹, 페이지네이션, 요약, 가상화 윈도, 관계 helper)이고 컴포넌트는 그 위의 얇은 껍데기입니다.

### 타입 있는 필드

- `text` / `date` / `select` / `status` / `multi-select`는 텍스트로 렌더링하며 편집기는 텍스트 입력입니다(다중 선택은 쉼표로 분할, select/status는 trim).
- `number`는 숫자를 렌더링하고 숫자 입력으로 편집합니다. 해석할 수 없는 입력은 조용히 0이 되지 않고 원문을 유지합니다.
- `boolean`은 참일 때 체크를 렌더링하고 변환된 참/거짓 값으로 편집합니다.
- `formula`는 계산된 값을 렌더링하며 편집할 수 없습니다.
- `relation`은 호스트 훅 또는 원시 대상 id를 렌더링합니다. `editable`에서는 플레인 텍스트로 편집합니다(대상 id를 쉼표로 구분) — 선택기가 필요한 호스트는 자체 `cell-<key>` 슬롯을 제공합니다.

### 정렬, 검색, 필터

모든 헤더 셀은 오름차순 → 내림차순 → 해제를 순환하는 정렬 컨트롤을 가지며 `sort-change`를 발신합니다. `search`는 셀을 가로지른 부분 문자열 일치이고 `filters`는 필드 키를 기대값으로 매핑합니다(select / status / boolean은 정확 일치, 그 외는 대소문자 무시 부분 문자열). 둘 다 prop이며 컴포넌트는 도구 모음을 소유하지 않습니다.

### 수식

`formula` 필드는 hikari-wasm-formula 엔진이 `useFormula`를 통해 평가하는 수식 텍스트를 담습니다. 레코드는 `evalFormulaBatch`로 일괄 계산하고 `toFormulaCells`로 엔진의 값 영역에 투영합니다(배열은 쉼표로 연결, 객체는 공백). 엔진 오류는 셀을 경고색으로 칠하고 `code` / `detail`을 title에 넣습니다.

### 관계

관계 셀은 대상 레코드 id만 저장합니다. 컴포넌트는 다른 표를 결코 해석하지 않습니다. `relationDisplay(field, value)`를 전달하면 호스트가 자체 조회를 합니다. 없으면 원시 id를 쉼표로 연결합니다.

### 편집

완전히 **제어**됩니다: 셀을 두 번 클릭하고 Enter 또는 blur로 확정, Escape로 취소. 컴포넌트는 `update:records`(새 배열)와 `cell-change`를 발신하며 호스트의 배열을 결코 변경하지 않습니다 — `update:records`를 무시하는 호스트는 이전 값을 유지합니다.

<!-- api:start -->
## API

### Vue

**속성**

| 이름 | 타입 | 기본값 | 필수 |
| --- | --- | --- | --- |
| `fields` | `Array as PropType<HkDataField[]>` | — | ✓ |
| `records` | `Array as PropType<readonly HkDataRecord[]>` | `() => []` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |
| `bordered` | `Boolean` | `false` | — |
| `striped` | `Boolean` | `false` | — |
| `hover` | `Boolean` | `false` | — |
| `stickyHeader` | `Boolean` | `false` | — |
| `editable` | `Boolean` | `false` | — |
| `search` | `String` | `""` | — |
| `filters` | `Object as PropType<HkDataFilter>` | `() => ({})` | — |
| `emptyText` | `String` | `undefined` | — |
| `relationDisplay` | `Function as PropType<(field: HkDataField, value: unknown) => string>` | `undefined` | — |
| `caption` | `String` | `undefined` | — |
| `copyCells` | `Boolean` | `false` | — |

**이벤트**

| 이벤트 | 페이로드 |
| --- | --- |
| `update:records` | `HkDataRecord[]` |
| `cell-change` | `{ record: HkDataRecord; field: HkDataField; value: unknown }` |
| `sort-change` | <code>{ field: string &#124; null; direction: "asc" &#124; "desc" }</code> |

<!-- api:end -->
