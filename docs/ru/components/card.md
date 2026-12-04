---
title: Card Карточка
icon: rectangle-vertical
component:
  layer: layer1
  group: data-display
  order: 30
  vue: HkCard
  rust: Card
---

# Card Карточка

`HkCard` — каноническая поверхность: панель с рамкой и размытым фоном, которая группирует связанное содержимое под необязательным заголовком и необязательной нижней частью. Она владеет токеном внутренних отступов библиотеки, а с `scrollable` её тело становится единственной областью прокрутки карточки, так что хост никогда не вкладывает свой слой прокрутки.

- Короткая строка статуса или счётчик, подписывающий строку, — это [Badge](./badge.md), а не карточка.
- Пустая поверхность, которая приглашает добавить первый элемент — пунктирное «добавить ещё», — это плитка, а не карточка.
- Карточка — только представление; обработчик клика на всей поверхности — дело хоста, см. замечание о взаимодействии на этой странице.

## Импорт

```tsx
import { HkCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Card, HkPad
use hikari_components::prelude::*; // rsx!, VNode, EventHandler, MouseEvent
```

Форма для Rust — обычная функция, `Card(CardProps { … })`. Внутри `rsx!` любое свойство можно опустить, опущенное свойство принимает значение по умолчанию, а дочерние узлы компонента заполняют слот тела.

## Заголовок, тело и нижняя часть

