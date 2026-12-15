---
title: Переход списка
icon: list-restart
component:
  layer: layer2
  group: motion
  order: 170
  vue: HkListTransition
  rust: ListTransition
---

# ListTransition Переход списка

`HkListTransition` — хореография списка с ключами: строки появляются с затуханием и масштабом, при удалении схлопывают занятое место, а их соседи скользят на новые места. Это базовый контейнер для «элементы списка изменились» в библиотеке — строки, карточки и водопады прогоняют своё добавление / удаление / переупорядочивание через него вместо самодельного твина, поэтому хореография, отчёт об анимации и схлопывание под уменьшенное движение написаны один раз.

- Обращайтесь к нему вокруг любого списка с ключами, который рендерите: дайте каждой строке стабильный ключ, оберните список — и добавление / удаление / перемещение получат движение семейства даром. Список, отрисованный пакетом, который должен появиться беззвучно, оставляет `appear` выключенным, что и есть значение по умолчанию.
- Сестра [Crossfade](./crossfade.md) по спискам: тот подменяет **одно** поколение содержимого на месте, а этот анимирует **много** строк сразу и владеет ещё и освобождаемым ими местом.
- Для одной панели, экземпляр которой должен жить, используйте [PaneHolder](./pane-holder.md); для одной подмены содержимого, чей блок меняется, — [TransitionContainer](./transition-container.md).

## Импорт

```tsx
import { HkListTransition } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ListTransition, ListTransitionVariant, ListTransitionPhase, ListTransitionItem
use hikari_components::prelude::*; // ListTransitionProps, rsx!, VNode
```
`ListTransition` — обычная функция, `ListTransition(ListTransitionProps { … })`; внутри `rsx!` любое свойство можно опустить — пустой `items` и отсутствие `leaving` это законный пустой список, который не рендерит строк и не паникует. Форма Vue берёт свои строки как ключеванные дочерние элементы слота по умолчанию; зеркало берёт их вектором `items` из `ListTransitionItem { key, content }` плюс вектор `leaving` для строк, которые хост ещё держит.

## Варианты, длительности и дорожка перемещения

Пять вариантов входа и выхода, все названные `hk-list-{variant}` в DOM:

- `pop` (по умолчанию), `slide`, `fade` — стандартные затухания входа и выхода; уходящая строка поднимается из потока (`position: absolute`), поэтому место сжимается мгновенно.
- `grow` — появление с масштабом и сдвигом на один такт; уход схлопывается на месте, а соседи закрывают промежуток после него.
- `reveal` — сжатие с учётом высоты: входящие строки раскрываются от 80% своей натуральной высоты, а уходящие сжимаются обратно, поэтому анимируется собственная высота контейнера.
- `surface` — хореография окна: строка поднимается на 10px, оседая с масштаба 97% и появляясь, а уходит, погружаясь обратно; соседи скользят в освободившееся место.

Время несут три пользовательских свойства: дорожка перемещения (FLIP) идёт `--hk-list-duration` (0.3s), а дорожки входа и выхода идут половину этого (0.15s) и стартуют **одновременно** с перемещением — старая строка ужимается, пока её соседи скользят, ничто никого не ждёт. Хост переопределяет на экземпляр через `duration` / `enterDuration` / `leaveDuration` (CSS-времена, публикуемые как три свойства на элементе хоста) или задаёт свойства на любом предке, поскольку пользовательские свойства наследуются.

`move` включает проход FLIP по соседям; когда он выключен, элемент хоста несёт вместо этого `hk-list-move-disabled`. Только в Vue: зеркало Rust всё равно пишет этот класс (своим свойством `move_enabled`), но tairitsu патчит без прохода FLIP, поэтому там ничто не скользит ни так, ни иначе.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "340px" };
const rows = ref([{ key: "a", label: "Draft" }, { key: "b", label: "Review" }]);

const add = () => {
  const n = rows.value.length + 1;
  rows.value = [...rows.value, { key: `row-${n}`, label: `Task ${n}` }];
};

