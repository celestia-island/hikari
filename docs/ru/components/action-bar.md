---
title: Панель действий
icon: bolt
component:
  layer: layer3
  group: page-scaffold
  order: 430
  vue: HkActionBar
  rust: ActionBar
---

# ActionBar Панель действий

`HkActionBar` — самый маленький компонент в библиотеке и тот, у которого меньше всего собственного мнения: он отдаёт **один** `div.hk-action-bar` с инлайновым `gap` и слотом по умолчанию, и больше ничего. Он существует, чтобы у ряда действий был стабильный хук класса и общий отступ, и не приходилось каждому хосту заново изобретать flex-контейнер — кнопки внутри ваши, а расстояние между ними — единственное свойство компонента.

Весь Vue-компонент — пятнадцать строк, а всё Rust-зеркало — один узел `rsx!`; здесь нет состояния, нет emit, нет вариантов, нет таблицы стилей. В этом и смысл: у панели нет таблицы стилей и она не добавляет никакого CSS, `hk-action-bar` — хук класса для стилей хоста, а единственное визуальное утверждение, которое делает компонент, — это `gap`.

- Панель кнопок, которая **появляется при наведении** на строку, — это `HoverRevealAction`; панель, живущая в заголовке карточки, — это слот `actions` у `SectionCard`.
- Кластер действий уровня страницы со слотами, порядком и рендерером — это `useActionBar` плюс `ActionBarRenderer`: система, управляемая composable, а не этот контейнер.
- Единственная плавающая стойка над холстом — `DockBar`; подвал с индикаторами состояния — [ConnectionStatus](./connection-status.md).

## Импорт

```tsx
import { HkActionBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ActionBarProps
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::ActionBar; // the component fn itself
```

Vue-сторона экспортирует компонент из barrel под двумя написаниями — `HkActionBar` и устаревшим псевдонимом `HActionBar` — так что типизируется любое из имён. Rust-сторона — неудобная: `ActionBar` живёт под `theme::` и **не** реэкспортируется в корне crate, поэтому из одного `use hikari_components::*` имя блока компонента в область видимости не попадает. Внутри блока `rsx!` решение — один `use` на уровне блока перед вызовом, ровно как написано в Rust-фенсе каждого примера на этой странице:

```rust
use hikari_components::theme::ActionBar;
rsx! { ActionBar { gap: "0.75rem".to_string(), children: rsx! { } } }
```

`ActionBarProps` **есть** в prelude, так что за `theme::` прячется только функция. Об этой асимметрии стоит знать до того, как она обойдётся вам в ошибку компиляции: `use hikari_components::theme::ActionBar;` разрешает компонент, а `ActionBarProps` по-прежнему приходит из prelude. (Проверено на этом worktree: приведённая выше форма фенса компилируется через `docs_fences.py check-rust`; запись `theme::ActionBar { … }` как блока компонента — нет, потому что `rsx!` берёт в качестве тега голый идентификатор.)

## Панель и её `gap`

`gap` — это `String` на обеих сторонах с одинаковым значением по умолчанию, `"0.5rem"`, и оно записывается в инлайновый стиль элемента **дословно** — `gap:{gap}`, без валидации, без приведения единиц. Поэтому `gap: "1.5rem"`, `gap: "12px"` и `gap: "var(--space-8)"` все работают (CSS-переменная — допустимое значение gap), а значение, которое браузер не понимает, отбрасывается браузером ровно так же, как в написанном вручную атрибуте style.

Панель **не** задаёт `display` сама — инлайновый стиль компонента — это `gap` и ничего больше, и правила `hk-action-bar` нет ни в дереве Vue, ни в vendored-зеркале. Поэтому элемент — обычный блок, пока *кто-то* не задаст ему стили: с двумя кнопками внутри в макете блока по умолчанию они встают друг под другом вертикально, и только правило хоста (или потребитель, который оборачивает панель в свою собственную обвязку) даёт ряд. Не считайте, что «панель» означает «ряд» — это видно только по компоненту; добавляйте свой класс, когда он нужен.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar>
      <HkButton variant="secondary">Cancel</HkButton>
      <HkButton variant="primary">Save</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "width:420px",
        ActionBar {
            gap: "0.75rem".to_string(),
            children: rsx! {
                button { "Cancel" }
                button { "Save" }
            },
        }
    }
}
```

Карточка TSX использует настоящие кнопки библиотеки; карточка Rust использует простые элементы `<button>`, потому что эта страница — о контейнере, и собственная разметка примеров зеркала остаётся на уровне контейнера. Важна общая часть: обе карточки — это один `.hk-action-bar` с инлайновым `gap:0.75rem` и двумя дочерними элементами внутри.

## Одно свойство и правило проброса

`gap` — единственное объявленное свойство на обеих сторонах, а у Rust-поля `children: Element` нет значения по умолчанию — пропущенный `children` приводит к панике с `` `children` is required but was not provided ``, а не к отрисовке пустой панели. На Vue-стороне слот по умолчанию необязателен, и пустой слот отдаёт пустой `div.hk-action-bar` с сохранённым gap — безвредный ряд нулевой высоты.

Поскольку компонент больше ничего не объявляет, **все остальные атрибуты пробрасываются**: `class`, `id`, `role`, `aria-label`, `data-*` и слушатели событий попадают на корневой div без изменений. Это и есть задуманный аварийный выход для этого компонента — панель намеренно поставляется без таблицы стилей, так что темизация и именование — задача хоста, и проброс — единственный канал.

```hikari tsx
import { HkActionBar, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "420px" };

