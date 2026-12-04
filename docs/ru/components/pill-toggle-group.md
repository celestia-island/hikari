---
title: PillToggleGroup Группа пилюль-переключателей
icon: pill
component:
  layer: layer1
  group: choice-controls
  order: 70
  vue: HkPillToggleGroup
---

# PillToggleGroup Группа пилюль-переключателей

`HkPillToggleGroup` — сегментированная дорожка пилюль: ряд небольших кнопок-переключателей, делящих один хром, где каждая пилюля может быть включена одновременно с другими. Это мультивыборочный аналог полосы вкладок — ползущий индикатор вкладки говорит «одно из этих», тогда как собственный оттенок пилюли говорит «эта включена, и соседние тоже могут быть». Обращайтесь к нему, когда несколько независимых граней переключаются вместе: полоса фильтров, набор отображаемых столбцов, оверлеи вида.

- Один выбор из короткого списка — это группа [HkRadio](./radio.md) или сегментированный контрол; пять и более опций, которые должны открывать список, принадлежат [HkSelect](./select.md).
- Независимый вкл/выкл, которому нужна подпись, принадлежит [HkCheckbox](./checkbox.md); тот, что является простым переключателем в строке формы, — [HkSwitch](./switch.md).
- Одно значение вдоль дорожки — это [HkSlider](./slider.md).

## Импорт

```tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption, type HkPillTone } from "@celestia-island/hikari";
```
Группа намеренно тонка: `selected` — единственный источник правды, и компонент никогда его не меняет: нажатие сообщает `toggle(value)`, а ваше состояние записывает новый набор обратно. Необязательная ведущая пилюля сообщает `all()`, и хост решает, что это значит: очистить фильтр или выбрать всё.

## Выбор и пилюля «всё»

`options` — список, каждая запись — это `value`, `label` и, при желании, `icon` (компонент или предсобранный vnode) и `tone`. `selected` — это `Set` выбранных значений; пилюля включена, когда её значение в нём, а пилюля `allLabel` включена ровно тогда, когда ничего не выбрано, — что и нужно грани, означающей «без ограничения». Опустите `allLabel`, и ведущая пилюля не рендерится вовсе.

```hikari tsx
import { defineComponent, ref } from "vue";
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import { Box, Circle, Triangle } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const facets: HkPillToggleGroupOption[] = [
  { value: "solid", label: "Solid", icon: Box },
  { value: "outline", label: "Outline", icon: Circle },
  { value: "hidden", label: "Hidden", icon: Triangle },
];

export default defineComponent({
  setup() {
    const picked = ref(new Set<string>(["solid"]));

    return () => (
      <div style={column}>
        <HkPillToggleGroup
          label="Layers"
          options={facets}
          selected={picked.value}
          allLabel="All"
          onToggle={(value: string) => {
            const next = new Set(picked.value);
            if (next.has(value)) {
              next.delete(value);
            } else {
              next.add(value);
            }
            picked.value = next;
          }}
          onAll={() => {
            picked.value = new Set<string>();
          }}
        />
        <HkPillToggleGroup label="Layers" options={facets} selected={picked.value} />
      </div>
    );
  },
});
```
## Тона

`tone` решает оттенок, который пилюля носит, пока включена. Опустите его — или скажите `primary` — для основной заливки по умолчанию; `success`, `secondary`, `warning`, `error` и `muted` перекрашивают только активную пилюлю, поэтому полоса фильтров может сохранить цветовую идентичность каждой грани, пока все пилюли делят один хром. Неактивная пилюля остаётся приглушённой, что бы ни говорил её тон, и это держит дорожку читаемой, когда половина её включена.

```hikari tsx
import { HkPillToggleGroup, type HkPillTone, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

const lanes: HkPillToggleGroupOption[] = [
  { value: "ok", label: "Healthy", tone: "success" },
  { value: "slow", label: "Slow", tone: "warning" },
  { value: "down", label: "Down", tone: "error" },
  { value: "idle", label: "Idle", tone: "muted" },
];

export default () => (
  <div style={column}>
    <HkPillToggleGroup label="Lane status" options={lanes} selected={new Set(["ok", "slow"])} />
    <HkPillToggleGroup
      label="Lane status"
      options={lanes}
      selected={new Set(["down"])}
      disabled
    />
  </div>
);
```
## Панорамируемая полоса

