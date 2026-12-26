---
title: Дорожка медиа
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider Дорожка медиа

- Обращайтесь к ней напрямую, когда значение — это позиция во времени или уровень, а визуальная грамматика должна совпадать с плеером: скруббер над курсором серверного потока, предпросмотр при фиксированной доле, заливка только для чтения.
- Для универсального числового ползунка с подписью формы и стрелками клавиатуры у библиотеки есть собственный ползунок; эта дорожка настроена под медиа — без строки подписи, без отметок и с геометрией рельса, построенной вокруг 12px бегунка.
- Панель, которая её складывает, — это [MediaControlBar](./media-control-bar.md); визуализатор, сидящий над аудиоплеером, — [MediaVisualizer](./media-visualizer.md).

## Импорт

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```
Vue требует `ratio`; `ratioEnd`, `buffered`, `disabled`, `ariaLabel` и `size` необязательны. Rust-форма — обычная функция, `MediaSlider(MediaSliderProps { … })`, где `size` — это `MediaSliderSize::{Md, Sm}` (md по умолчанию), а `ratio` по умолчанию равна `0.0`, потому что каждое свойство Rust должно конструироваться без аргументов.

## Рельс и две заливки

Рисуемый рельс отступает на радиус бегунка — 6px, потому что бегунок 12px при любом размере, — с каждого конца через встроенную переменную `--hk-media-slider-rail-inset`. Именно это заставляет бегунок, припаркованный на 0 или 1, лежать **на** торце рельса, а не свисать с него; обе заливки тоже сделаны капсулами со скруглёнными концами, в тон торцам рельса.

Заливка и буферизованная дорожка рисуются как `calc(F% - Npx)`, а бегунок — как `calc(F% ± Npx)` — линейное разворачивание `inset + (100% - 2·inset)·f`, которое держит геометрию точной без чтений вёрстки.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```
Четыре дорожки выше — это концы и одна внутренняя точка: буферизовано и проиграно, только проиграно, припарковано в конце, припарковано в начале. На рендере ничего не зажимается — Vue рисует `ratio * 100`% дословно и оставляет зажим пути указателя и владеющему плееру, — поэтому доля вне `0..1` должна быть исправлена вызывающим, а не этим компонентом.

## Размер, отключение и доступное значение

`size` — это `"md"` (высота полосы перемотки) или `"sm"` (лестница громкости); она ложится как `data-size` на корень, а остальное делает таблица стилей. `disabled` добавляет `is-disabled` и делает инертным каждый обработчик указателя. `ariaLabel` называет дорожку — панель передаёт «Seek» или «Volume», — а значение всегда выставляется процентом: `aria-valuenow` — это `Math.round(ratio * 100)` между `aria-valuemin="0"` и `aria-valuemax="100"`.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```
`[D]` Дорожка Rust добавляет одно свойство, которого нет во Vue: `instance_key` регистрирует перетаскивание в множестве уровня модуля, поэтому два ползунка на одной странице никогда не делят одно перетаскивание — перетаскивание перемотки, проезжающее над полосой громкости, не должно порождать доли громкости. Vue этого не нужно, потому что каждый экземпляр держит собственный флаг в замыкании.

## Перетаскивание и куда может уйти указатель

Vue захватывает указатель при нажатии и отслеживает `pointermove` / `pointerup` / `pointercancel` на `window`, поэтому перетаскивание, покинувшее дорожку, продолжает порождать события до отпускания. Зеркало привязывает **мышиное** семейство на корне (`mousedown` / `mousemove` / `mouseup`), потому что компонент там не может владеть слушателями окна; следствия излагаются, а не скрываются: перетаскивание, покинувшее дорожку, перестаёт порождать события, пока указатель не вернётся, отпускание вне дорожки восстанавливается из состояния кнопки (`buttons == 0` завершает перетаскивание), а сенсорный экран не порождает последовательности `mousemove`, поэтому **сенсорное перетаскивание недоступно** — касание всё равно перемещает.

Итоговая доля вычисляется из измеренного рельса, а не из доли ширины элемента: `ratioFrom(clientX)` во Vue, `media_slider_ratio_from_pointer` в Rust, оба зажимают в `0..1` и оба ничего не отвечают на слишком тонком для измерения рельсе вместо того, чтобы выдумывать позицию.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```
`update:ratio` срабатывает на само нажатие и затем непрерывно во время перетаскивания, поэтому хост может прокручивать вживую. `ratio` контролируется в обеих формах: ползунок никогда не двигает собственную заливку, он сообщает долю, а хост записывает её обратно, — поэтому `on_update_ratio` в паре Rust выше и есть весь контракт взаимодействия.

**Ограничение снимка.** Блок Rust рисует застывший кадр переданной ему доли и ничего не запускает; замыкание `on_update_ratio` в паре выше никогда не вызывается, и снимок не может показать перетаскивание в процессе.

## Форма диапазона: два ползунка на отрезке

Передайте `ratioEnd`, и дорожка станет диапазоном: более светлая полоса выделения заменит заливку, а в `ratio` и `ratioEnd` появятся два фокусируемых ползунка — «начало» и «конец». Перетаскивание ползунка никогда не пересекает другой: начало упирается в конец, конец — в начало. Нажатие на дорожку берёт более близкий край. Стрелки сдвигают сфокусированный край на 5 % (1 % с Shift). Без `ratioEnd` контракт с одним ползунком выше остаётся нетронутым.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

На этой форме едет сегмент медиа (отрезок `from–to` с заметкой); плеер отдаёт часы, по которым читаются оба края — см. [MediaPlayer](./media-player.md).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**Свойства** — `MediaSlider`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->
## Доступность

- Корень одиночной дорожки — `role="slider"` с `aria-valuemin="0"`, `aria-valuemax="100"` и `aria-valuenow`, выведенным из доли, названный `ariaLabel`, когда он передан, и безымянный иначе — всегда передавайте подпись. В форме диапазона корень — `role="group"`, а значения живут на двух ползунках.
- `tabindex` равен `-1` на одиночной дорожке: дорожка — поверхность указателя, **не** остановка Tab, и у неё нет шага стрелками. В форме диапазона два ползунка — остановки Tab (`tabindex="0"`, `role="slider"`) и принимают стрелки; при `disabled` обе перестают ими быть. В остальном пользователь клавиатуры достигает того же через кнопки владеющей панели или собственные элементы управления хоста.
- `disabled` выражается классом `is-disabled` плюс инертными обработчиками; у `div` нет нативного отключённого состояния, и компонент не ставит `aria-disabled`, поэтому скринридер слышит дорожку как включённую — хост, отключающий дорожку, должен ещё и объяснить почему рядом с ней.
- Буферизованная дорожка декоративна: она не несёт ни текста, ни роли, ни доступного имени, поэтому скринридер слышит только проигранную позицию — ту, которой управляет пользователь.
- На одиночной дорожке бегунок — декорация, рисуемая таблицей стилей: без роли, имени и значения (их несёт дорожка); значение, которое слышит пользователь, — это процент `aria-valuenow`, а не пиксельная геометрия. В форме диапазона два ползунка — настоящие элементы `role="slider"` со своими именами и значениями.

## Связанные компоненты

- [MediaControlBar](./media-control-bar.md) — транспорт, который монтирует эту дорожку дважды: как полосу перемотки и как лестницу громкости.
