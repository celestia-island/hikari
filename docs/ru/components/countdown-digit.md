---
title: Цифра обратного отсчёта
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit Цифра обратного отсчёта

`HkCountdownDigit` — это одна прокручивающаяся ячейка обратного отсчёта — `5s`, `4s`, `3s` — которая переворачивает уходящую цифру вверх и прочь, пока входящая выезжает снизу. Каждое изменение заново создаёт пару переворота, что перезапускает обе keyframes с нуля, поэтому прокрутка читается как тик, а не как повторная отрисовка. Компонент самодостаточен: обе keyframes едут на собственном встроенном элементе `<style>` компонента, поэтому цифра работает где угодно без импорта таблицы стилей.

- Это одна *ячейка*, а не часы: полный обратный отсчёт `HH:MM:SS` — это ряд таких ячеек, по одной на цифру, каждая управляется своим значением. Передайте `unit={null}` всем ячейкам, кроме последней, чтобы ряд читался как одна длительность, а не повторял единицу.
- Замыкающая единица `s` рисуется в 0.75em и с непрозрачностью 60%, поэтому ячейка читается как длительность и не соперничает с цифрой.
- Когда оставшееся время нужно прочитать точно, а не почувствовать, поставьте рядом обычное текстовое показание — прокрутка это декорация над числом, которое хост и так знает.

## Импорт

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## Статические ступени

Ячейка отрисовывает `String(value)` — целое число, обычную десятичную дробь, `0`. Пример на Vue ниже живой: он раз в секунду считает от 5 и прокручивает при каждом изменении. Rust-фенс отрисовывает те же значения статичным рядом, потому что снимок захватывает один кадр и не может нести переворот длиной 0.3 с; каждая ячейка в нём показывает свою цифру в состоянии покоя.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## Один кадр прокрутки

Кадр — это пара: уходящий срез (`hk-flip-out`, анимируется вверх и наружу) и входящий (`hk-flip-in`, абсолютный внутри окна `1ch` и анимируется снизу). Первый рендер соединяет значение с самим собой, поэтому ничего не движется; изменение уносит предыдущую подпись и увеличивает поколение слота; повторное значение — пустая операция. Rust-зеркало ключует слот по этому поколению, что и есть увеличение `:key` в Vue, выраженное через diff дочерних элементов по ключу.

В Rust память переворота живёт в поточной таблице, ключом в которой служит `instance_key`, потому что у зеркала нет состояния компонента на экземпляр — двум цифрам на одном экране нужны два разных ключа. Пример на Vue ниже живой (нажатие перезапускает прокрутку, меняя значение); Rust-фенс отрисовывает значение с отдельным ключом и, поскольку шлюз отрисовывает его один раз, показывает кадр покоя.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**Свойства** — `CountdownDigit`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## Доступность

- Ячейка — это `span` с текстом: читаются и цифра, и единица `s`, именно в таком порядке. Ничего не скрыто от вспомогательных технологий и ничего не объявляется вежливо — ячейка не объявляет себя live-регионом.
- Обратный отсчёт, тикающий каждую секунду, затопит скринридер, если обернуть его в live-регион. Объявляйте вместо этого *дедлайн* (предложение вне ячейки) или грубую контрольную точку, а прокручивающуюся ячейку оставьте молчаливой визуальной обратной связью.
- Переворот — это только анимация; читатель, который останавливает анимации (`prefers-reduced-motion`), всё равно видит цифру в покое, а это то же значение, на котором заканчивается движение.
- Зеркало хранит свою память переворота на всё время жизни потока без хука размонтирования, поэтому заново смонтированный экземпляр переиспользует свой слот, а не начинает со свежего. Для читателя это невидимо, но именно поэтому две ячейки на одном экране не должны делить `instance_key`.

## Связанные компоненты

- [HkDateTag](./date-tag.md) — фиксированный момент, отформатированный для активной локали, а не движущаяся длительность.
- [HkStatusPill](./status-pill.md) — компактное показание рядом с обратным отсчётом, когда состояние сервиса важнее секунд.
- [HkSpinner](./spinner.md) — индикатор неопределённого ожидания, для случаев, когда считать вниз нечего.
