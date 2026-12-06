---
title: Лента диапазона
icon: waves
component:
  layer: layer3
  group: canvas-visualization
  order: 320
  vue: HkRangeRibbon
---

# RangeRibbon Лента диапазона

`HkRangeRibbon` — это водопад из лент последовательности в двух слоях, проецируемых из одной последовательности, которую даёт хост. Верхний слой (`data-layer="minimap"`) — компактная полоса, рисующая сегменты каждой дорожки, обрезанные по **домену**, и никогда не следующая за окном, поэтому место, на которое смотришь, остаётся находимым; он владеет поверхностью кисти, рамкой окна, двумя внешними затемнениями, обеими ручками краёв и кнопкой сброса. Нижний слой (`data-layer="detail"`) — более высокий список дорожек, сосредоточенный на выбранном окне, с треком, нормированным к этому окну.

- Прибегай к нему, когда у длинной последовательности есть структура, на которую нужно указать — кадры повтора, слоты расписания, просадка бюджета, — и читателю нужно выбрать из неё поддиапазон, не теряя целого.
- Лента не владеет **никаким словарём содержимого**: `lanes` — твоя структура строк, `segments` — её части, а `domain` — ось, на которой они измеряются (по умолчанию `[0, 1]`, привычные 0%…100%).
- Режим `minimal` — это голая полоса диапазона с двумя ручками без строк дорожек и слоя детализации, для значения формы, а не для графика. Простое значение прогресса — `HkProgressBar`; график временного ряда — [TrendChart](./trend-chart.md).

## Импорт

```tsx
import {
  HkRangeRibbon,
  type RibbonLane,
  type RibbonSegment,
  type RibbonTone,
} from "@celestia-island/hikari";
```

`HkRangeRibbon` **не имеет двойника на Rust**: крейт не поставляет `RangeRibbon`, поэтому страница на Rust получает полосу только размещая островок Vue. Поэтому все три раздела ниже — фрагменты TSX.

## Дорожки, сегменты и ось домена

Дорожка — это `{ key, label }`, а сегмент — `{ id, lane, start, end, label }` плюс необязательные `tone` (`success` / `secondary` / `warning` / `error` / `muted`), `status` (`pending` / `error`), свободный `kind`, передаваемый как `data-kind` для крючков стилизации, и карточка `tip` (`{ title, lines? }`), показываемая при наведении или фокусе.

`start` и `end` — **абсолютные координаты на оси домена вызывающего**, никогда не доли масштабированного вида. Окно `[0.35, 0.67]` начинает деталь на 0 и заканчивает её на 100%, как бы ни был расположен домен; с осью по умолчанию эти координаты — привычные 35%…67%. Содержимое вне домена обрезается, а пространство внутри него, которое содержимое не заполняет, остаётся пустым — 10% вступления — просто пустое вступление.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "edge-eu", label: "edge-eu" },
  { key: "edge-us", label: "edge-us" },
  { key: "edge-apac", label: "edge-apac" },
];

const segments: RibbonSegment[] = [
  { id: "eu-1", lane: "edge-eu", start: 0, end: 0.22, label: "deploy", tone: "success" },
  { id: "eu-2", lane: "edge-eu", start: 0.22, end: 0.35, label: "drain", tone: "warning" },
  { id: "eu-3", lane: "edge-eu", start: 0.35, end: 0.72, label: "steady", tone: "success" },
  { id: "us-1", lane: "edge-us", start: 0.05, end: 0.28, label: "deploy", tone: "success" },
  { id: "us-2", lane: "edge-us", start: 0.4, end: 0.48, label: "incident", tone: "error", status: "error" },
  { id: "us-3", lane: "edge-us", start: 0.48, end: 0.9, label: "steady", tone: "success" },
  { id: "apac-1", lane: "edge-apac", start: 0.12, end: 0.6, label: "ramp", tone: "secondary" },
  { id: "apac-2", lane: "edge-apac", start: 0.6, end: 1, label: "steady", tone: "success" },
];

const window = ref<number[] | null>([0.3, 0.55]);