export default () => (
  <div style={frame}>
    <button type="button" onClick={add}>Add row</button>
    <HkListTransition move duration="200ms">
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
    <HkListTransition variant="reveal">
      {rows.value.slice(0, 2).map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:340px",
        button { "data-action": "add-row", "Add row" }
        ListTransition {
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
                ListTransitionItem { key: "c".to_string(), content: rsx! { div { "Task 3" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "gone".to_string(), content: rsx! { div { "Archived" } } },
            ],
        }
        ListTransition {
            variant: ListTransitionVariant::Reveal,
            items: vec![
                ListTransitionItem { key: "a".to_string(), content: rsx! { div { "Draft" } } },
                ListTransitionItem { key: "b".to_string(), content: rsx! { div { "Review" } } },
            ],
        }
    }
}
```
**Снимок — это застывший кадр; хореографии в нём нет.** Карточка Rust рисует один пакет: три активные строки в порядке `items` и один удерживаемый призрак за ними. Фаза — значение по умолчанию `Idle`, поэтому ни одна строка не несёт класса перехода, а призрак — просто лишняя строка в хвосте: картина пакета, который уже устоялся. Каждый шаг, который заставил бы его двигаться (строка, готовящаяся на `-enter-from`, соседи, проходящие FLIP, призрак, ужимающийся прочь), управляется рантаймом хоста, а снимок рендерит разметку, не запуская ничего из этого.

## Контролируемый пакет (Rust) против TransitionGroup (Vue)

`TransitionGroup` во Vue прогоняет пакет через хуки для каждого дочернего элемента: `beforeEnter` / `afterEnter` / `beforeLeave` / `afterLeave` со счётчиком ссылок на одно окно отчитываемого перехода, и именно в `beforeLeave` уходящая строка фиксируется в своей геометрии до патча, чтобы призрак с абсолютным позиционированием оставался ровно там, где пользователь видел строку в последний раз. У tairitsu нет хуков переходов, поэтому зеркало превращает пакет в **контролируемую `phase`**:

- `enter` — пакет только что взведён: входящие строки на `*-enter-from`, уходящие строки на `*-leave-from`.
- `entering` — идёт: входящие строки на `*-enter-to`, уходящие строки на `*-leave-to`.
- `leaving` — хвост: активные строки устоялись, анимируются только уходящие.
- `idle` — ничего в полёте; классов нет вовсе.

`list_transition_row_classes` — это полная таблица; `list_transition_name` даёт `hk-list-none` при `disabled` (и тогда отображение фаз не меняется, двигается только префикс), `list_transition_ghost_keys` — правило удержания: ключ, который снова есть в `items`, никогда не становится призраком, дубликаты схлопываются, а пустые ключи никогда не задают ключ строки, — а `list_transition_uses_absolute_leave` — это набор вариантов, чьё правило ухода требует фиксации геометрии хостом, и `list_transition_enter_ms` — бюджет, нужный варианту, поэтому каждый вариант укладывается в окно отчёта в 320 ms.

Две структурные дельты, видимые даже на застывшем кадре: зеркало **оборачивает каждую строку в обычный `div`, чей список классов — ровно то, что возвращает `list_transition_row_classes()`** — `hk-list-{variant}-enter-active` с `hk-list-{variant}-enter-from` / `hk-list-{variant}-enter-to` либо `hk-list-{variant}-leave-active` с `hk-list-{variant}-leave-from` / `hk-list-{variant}-leave-to`, а при `disabled` префикс становится `hk-list-none` — с ключом патча и `data-list-key`, потому что tairitsu не может внедрить класс в элемент, переданный вызывающей стороной; хост, чья вёрстка чувствительна к лишнему блоку, может нацелиться на свои строки через `[data-list-key]` или стилизовать собственное содержимое строки. Устоявшаяся (`Idle`) строка не несёт ни одного класса, и второго постоянного класса-обёртки нет: `.hk-list-item` — блок, который когда-то рисовала выведенная из употребления таблица стилей markdown; сегодня в этом дереве нет ни строки, которая его выводила бы, ни правила для него. И у зеркала пять вариантов, а не шесть: у варианта `surface` во Vue (хореография окна) нет аналога, поэтому `ListTransitionVariant` предлагает `pop` / `slide` / `fade` / `grow` / `reveal`, и Rust-хост, которому нужно движение surface, должен собрать его сам или использовать компонент Vue.

Длительности строк в Rust — это пользовательские свойства таблицы стилей, а не свойства компонента, поэтому бюджет отчёта — константа `LIST_TRANSITION_REPORT_MS` (320 ms), а не расширение для каждого экземпляра, как во Vue.

```hikari tsx
import { HkListTransition } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "340px" };
const rows = ref([
  { key: "one", label: "One" },
  { key: "two", label: "Two" },
  { key: "three", label: "Three" },
]);