export default () => (
  <div style={frame}>
    <HkActionBar gap="0.25rem" aria-label="Dialog actions">
      <HkButton variant="ghost" size="sm">Later</HkButton>
      <HkButton variant="primary" size="sm">Confirm</HkButton>
    </HkActionBar>
    <HkActionBar gap="1.5rem">
      <HkButton variant="secondary">Discard</HkButton>
      <HkButton variant="secondary">Duplicate</HkButton>
      <HkButton variant="primary">Publish</HkButton>
    </HkActionBar>
  </div>
);
```

```hikari rust
use hikari_components::theme::ActionBar;
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        ActionBar {
            gap: "0.25rem".to_string(),
            children: rsx! {
                button { "Later" }
                button { "Confirm" }
            },
        }
        ActionBar {
            gap: "1.5rem".to_string(),
            children: rsx! {
                button { "Discard" }
                button { "Duplicate" }
                button { "Publish" }
            },
        }
    }
}
```

**[D]** `aria-label` первой карточки работает только в Vue. Vue записывает необъявленный `aria-label` на корень через обычный проброс, так что панель можно назвать, — но `role` в смысле типов **не** является необъявленным: `vue-tsc` отклоняет `<HkActionBar role="group">` с `TS2322 ... Property 'role' does not exist on type ... HkActionBar`, потому что тип JSX-компонента допускает только объявленные свойства. В рантайме атрибут всё равно доходит до DOM; только проверка типов не даёт написать его в TSX. Поэтому именованной группе нужен `role`, применённый снаружи компонента (обёрточный `div`) на обеих сторонах. Зеркало объявляет `gap` / `children` и ничего больше — ни `class`, ни `style`, ни мешка атрибутов, — поэтому Rust-хост не может назвать панель или навесить класс через компонент. Если Rust-странице нужен ориентир группы, оберните панель в `div`, несущий `role` и `aria-label`; внутренняя панель не меняется.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem"` | — |

### Rust

**Свойства** — `ActionBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `gap` | `String` | `"0.5rem".to_string()` | Row gutter between the slotted actions (Vue default `"0.5rem"`). |
| `children` | `Element` | `(empty)` | The actions themselves (Vue: the default slot). |

<!-- api:end -->

## Доступность

- Панель — обычный `<div>`: без роли, без ориентира, без точки табуляции и без собственных имён. Порядок фокуса — ровно порядок кнопок внутри неё, так что панель из четырёх действий — это четыре остановки и ничего больше.
- Именование — ход хоста, а `role` в TSX на компоненте выставить нельзя (см. «Одно свойство и правило проброса»): оберните панель в `div role="group" aria-label="Dialog actions"` или передайте только `aria-label` и примите, что панель именована, но не является группой. На Rust-стороне проброса нет вовсе — обёртка единственный путь.
- Ничто в компоненте не скрыто визуально, не является декорацией и не анонсируется; нет ни значка, ни текста, ни live-региона. Всё, что говорит скринридер, когда фокус входит в панель, говорят дочерние элементы.
- Доступ с клавиатуры целиком принадлежит дочерним элементам: панель не запирает фокус, не добавляет навигацию стрелками и не управляет кочующим tabindex. Панель инструментов, которой нужна одна остановка Tab и стрелки, должна принести это поведение сама.
- Инлайновый стиль `gap` — только представление, для вспомогательных технологий он не несёт семантики.

## Связанные компоненты

- [ConnectionStatus](./connection-status.md) — второй контейнер `theme::` на этом слое: полоса-подвал, которая собирает индикатор состояния, а не ряд действий.
