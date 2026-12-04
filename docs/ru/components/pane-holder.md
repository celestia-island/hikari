---
title: PaneHolder Держатель панели
icon: square-stack
component:
  layer: layer2
  group: motion
  order: 190
  vue: HkPaneHolder
  rust: PaneHolder
---

# PaneHolder Держатель панели

`HkPaneHolder` — панельный слот с **сохранением монтирования**: каждая панель остаётся в дереве, а держатель переключает достижимость вместо подмены содержимого. Неактивная панель получает `display: none` — вне вёрстки, инертна, нечитаема для вспомогательных технологий, — но её экземпляры компонентов, её состояние и её наблюдатели остаются живыми; активная возвращается в поток с одноразовым появлением через прозрачность.

- Обращайтесь к нему ради содержимого, которому не могут служить примитивы растворения по ключу: **черновик хранилища**, чьё несохранённое состояние редактора живёт в компоненте, холст или сцена WebGL, слишком дорогая для пересборки, сокет, который нельзя отключать. [Crossfade](./crossfade.md) и [TransitionContainer](./transition-container.md) подменяют по ключу, поэтому уходящее поколение **размонтируется** по завершении обмена — ровно не то, что нужно в любом из этих случаев.
- `active` — это **булево, а не ключ**: один держатель — одна панель. Поверхность вкладок рендерит по держателю на каждую постоянную панель, рядом с обычными панельными слотами, которые у неё уже есть.
- Появление — чистая прозрачность при `--duration-normal`, в согласии с языком растворения — никакого движения, никогда, — и **анимации ухода нет**: уходящая панель просто прячется, потому что её обычно накрывает входящая обычная панель, чьё собственное растворение и есть видимый обмен.

## Импорт

```tsx
import { HkPaneHolder } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // PaneHolder, PaneHolderTag
use hikari_components::prelude::*; // PaneHolderProps, rsx!, VNode
```
`PaneHolder` — обычная функция, `PaneHolder(PaneHolderProps { … })`; внутри `rsx!` любое свойство можно опустить — `active` по умолчанию `false`, поэтому держатель без свойств рендерит скрытую панель, что и должно быть у держателя неактивной панели. У `active` во Vue значения по умолчанию нет: это обязательный Boolean, поэтому `<HkPaneHolder>` без него — ошибка типа, а не скрытая панель. `PaneHolderTag` есть в `hikari_components`, а не в prelude.

## Активная, неактивная и что остаётся живым

Компонент рендерит `<Tag class="hk-pane-holder" data-active={active || undefined}>` вокруг слота. Атрибут — **маркер присутствия**, а не булев флаг: когда активен, он записан (`data-active` — `"true"` в зеркале, голый атрибут во Vue), а когда неактивен — не записан вовсе, потому что правила таблицы стилей ключеваны по `[data-active]`, и `data-active="false"` совпал бы с ними и показал панель.

Остальное делает таблица стилей: `.hk-pane-holder` — это `display: none`, а `[data-active]` переключает его на `display: block` и добавляет одноразовую анимацию прозрачности `hk-pane-holder-in`. Ни в одной ветви ничего не размонтируется — зеркало явно заявляет, что **не** владеет состоянием (ни локальным сигналом, ни реестром, ни записью в DOM), потому что инвариант keep-alive целиком в дереве хоста плюс два правила таблицы стилей.

`tag` выбирает элемент-хост. Собственная типизация Vue допускает `"div"` и `"section"` (по умолчанию `div`); зеркало делает из этого закрытое перечисление, `PaneHolderTag::Div` / `::Section`, поэтому произвольное имя элемента никогда не отрендерится случайно.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };
const buttons: CSSProperties = { display: "flex", gap: "8px" };
const active = ref("draft");
const panes = ["draft", "preview"];