Дорожка — одна линия, обнимающая свои пилюли и панорамируемая, когда они переполняют: колесо двигает её вбок (вертикальная щелчковая доля транслируется на горизонтальную ось), перетаскивание мышью панорамирует её, сенсорный свайп прокручивает её нативно. Когда полоса переполняется, она поднимает маркер `data-h-overflow` для стилизации хостом — сам компонент не поставляет краевого затухания. Нажатие становится панорамированием, только когда указатель отходит на 5px, поэтому простой щелчок всё ещё переключает, — а щелчок, который оставляет за собой панорамирование, проглатывается ровно один раз, так что перетаскивание никогда не переключает грань случайно. На телефонах дорожка расслабляется обратно в оборачивающую группу, где панорамирование не нужно.

Дорожка обнимает свои пилюли, а не заполняет полосу, поэтому группа из двух опций внутри узкой ячейки таблицы обрамляет собственную ширину вместо пустого блока в рамке. `disabled` делает инертной каждую пилюлю, включая пилюлю «всё»: отключённый редактор не должен предлагать переключатель, от которого его хост отказался бы.

`renderTrailing` добавляет ваш собственный узел после подписи пилюли — один вызов на отрисованную пилюлю, с `null` для пилюли «всё» и `value` опции для остальных. Он переоценивается на каждом рендере, поэтому узел следует за любым состоянием, которое держит хост: стрелка направления сортировки, счёт, небольшой бейдж.

```hikari tsx
import { HkPillToggleGroup, type HkPillToggleGroupOption } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const lane: CSSProperties = { maxWidth: "240px" };

const regions: HkPillToggleGroupOption[] = [
  { value: "north", label: "North" },
  { value: "south", label: "South" },
  { value: "east", label: "East" },
  { value: "west", label: "West" },
  { value: "central", label: "Central" },
  { value: "remote", label: "Remote" },
];

export default () => (
  <div style={lane}>
    <HkPillToggleGroup label="Regions" options={regions} selected={new Set(["east", "west"])} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `options` | `Array as PropType<HkPillToggleGroupOption[]>` | `() => []` | — |
| `selected` | `Object as PropType<Set<string>>` | `() => new Set<string>()` | — |
| `allLabel` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `renderTrailing` | <code>Function as PropType&lt;(value: string &#124; null) =&gt; VNode &#124; undefined&gt;</code> | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `toggle` | `string` |
| `all` | — |

<!-- api:end -->
## Доступность

- Дорожка — это `role="group"`, чьё доступное имя — `label`, — обязательный, потому что группа неподписанных пилюль ничего не говорит о том, что она переключает.
- Каждая пилюля — нативная `<button type="button">` и публикует `aria-pressed`, поэтому её состояние вкл/выкл объявляется, а не выводится из оттенка; пилюля «всё» — переключатель в том же смысле, нажатый, пока ничего не выбрано.
- Каждая пилюля достижима Tab и активируется Enter или Space; сама дорожка фокус не берёт, а панорамирование — жест указателя, который никогда не убирает пилюлю из порядка Tab.
- Значки — декоративные добавки к подписи: имя пилюли всегда её текст, поэтому вариант только со значком невыразим — давайте каждой опции `label`.
- `disabled` ставит нативный атрибут `disabled` на все пилюли, что убирает их из порядка Tab и говорит вспомогательным технологиям, что они недоступны.

## Связанные компоненты

- [HkCheckbox](./checkbox.md) — независимые выборы, каждому своя подпись.
- [HkRadio](./radio.md) — один выбор из короткого списка.
- [HkSwitch](./switch.md) — один вкл/выкл в строке формы.
- [HkSlider](./slider.md) — одно значение вдоль непрерывной дорожки.
- [HkSelect](./select.md) — более длинный список, открывающий поверхность.
- [HkButton](./button.md) — действие, а не состояние.