export default () => (
  <div style={{ width: "720px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
    />
  </div>
);
```

`window` управляемое, когда ты его передаёшь, и неуправляемое, когда опускаешь его целиком (`undefined`), а `window === null` — управляемый полный вид. Поскольку испускаемое значение всегда в координатах домена, ты можешь фильтровать им свой собственный список строк без изменений — никакого пересчёта на стороне хоста.

## Кисть, клавиатура и сброс

Перетаскивай по полосе, чтобы набросать новое окно, тяни любую ручку края, чтобы его изменить, и сбрасывай кнопкой сброса, двойным щелчком по полосе, Escape в любом месте внутри ленты или Home, пока поверхность диапазона (полоса, ручка или кнопка сброса) в фокусе. Сама полоса — фокусируемый `role="slider"`: клавиши-стрелки сдвигают окно, а Shift плюс стрелки изменяют его, шагами в 5% пролёта оси. Каждая ручка — собственный слайдер и сдвигает только свой край.

`minWindow` — нижняя граница ширины окна в единицах домена (по умолчанию `0.02`), ограниченная пролётом оси. `windowEnabled={false}` — аварийный выключатель: лента становится статичным видом всего домена, переданное окно игнорируется, и каждое средство окна — ручки, затемнения, сброс — исчезает.

```hikari tsx
import { HkRangeRibbon, type RibbonLane, type RibbonSegment } from "@celestia-island/hikari";
import { ref } from "vue";

const lanes: RibbonLane[] = [
  { key: "cpu", label: "cpu" },
  { key: "io", label: "io" },
];

const tones = ["success", "warning", "error", "secondary"] as const;
const segments: RibbonSegment[] = lanes.flatMap((lane, laneIndex) =>
  Array.from({ length: 14 }, (_, i) => ({
    id: `${lane.key}-${i}`,
    lane: lane.key,
    start: i / 14,
    end: (i + 1) / 14,
    label: `${lane.label} ${i + 1}`,
    tone: tones[(i + laneIndex) % tones.length],
    tip: { title: `${lane.label} slot ${i + 1}`, lines: [`${Math.round((i / 14) * 100)}% – ${Math.round(((i + 1) / 14) * 100)}%`] },
  })),
);

const window = ref<number[] | null>(null);
const selected = ref<string | null>(null);

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "640px" }}>
    <HkRangeRibbon
      lanes={lanes}
      segments={segments}
      window={window.value}
      selectedId={selected.value}
      minWindow={0.08}
      onWindowChange={(next: [number, number] | null) => { window.value = next; }}
      onSelect={(id: string) => { selected.value = id; }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      {window.value ? `window ${window.value[0].toFixed(2)} – ${window.value[1].toFixed(2)}` : "no window (full view)"}
      {selected.value ? ` · selected ${selected.value}` : ""}
    </p>
  </div>
);
```

Сегмент — это `role="button"` с `tabindex={0}`, испускающий `select` по щелчку и по Enter или Space, поэтому оба канала, нужных читателю — выбрать диапазон, выбрать сегмент — существуют. `selectedId` принадлежит хосту: передай id обратно, и сегмент нарисуется выбранным.

## Ось, `headroom` и минимальный режим

`domain` — ось, на которой всё измеряется. Она санируется: два конечных числа с положительным пролётом, перевёрнутая пара сортируется, а всё остальное (не массив, неконечные члены, нулевая ширина) откатывается к единичной оси. Так выражаются бюджет в 200% (`[0, 2]`), центрированная ось (`[-0.5, 1.5]`) или масштабированное окно интереса (`[0.2, 0.8]`).

`headroom` — **устаревшее** сокращение для случая завершающей оси: положительное значение означает, что ось — `[0, 1 + headroom]`, поэтому чтение «110%» — это `headroom={0.1}`, а валидный `domain` перевешивает его. Оно совместимо с исходниками старого свойства, но намеренно **не** совместимо по поведению: нет специального ограничения хвоста, вся лента читает `[0, 1 + headroom]` как свою систему координат, поэтому старый зарезервированный хвост становится выбираемой осью, а состояние сброса — конец оси, а не 100% содержимого. Новый код должен передавать `domain`.

`minimal` подавляет строки дорожек миникарты и весь слой детализации, сохраняя голую полосу в контейнере обзора. `segments` и `selectedId` в этом режиме игнорируются — нет DOM сегментов, из которого выбирать, — а ручки рисуются только для окна, отличного от null, поэтому управляемое чтение «выбрано всё» хочет `window={[0, 1]}` на домене по умолчанию.

```hikari tsx
import { HkRangeRibbon } from "@celestia-island/hikari";
import { ref } from "vue";

const low = ref(0);
const high = ref(1);

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "420px" }}>
    <HkRangeRibbon
      minimal
      lanes={[]}
      segments={[]}
      domain={[0, 1]}
      window={[low.value, high.value]}
      onWindowChange={(next: [number, number] | null) => {
        if (!next) { low.value = 0; high.value = 1; return; }
        low.value = next[0];
        high.value = next[1];
      }}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>
      budget window {Math.round(low.value * 100)}% – {Math.round(high.value * 100)}%
    </p>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `lanes` | `Array as PropType<RibbonLane[]>` | — | ✓ |
| `segments` | `Array as PropType<RibbonSegment[]>` | — | ✓ |
| `selectedId` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `window` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `windowEnabled` | `Boolean` | `true` | — |
| `minWindow` | `Number` | `MIN_WINDOW_FALLBACK` | — |
| `domain` | <code>Array as PropType&lt;number[] &#124; null&gt;</code> | `undefined` | — |
| `headroom` | `Number` | `0` | — |
| `minimal` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `string` |
| `windowChange` | <code>WindowRange &#124; null</code> |

<!-- api:end -->

## Доступность

- Полоса — `role="slider"` с `aria-orientation="horizontal"`, `aria-valuemin` / `aria-valuemax` / `aria-valuenow` и `aria-valuetext`, называющим оба конца окна ("35% – 67%"), названная `aria-label` ("Observation range") и описанная элементом подсказки, несущим инструкцию перетаскивания. При `windowEnabled={false}` она становится `aria-disabled="true"`, и её tabindex падает до `-1`.
- Обе ручки краёв — собственные `role="slider"`, названные "Window start" и "Window end", каждая со своими min / max / now, чтобы пару нельзя было молча сдвинуть друг через друга.
- Сегменты — `role="button"` и принимают фокус: Enter и Space испускают `select`, а наведение или фокус на сегменте всплывает его карточку tip как `role="tooltip"`. Подсказка — декорация — доступное имя — собственная подпись сегмента.
- Escape возвращается хосту, когда у ленты нет окна и нет живого перетаскивания, поэтому диалог над лентой всё равно закрывается по первому Escape. Home сбрасывает только пока сама поверхность диапазона в фокусе, что сохраняет нативное поведение Home у сфокусированного сегмента.
- Колонка подписей измеряется JS и публикуется как корневая переменная CSS, поэтому оба слоя начинаются с одного встроенного x; хост, который стилизует поверх подписей, сохраняет выравнивание, пока не скрывает их.

## Связанные компоненты

- [TrendChart](./trend-chart.md) — та же идея окна, но как график, когда читателю нужна форма значений, а не структура последовательности.