export default () => (
  <div style={frame}>
    <div style={buttons}>
      {panes.map((pane) => (
        <button type="button" key={pane} onClick={() => { active.value = pane; }}>{pane}</button>
      ))}
    </div>
    <HkPaneHolder active={active.value === "draft"}>
      <p>Draft editor — stays mounted, keeps its unsaved text.</p>
    </HkPaneHolder>
    <HkPaneHolder tag="section" active={active.value === "preview"}>
      <p>Preview — the same draft, rendered.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        div { style: "display:flex;gap:8px",
            button { "draft" }
            button { "preview" }
        }
        PaneHolder {
            active: true,
            children: rsx! { p { "Draft editor — stays mounted, keeps its unsaved text." } },
        }
        PaneHolder {
            tag: PaneHolderTag::Section,
            children: rsx! { p { "Preview — the same draft, rendered." } },
        }
    }
}
```
**Снимок показывает обе ветви, и это весь контракт.** Первый держатель несёт `data-active` и читается как видимый; у второго нет `data-active`, и он `display: none` — но его разметка, его содержимое и, значит, его смонтированный экземпляр всё ещё там. Появление через прозрачность — единственная часть, которую снимок не может нести: это анимация таблицы стилей на активном держателе, запускаемая рантаймом, когда атрибут появляется, а застывший кадр — просто её устоявшееся состояние.

## Переключение и два отказа таблицы стилей

Появление — это **анимация, объявленная в таблице стилей**, а не встроенная длительность, — поэтому, в отличие от морфинга [TransitionContainer](./transition-container.md), до неё могут добраться и медиазапрос, и глобальный выключатель, и ни одному не нужен код в компоненте:

- `html[data-css-animations="0"] .hk-pane-holder[data-active]` убирает анимацию вовсе;
- `prefers-reduced-motion: reduce` сокращает её до `--duration-fast` (0.15s).

Поэтому у зеркала нет ни одного свойства уменьшенного движения: таблица стилей — один и тот же файл в обеих формах, и поведение идентично при тех же двух фактах на документе хоста.

Ещё две мелкие асимметрии, обе аддитивные в Rust: `class` — явное свойство, добавляемое после `.hk-pane-holder` (Vue сливает его сквозной передачей атрибутов, что даёт тот же порядок), а свойства `style` нет в обеих формах. Перечисление тегов заменяет строковое приведение Vue, поэтому `PaneHolderTag::from_name` возвращает `Option`, и хост, читающий тег из конфигурации, обязан обработать `None`, а не доверять строке.

```hikari tsx
import { HkPaneHolder } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "12px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkPaneHolder active class="draft-pane">
      <p>A single active pane with a host class — the reveal runs once on becoming active.</p>
    </HkPaneHolder>
    <HkPaneHolder active={false} aria-label="Hidden but mounted">
      <p>The inactive branch: no data-active at all, still in the tree.</p>
    </HkPaneHolder>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:380px",
        PaneHolder {
            active: true,
            class: "draft-pane".to_string(),
            children: rsx! { p { "A single active pane with a host class — the reveal runs once on becoming active." } },
        }
        PaneHolder {
            children: rsx! { p { "The inactive branch: no data-active at all, still in the tree." } },
        }
    }
}
```
`class` попадает **после** собственного класса компонента (`hk-pane-holder draft-pane`), поэтому правило хоста может перецелить один экземпляр, не форкая таблицу стилей; в Rust это явное свойство `class`, во Vue — обычный атрибут, проваливающийся на корень.

## Чем это не является

- **Не ленивое монтирование.** Обе ветви рендерятся на обоих языках: неактивный держатель всё равно строит дерево элементов своего слота. Панель, дорогую для *построения* (а не только для раскладки), хост должен монтировать лениво и передать держателю потом.
- **Не контейнер прокрутки.** Держатель сам не прокручивается и не сохраняет положение прокрутки; `display: none` сбрасывает смещение прокрутки всего внутри, поэтому панель, обязанная помнить, где был читатель, должна хранить и восстанавливать его.
- **Не раскрытие.** Здесь нет ни триггера, ни развёрнутого состояния, ни связи с элементом управления — выбором владеет полоса вкладок хоста (например, [Tabs](./tabs.md) с выключенным `renderPanels` или собственные кнопки) и задаёт `active`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `active` | `Boolean` | — | ✓ |
| `tag` | `String` | `"div"` | — |

### Rust

**Свойства** — `PaneHolder`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Whether THIS pane is the active one (Vue: required `active`). |
| `tag` | `PaneHolderTag` | `PaneHolderTag::Div` | The host element (Vue default `div`). |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root element. |
| `children` | `Element` | `(empty)` | The pane's content (Vue: the default slot). |

<!-- api:end -->
## Доступность

- Неактивная панель **вне дерева доступности** — `display: none` убирает её из дерева блоков и потому из дерева a11y, — а её состояние выживает. Это ровно то сочетание, которое примитивы растворения дать не могут: скрыта от читателя, жива для приложения.
- Ничто не объявляется, когда панель становится активной: ни live region, ни `aria-selected`, ни атрибут состояния, который озвучил бы скринридер. Этим владеет полоса вкладок или кнопка, которая её переключила, а заголовок самой панели должен говорить, на что читатель теперь смотрит.
- Фокус **не** переносится и **не** удерживается: фокус внутри панели, становящейся неактивной, теряется вместе со скрытым поддеревом, поэтому хост, переключающий изнутри панели, должен сначала вывести фокус — та же забота, что просит семейство растворения, по той же причине.
- `class` или другой атрибут, переданный на хосте, попадёт на видимый контейнер; хост не должен ставить `aria-hidden` на держатель, который собирается позже активировать, поскольку `display: none` таблицы стилей уже убирает его, а явный `aria-hidden="false"` этого не отменил бы.
- Уменьшенное движение и глобальный выключатель анимаций полностью обрабатываются в таблице стилей (появление — анимация `@keyframes`, а не встроенная длительность), поэтому держатель никогда не анимируется для читателя, который отказался, на обоих языках.

## Связанные компоненты

- [Crossfade](./crossfade.md) — растворение по ключу, для панелей, которые *должны* размонтироваться, покидая сцену.
- [TransitionContainer](./transition-container.md) — измеримый морфинг, когда подмена меняет блок контейнера.
- [DirectionalSwap](./directional-swap.md) — направленное движение панелей, тоже ключевое и потому тоже размонтирующее.
- [Tabs](./tabs.md) — полоса, обычно выбирающая, какой держатель активен.
- [ListTransition](./list-transition.md) — много строк с ключами вместо нескольких постоянных панелей.
