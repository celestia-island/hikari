---
title: TransitionContainer Контейнер перехода
icon: replace
component:
  layer: layer2
  group: motion
  order: 160
  vue: HkTransitionContainer
  rust: TransitionContainer
---

# TransitionContainer Контейнер перехода

`HkTransitionContainer` — контейнер **морфинга** по ключу: когда привязанный ключ меняется, старое содержимое затухает, собственные ширина и/или высота контейнера анимируются до натурального размера входящего содержимого, а новое содержимое проявляется. Растворение внутри него — [Crossfade](./crossfade.md) — этот компонент оборачивает ту сцену и добавляет измеренное изменение размера и последовательность вокруг него.

- Обращайтесь к нему, когда подмена меняет **блок** вместе с содержимым: вкладки, чьи панели разной высоты, редактор, переключающийся между режимами, карточка, чьё состояние чередуется между одной и тремя строками. Для подмены, сохраняющей тот же блок, простого растворения достаточно, и оно дешевле.
- `swapKey` — идентичность того, что на сцене, тот же контракт, которым владеет [Crossfade](./crossfade.md): то же значение ничего не подменяет.
- Он сам никогда не трогает прокрутчик. Каждая устоявшаяся подмена порождает `swap` с `{ key, previous, durationMs }`, и хост передаёт это в собственный `scrollTo` своего контейнера прокрутки, чтобы полоса прокрутки адаптировалась, а каретка или привязка скользила, а не телепортировалась.

## Импорт

```tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // TransitionContainer, MorphAxis, CrossfadePhase
use hikari_components::prelude::*; // TransitionContainerProps, rsx!, VNode
```
`TransitionContainer` — обычная функция, `TransitionContainer(TransitionContainerProps { … })`; внутри `rsx!` любое свойство можно опустить, а слот по умолчанию формы Vue — обязательное поле `children`. `swap_key` на стороне Vue объявлен `required`, а в Rust по умолчанию пустая строка — пустой ключ там законное состояние «на сцене ничего нет», поэтому зеркало его не навязывает. `MorphAxis` и `CrossfadePhase` живут в `hikari_components` (не в prelude), но значение перечисления, записанное внутри `rsx!`, импорта не требует.

## Морфинг и его последовательность

Встроенные ширина/высота контейнера питаются наблюдением внутренней сцены; CSS-переход по этим свойствам делает сам морфинг — вне потока и с возможностью отмены. Когда наблюдатель недоступен (старый webview, SSR, тестовый DOM), контейнер вырождается в простое авторазмерирование: растворение без морфинга, никогда сломанная вёрстка.

Последовательность — одно решение: сторона **входа** придерживается на один такт растворения всякий раз, когда входящему содержимому нужен другой блок, чем уходящему, с эпсилоном в один пиксель, чтобы субпиксельный шум не покупал такта. При росте блок растёт, пока старое содержимое затухает, а новое проявляется, как только блок прибыл; при сжатии старое содержимое затухает на полной старой высоте первой, а блок схлопывается после; при том же блоке остаётся простое одновременное растворение. Нулевое измерение (нет вёрстки: всё читается нулём) читается как «тот же блок», поэтому хореография вырождается в растворение, а не в сломанное. Реализованные правила — `resolveEnterDelay` во Vue и `transition_container_resolve_enter_delay` в Rust.

`axis` выбирает, какие оси морфятся, — `height` (по умолчанию), `width` для горизонтальных морфингов, `both` для свободно плавающих карточек, — а `tag` — элемент-хост.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const section = ref("identity");