export default () => (
  <div style={frame}>
    <button type="button" onClick={() => { rows.value = rows.value.slice(1); }}>Remove first</button>
    <HkListTransition variant="grow" move appear>
      {rows.value.map((row) => (
        <div key={row.key}>{row.label}</div>
      ))}
    </HkListTransition>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:340px",
        button { "data-action": "remove-first", "Remove first" }
        ListTransition {
            variant: ListTransitionVariant::Slide,
            phase: ListTransitionPhase::Entering,
            move_enabled: true,
            items: vec![
                ListTransitionItem { key: "two".to_string(), content: rsx! { div { "Two" } } },
                ListTransitionItem { key: "three".to_string(), content: rsx! { div { "Three" } } },
            ],
            leaving: vec![
                ListTransitionItem { key: "one".to_string(), content: rsx! { div { "One" } } },
            ],
        }
    }
}
```
Этот блок фиксирует интересный кадр: `phase: Entering` ставит `hk-list-slide-enter-to` на две выжившие строки и `hk-list-slide-leave-to` на удерживаемую `one`, которая тянется за пакетом, — кадр, в котором призрак уже уходит, а выжившие уже приземлились. `appear` есть только во Vue: контролируемый хост выражает вход при монтировании, начиная с `Enter`, а у зеркала такого свойства просто нет.

## Уменьшенное движение и геометрия, которую должен хост

Таблица стилей отключает движение под `prefers-reduced-motion: reduce` и под выключателем хоста `html[data-css-animations="0"]` — список ровно то место, где свёртка или фильтр могут убрать десять строк сразу, и схлопывание не должно превратиться в слайд-шоу для читателя, который попросил об обратном. Поскольку отказ записан в таблице стилей (а не как встроенная длительность), медиазапрос достигает его в обеих формах.

Единственное, что Rust-хост должен зеркалу, — это фиксация: для вариантов, чьё правило ухода поднимает строку из потока (`pop` / `slide` / `fade` / `grow`), призрак позиционируется относительно блока отступов хоста, а хост, сжимающийся по содержимому, заново подгоняет своё начало в момент, когда призрак покидает поток. Vue фиксирует строку в её геометрии до патча в `beforeLeave` и компенсирует в том же проходе патча; зеркало оставляет это измерение хосту — `list_transition_uses_absolute_leave` называет класс вариантов, которым оно нужно, и хост сам задаёт размеры и позицию удерживаемых строк.

Отчёт об анимации считается по ссылкам через пакет в обеих формах: пакет из N строк взводит N заявок на общей дорожке, и дорожка остаётся взведённой, пока не устоится последняя строка, — поэтому JS-хореография, которая должна пережить CSS-работу (перепозиционирование таблицы после исчезновения строки), не обрывается.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `tag` | `String` | `"div"` | — |
| `variant` | `String as PropType<ListAnimVariant>` | `"pop"` | — |
| `move` | `Boolean` | `false` | — |
| `appear` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `duration` | `String` | `undefined` | — |
| `enterDuration` | `String` | `undefined` | — |
| `leaveDuration` | `String` | `undefined` | — |

### Rust

**Свойства** — `ListTransition`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `tag` | `String` | `"div".to_string()` | Host element tag (Vue `tag`, default `div`). |
| `variant` | `ListTransitionVariant` | `ListTransitionVariant::Pop` | Enter/leave choreography variant (Vue `variant`). |
| `move_enabled` | `bool` | `false` | FLIP the siblings into their new places (Vue `move`; renamed because `move` is a Rust keyword — same treatment as `Button`'s `type`). |
| `disabled` | `bool` | `false` | No choreography at all: rows render under `hk-list-none` (Vue `disabled`). |
| `phase` | `ListTransitionPhase` | `ListTransitionPhase::Idle` | The controlled batch phase (see the header delta). |
| `items` | `Vec<ListTransitionItem>` | `[]` | The active, keyed rows in render order (Vue: the keyed children). |
| `leaving` | `Vec<ListTransitionItem>` | `[]` | The outgoing rows the host still holds for the leave (Vue: the children TransitionGroup cannot unmount yet). |
| `class` | `String` | `""` | Extra class appended to the group host. |

<!-- api:end -->
## Доступность

- Умирающие строки во Vue — мёртвое содержимое: уходящая строка получает `inert` до того, как её поднимают из потока, поэтому она не принимает щелчков и — что важнее — фокуса Tab. Одного `pointer-events: none` для этого не хватило бы: Tab, приземлившийся посреди ухода, сфокусировал бы обречённый элемент управления и уронил бы фокус на `body`, когда тот размонтируется. Зеркало не может пометить строку инертной за хоста (его строки — простые блоки); хост, который держит призраков, должен делать то же.
- Объявляйте пакет, а не строки: `TransitionGroup` не добавляет ни live region, ни роли списка, и зеркало тоже. Если строки появляются или исчезают не по действию пользователя (фильтр, обновление), счёт принадлежит собственной строке состояния хоста.
- Ключи — это идентичность, а не подписи: `data-list-key` строки — то, за чем следует движение. Повторное использование ключа для другого содержимого делает перемещённую строку похожей на правку; смена ключа у той же строки делает её похожей на удаление плюс вставку.
- Под уменьшенным движением строки просто появляются и исчезают — собственное схлопывание таблицы стилей, без встроенной длительности, которую нужно переопределять, — поэтому никакое содержимое никогда не зависает посреди перехода.
- Элемент хоста — простой контейнер без роли: семантику списка (`ul` / `li` или ARIA-список) предоставляет хост, и этот компонент её не добавляет и не убирает. Передавайте `tag="ul"` и ключеванные строки `<li>`, когда список — это список в смысле документа.

## Связанные компоненты

- [Crossfade](./crossfade.md) — одно поколение содержимого, подменяемое на месте; многорядный родственник этого компонента.
- [TransitionContainer](./transition-container.md) — одна подмена содержимого, чей блок морфится, когда «список» на самом деле одна панель.
- [DirectionalSwap](./directional-swap.md) — обмен панелями с учётом направления; только Vue, как и оставшиеся дельты этой страницы на стороне Vue.
- [PaneHolder](./pane-holder.md) — альтернатива с сохранением монтирования, когда строки не должны пересоздаваться.