`title` рендерит `h3.hk-card-title` внутри заголовка; слот `#header` целиком заменяет это содержимое заголовка и имеет приоритет над `title`. Слот по умолчанию — это тело. Слот `#footer` рендерится только когда он передан и отделяется собственной верхней границей.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import { HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard
      title="Deployment"
      v-slots={{
        default: () => <p>The last release went out twelve minutes ago.</p>,
        footer: () => <HkButton size="sm" variant="secondary">View log</HkButton>,
      }}
    />
    <HkCard
      v-slots={{
        header: () => <strong>Custom header</strong>,
        default: () => <p>The header slot replaces the title entirely.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card {
            title: Some("Deployment".to_string()),
            footer: Some(rsx! { p { "View log" } }),
            p { "The last release went out twelve minutes ago." }
        }
        Card {
            header: Some(rsx! { strong { "Custom header" } }),
            p { "The header slot replaces the title entirely." }
        }
    }
}
```

## Внутренние отступы

Внутренний отступ тела читает общий токен `--hk-pad`, по умолчанию — исторические 16px карточки. Свойство `padding` отображает именованную ступень на этот токен — `none`, `xs`, `sm`, `md`, `lg` — а `padded={false}` полностью убирает отступ (класс `hk-card-body-unpadded`). Явный `padding` всё равно применяется, когда `padded` равен false, потому что правило без отступов читает тот же токен с запасным значением `0`.

Rust-зеркало принимает ту же шкалу как `Option<HkPad>`; `None` сохраняет исторический вид, точно как неустановленное свойство во Vue. `HkPad` живёт в модуле `utils` крейта, а не в prelude, поэтому пример записывает его как `hikari_components::utils::HkPad`.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkCard title="Default inset">
      <p>The body sits on its own padding.</p>
    </HkCard>
    <HkCard title="No inset" padded={false}>
      <p>Content runs edge to edge.</p>
    </HkCard>
    <HkCard title="Wide inset" padding="lg">
      <p>Roomy content.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        Card { title: Some("Default inset".to_string()),
            p { "The body sits on its own padding." }
        }
        Card {
            title: Some("No inset".to_string()),
            padded: false,
            p { "Content runs edge to edge." }
        }
        Card {
            title: Some("Wide inset".to_string()),
            padding: Some(hikari_components::utils::HkPad::Lg),
            p { "Roomy content." }
        }
    }
}
```

## Прокручиваемое тело и наведение

С `scrollable` карточка становится колонкой: заголовок и нижняя часть сохраняют естественную высоту, тело занимает остальное и прокручивается, а внутренний отступ содержимого перемещается внутрь области прокрутки, чтобы полоса прокрутки прижималась к краю карточки. Карточке нужна высота из её контекста — растяжение сетки, max-height или flex-родитель, — иначе прокручивать нечего. В Rust-зеркале этим блоком должна быть обёртка: `CardProps` не объявляет поле `style`, поэтому карточка не рендерит собственную высоту, и пример отдаёт высоту окружающему `div`.

`hoverable` добавляет курсор-указатель и акцент рамки: рамка становится ярче, затем снова светлеет при нажатии, а карточка получает видимое кольцо фокуса, когда она focusable. Transform не задействован, поэтому наведение никогда не сдвигает соседей.

```hikari tsx
import { HkCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const body: CSSProperties = { maxHeight: "120px" };

export default () => (
  <div style={column}>
    <HkCard title="Scrollable" scrollable style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
      <p>Line six.</p>
    </HkCard>
    <HkCard title="Hoverable" hoverable>
      <p>Hover or focus it to see the border emphasis.</p>
    </HkCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:360px",
        div { style: "max-height:120px",
            Card { title: Some("Scrollable".to_string()), scrollable: true,
                p { "Line one." }
                p { "Line two." }
                p { "Line three." }
                p { "Line four." }
                p { "Line five." }
                p { "Line six." }
            }
        }
        Card { title: Some("Hoverable".to_string()), hoverable: true,
            p { "Hover or focus it to see the border emphasis." }
        }
    }
}
```

## Взаимодействие

Карточка эмитит `click` при нажатии в любом месте поверхности — так карточку с наведением и делают целью на всю поверхность. Обработчик ничего не говорит о focusability, и компонент не принимает свойство `tabindex` — атрибуты пробрасываются на корневой `<div>`, но типизация JSX во Vue принимает только свойство, объявленное компонентом, поэтому элемент-обёртка — переносимый способ поместить карточку в порядок табуляции. Стиль `hoverable` — визуальная половина этого контракта.

Rust-зеркало сообщает то же нажатие через `onclick`. Снимки никогда не выполняют обработчик событий, поэтому интерактивен только пример на Vue ниже.

```hikari tsx
import { ref } from "vue";
import { HkCard } from "@celestia-island/hikari";

export default () => {
  const opens = ref(0);
  return (
    <div
      role="button"
      tabindex="0"
      onKeydown={(event: KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          opens.value += 1;
        }
      }}
    >
      <HkCard
        title="Open me"
        hoverable
        onClick={() => {
          opens.value += 1;
        }}
      >
        <p>
          Opened {opens.value} {opens.value === 1 ? "time" : "times"}.
        </p>
      </HkCard>
    </div>
  );
};
```

```hikari rust
rsx! {
    Card {
        title: Some("Open me".to_string()),
        hoverable: true,
        onclick: Some(EventHandler::new(|_event: MouseEvent| {})),
        p { "A press on any part of the card reaches this handler." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `hoverable` | `Boolean` | `false` | — |
| `padded` | `Boolean` | `true` | — |
| `padding` | `String as PropType<HkPad>` | `undefined` | — |
| `scrollable` | `Boolean` | `false` | — |
| `class` | `String` | `""` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | `MouseEvent` |

### Rust

**Свойства** — `Card`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `Option<String>` | `None` | Header title (`h3.hk-card-title`). |
| `hoverable` | `bool` | `false` | Hover lift (`hk-card-hoverable`). |
| `padded` | `bool` | `true` | Body padding (Vue default true; false emits `hk-card-body-unpadded`). |
| `padding` | `Option<HkPad>` | `None` | Shared container-padding override (`--hk-pad`; see `utils::pad`). |
| `scrollable` | `bool` | `false` | Turn the body into a scroll region (`hk-card-scrollable`). |
| `class` | `String` | `""` | — |
| `header` | `Option<Element>` | `None` | Header slot content (wins over `title`). |
| `footer` | `Option<Element>` | `None` | Footer slot content. |
| `children` | `Element` | `(empty)` | — |
| `onclick` | `Option<EventHandler<MouseEvent>>` | `None` | Fired on a click anywhere on the card. |

<!-- api:end -->

## Доступность

- Карточка — обычный `<div>`: у неё нет роли-ориентира и нет доступного имени. `title` — настоящий `h3`, поэтому он действительно входит в структуру заголовков — держи уровни разумными относительно собственных заголовков страницы и используй слот `#header`, когда подпись карточки не должна быть заголовком.
- Карточка с `hoverable` выглядит кликабельной, поэтому она должна быть управляемой и с клавиатуры. Карточка не объявляет свойство `tabindex`, поэтому переносимая форма — focusable-обёртка (`role="button"` и `tabindex="0"` с обработкой Enter / Space) вокруг карточки, либо кнопка внутри карточки для настоящего действия. Компонент даёт кольцо фокуса на карточке, которая сама focusable, но обработки клавиш не даёт.
- Прокручиваемое тело — это контейнер прокрутки; пользователь клавиатуры добирается до него, только когда оно focusable, поэтому дай ему `tabindex="0"`, когда его содержимое должно прокручиваться без указателя.

## Связанные компоненты

- [Badge](./badge.md) — небольшая подпись, закодированная тоном, которая обычно сидит в заголовке карточки.
- [Tag](./tag.md) — удаляемый чип для фильтров и выделений внутри карточки.
- [HkAvatar](./avatar.md) — чип идентичности для строки владельца карточки.