export default () => (
  <div style={frame}>
    <div style={buttons}>
      <button type="button" onClick={() => { section.value = "identity"; }}>Identity</button>
      <button type="button" onClick={() => { section.value = "billing"; }}>Billing</button>
    </div>
    <HkTransitionContainer swapKey={section.value}>
      {section.value === "identity"
        ? <p>Identity: a name and a handle.</p>
        : (
          <div>
            <p>Billing address</p>
            <p>Payment method</p>
            <p>Tax identifier</p>
          </div>
        )}
    </HkTransitionContainer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px",
        TransitionContainer {
            swap_key: "billing".to_string(),
            axis: MorphAxis::Height,
            pinned_height: Some(180.0),
            children: rsx! {
                div {
                    p { "Billing address" }
                    p { "Payment method" }
                    p { "Tax identifier" }
                }
            },
        }
    }
}
```
**Снимок — застывший кадр: морфинга в нём нет.** Блок Rust закрепляет контейнер посреди морфинга — `transition-property:height`, `transition-duration:300ms` и приколотая высота, несомая встроенно, — и этот приколотый блок есть ровно то, что записало бы наблюдение размера на пути от старого размера к новому. В снимке ничто не анимируется; твин происходит, когда среда выполнения хоста применяет смену стиля против живой вёрстки.

## Измеренный пролёт принадлежит хосту (Rust)

Vue измеряет и планирует сам: он приколачивает уходящий размер в `watch(swapKey)`, измеряет входящее поколение после сброса, взводит таймер устоя и снимает прикол. У tairitsu нет хуков жизненного цикла DOM, поэтому зеркало принимает измерение **свойствами**, а решения — **чистыми функциями**, которые хост может вызвать:

- `pinned_width` / `pinned_height` — блок для прикола, применяемый только на осях, которые морфит `axis` (другая ось остаётся auto), и очищаемый, когда морфинг устаивается.
- `enter_delay` — **разрешённая** выдержка для этой подмены, то есть то, что вернула `transition_container_resolve_enter_delay`; она пишется как `--hk-crossfade-enter-delay` и пересылается внутренней сцене.
- `reduced_motion` / `animations_off` — факты хоста. Морфинг работает на встроенном `transition-duration`, который не может переопределить ни один медиазапрос таблицы стилей, поэтому шлюз должен жить в компоненте: любой факт обнуляет длительность. Vue читает те же два факта сам, на каждую подмену.
- `phase` — контролируемое состояние внутреннего кроссфейда, поэтому классы растворения следуют за часами хоста точно так, как их документирует [Crossfade](./crossfade.md).
- `previous` / `previous_key` — замороженное уходящее поколение, по той же причине, что и в растворении.

Арифметика устоя тоже закреплена: `transition_container_settle_delay_ms` — это vue-шное `max(choreoEndsAt - now, 0) + 40` (запас в 40 ms), `transition_container_choreo_ms` — морфинг плюс задержанный вход, а `transition_container_swap_payload` строит `TransitionContainerSwap`, который несёт vue-шное событие `swap`. Зеркало ничего не порождает — без таймеров нет события; устой самого хоста и есть триггер, и полезную нагрузку он строит сам.

```hikari tsx
import { HkTransitionContainer } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const mode = ref("compact");
const notices = ref<string[]>([]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { mode.value = mode.value === "compact" ? "full" : "compact"; }}>
      Switch mode
    </button>
    <HkTransitionContainer
      swapKey={mode.value}
      axis="both"
      duration={300}
      onSwap={(payload: { key: string | number; previous: string | number; durationMs: number }) => {
        notices.value = [...notices.value, `${payload.previous} to ${payload.key} in ${payload.durationMs}ms`];
      }}
    >
      <div>
        <p>Mode: {mode.value}</p>
        <p>Width and height both morph when the content asks for a different box.</p>
      </div>
    </HkTransitionContainer>
    <p>{notices.value.at(-1) ?? "No swap has settled yet."}</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;width:420px",
        TransitionContainer {
            swap_key: "full".to_string(),
            axis: MorphAxis::Both,
            duration: 300.0,
            enter_delay: 300.0,
            pinned_width: Some(420.0),
            pinned_height: Some(120.0),
            phase: CrossfadePhase::Entering,
            previous_key: Some("compact".to_string()),
            previous: Some(rsx! {
                div {
                    p { "Mode: compact" }
                    p { "Two lines leave; the box grows to three." }
                }
            }),
            children: rsx! {
                div {
                    p { "Mode: full" }
                    p { "Width and height both morph when the content asks for a different box." }
                }
            },
        }
    }
}
```
`axis: MorphAxis::Both` пишет `transition-property:width, height`, а `enter_delay: 300.0` — разрешённая выдержка, которую хост получил бы от функции решения для изменённого блока, — застывший кадр — тот, где блок приколот, оба поколения в ячейке сцены, а входящее держится на прозрачности 0 один такт. `phase: CrossfadePhase::Entering` — то, что ставит классы растворения внутрь приколотого блока, поэтому тот же застывший кадр показывает, в какую сторону несётся каждое поколение. `durationMs` в vue-шном событии — **вся** хореография, включая задержанный вход, и это то, что должно покрыть скольжение прокрутки.

## Уменьшенное движение и что зеркало оставляет таблице стилей

Шлюз уменьшенного движения сидит в компоненте, а не в таблице стилей, потому что встроенная длительность перебила бы медиазапрос. Под `prefers-reduced-motion: reduce` или выключателем хоста `html[data-css-animations="0"]` длительность морфинга нулевая — блок меняется мгновенно, — тогда как сторона растворения всё равно обрабатывается собственным медиазапросом [Crossfade](./crossfade.md). `duration` по умолчанию равен обычным для семейства 300 ms, совпадая с токеном семейства `--duration-normal`.

Одна асимметрия, о которой стоит помнить при переносе хоста: **где живёт свойство выдержки**. Vue ставит `--hk-crossfade-enter-delay` на своём хосте и должен сбрасывать его в `0ms` после каждой подмены, иначе вложенный кроссфейд внутри слота унаследует устаревший такт. Зеркало тоже кладёт свойство на свой хост, но передаёт **то же разрешённое значение** в `enter_delay` внутреннего кроссфейда, который заново объявляет его на внутреннем корне, — поэтому унаследованное свойство и свойство никогда не могут разойтись.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `swapKey` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `axis` | <code>String as PropType&lt;"height" &#124; "width" &#124; "both"&gt;</code> | `"height"` | — |
| `duration` | `Number` | `DEFAULT_ANIMATION_DURATION_MS` | — |
| `tag` | `String` | `"div"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `swap` | <code>{ key: string &#124; number; previous: string &#124; number; durationMs: number }</code> |

### Rust

**Свойства** — `TransitionContainer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `swap_key` | `String` | `""` | Identity of the content on stage; changing it starts the morph. |
| `previous_key` | `Option<String>` | `None` | The generation still dissolving out (forwarded to the stage). |
| `previous` | `Option<Element>` | `None` | The frozen outgoing content (forwarded to the stage). |
| `phase` | `CrossfadePhase` | `CrossfadePhase::Idle` | The controlled swap phase of the inner crossfade. |
| `axis` | `MorphAxis` | `MorphAxis::Height` | Which axes morph (Vue `axis`). |
| `duration` | `f64` | `300.0` | Morph + dissolve duration, ms (Vue `duration`). |
| `enter_delay` | `f64` | `0.0` | The RESOLVED enter hold for this swap (the value `transition_container_resolve_enter_delay` returned); it is applied as `--hk-crossfade-enter-delay` and reported in the swap payload. |
| `pinned_width` | `Option<f64>` | `None` | Pinned inline width while a morph is in flight (Vue: the measured `{ w }`). |
| `pinned_height` | `Option<f64>` | `None` | Pinned inline height while a morph is in flight. |
| `reduced_motion` | `bool` | `false` | The OS's `prefers-reduced-motion: reduce` fact (the mirror cannot read it). |
| `animations_off` | `bool` | `false` | The host's global animation switch (`html[data-css-animations="0"]`). |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `class` | `String` | `""` | Extra class appended to `hk-tc`. |
| `children` | `Element` | `(empty)` | The content on stage (Vue: the default slot, rendered through the stage's crossfade). |

<!-- api:end -->
## Доступность

- Уходящее поколение инертно (`inert` + `aria-hidden`), точно как в растворении, которое он оборачивает: скринридер никогда не обходит устаревшую копию панели, и Tab никогда в неё не попадает.
- Фокус внутри уходящей копии теряется, когда приземляется этот маркер. Переведите фокус во входящее содержимое **до** смены `swapKey` и трактуйте событие `swap` как «новый блок окончательный», а не как «теперь объявляй».
- Сам контейнер ничего не объявляет: ни live region, ни атрибута состояния, который озвучил бы читатель. Изменение размера чисто визуально.
- При уменьшенном движении блок меняется за один кадр, а кроссфейд сокращается, а не убирается, — содержимое никогда не бывает невидимым в ожидании анимации.
- Элемент-хост по умолчанию — простой `<div>` без роли и имени; остановки Tab — собственные элементы управления слота.

## Связанные компоненты

- [Crossfade](./crossfade.md) — сцена, которую оборачивает этот контейнер; растворение и сторож зависания — этого компонента, а не этого.
- [DirectionalSwap](./directional-swap.md) — та же укладка в одну ячейку с направленным движением, когда направление изменения важнее размера.
- [ListTransition](./list-transition.md) — родственник по ключевому списку: много строк приходят и уходят, а не один блок морфится.
- [PaneHolder](./pane-holder.md) — когда панели должны оставаться смонтированными, а не подменяться и переизмеряться.
