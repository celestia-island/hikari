---
title: MenuSection Секция меню
icon: list-collapse
component:
  layer: layer2
  group: menus-tabs
  order: 80
  vue: HkMenuSection
  rust: MenuSection
---

# MenuSection Секция меню

`HkMenuSection` — отягчённый подписью набор строк меню: небольшая подпись над своими строками, обёрнутая в блок `role="group"`, названный `label`. Подпись — одна полоса унифицированной грамматики элементов меню библиотеки (утяжелённый к низу ритм, поэтому подпись читается как голова строк ниже, а не как одна из них), и этот компонент — её единственная разметка: раньше ту же подпись лепили вручную на каждом месте вызова с собственными отступами.

- Строки внутри — что бы ни написал хост: строки [MenuActionItem](./menu-action-item.md), навигационные строки, собранные вручную кнопки. Секция лишь группирует их и подписывает.
- Подпись — доступное имя группы, поэтому она следует стандартным правилам группировки: группа объявляет имя, а видимая полоса скрыта от вспомогательных технологий, что оставляет одно объявление на группу вместо двух.
- Строка идентичности над пользовательским меню — [MenuIdentityItem](./menu-identity-item.md); интерактивная навигационная строка — [NavItem](./nav-item.md).

## Импорт

```tsx
import { HkMenuSection } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuSection, menu_section_caption_visible
use hikari_components::prelude::*; // MenuSectionProps, rsx!, VNode
```
Rust-форма — обычная функция, `MenuSection(MenuSectionProps { … })`, и `MenuSectionProps` есть в prelude. Vue-шный `label` там тоже `label`, слот `#label` — это `caption: Option<Element>` (`Some(rsx! { … })`), а слот по умолчанию — `children`.

`label` во Vue обязателен; структура Rust конструируема через `Default`, поэтому требование документировано на поле, а не навязано — опущенный `label` рендерит пустую подпись и пустой `aria-label`, а это ровно та безымянная группа, ради предотвращения которой компонент и существует.

Обёртка не несёт собственного хрома — полосой владеет подпись. Этот компонент ещё и не поставляет собственной таблицы стилей: `HkMenuSection.tsx` не импортирует scss, а два имени классов (`.hk-menu-section`, `.hk-menu-section-label`) привязаны к грамматике элементов меню глобальными правилами admin-токенов библиотеки, поэтому хост, рендерящий те же классы вручную, и этот компонент делят одно объявление. Зеркало Rust следует тому же правилу и не регистрирует собственной таблицы стилей (вторая копия выдала бы правила дважды).

## Подпись и слот, который её переопределяет

`label` делает две работы сразу: он доступное имя группы (`aria-label` на обёртке `role="group"`) и текст видимой подписи по умолчанию. Слот `#label` (`caption` в Rust) заменяет только *видимый* текст — счёт, бейдж, более богатую разметку, — а `aria-label` сохраняет простую строку из свойства.

Слот учитывается, только когда он несёт что-то видимое. Пустой текст, строки из одних пробелов, пустой фрагмент или фрагмент из одних комментариев — всё откатывается к тексту свойства, поэтому условная подпись никогда не оставляет полосу `aria-hidden` с отступом и пустотой. Vue принимает это решение через `hasVisibleContent` внутри функции рендера (не через закешированный computed, чьи vnode устарели бы при повторном рендере родителя); Rust переносит тот же обход как `menu_section_caption_visible`, минус случай комментария — в vdom Rust комментариев нет, поэтому эта ветка там не может возникнуть.

```hikari tsx
import { HkMenuActionItem, HkMenuSection, iconByName } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection label="Temp spaces">
          <HkMenuActionItem label="Scratch" icon={iconByName("FolderOpen")} />
          <HkMenuActionItem label="Sandbox" icon={iconByName("Box")} />
        </HkMenuSection>
        <HkMenuSection label="Long-term">
          <HkMenuActionItem label="Production" icon={iconByName("Layers")} />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Temp spaces".to_string(),
            div { class: "hk-menu-action-item", "Scratch" }
            div { class: "hk-menu-action-item", "Sandbox" }
        }
        MenuSection {
            label: "Long-term".to_string(),
            div { class: "hk-menu-action-item", "Production" }
        }
    }
}
```
У крейта Rust нет зеркала [MenuActionItem](./menu-action-item.md), поэтому пример Rust пишет строки, несущие класс грамматики, вручную — а это ровно тот случай, для которого грамматика и задумана: хост, рендерящий эти классы сам, и компонент делят одно объявление. Собственная таблица стилей компонента намеренно пуста по той же причине: вторая копия тех же правил удвоила бы их.

## Подпись богаче текста

Весь смысл слота — подпись, которую свойство выразить не может: «Spaces» плюс счёт или имя плюс бейдж. С ним приходят два правила: содержимое должно быть неинтерактивным (оно рендерится внутри полосы `aria-hidden`, поэтому фокусируемый узел там — нарушение `aria-hidden`-focus), и его видимый текст не должен противоречить свойству, которое вспомогательные технологии всё равно объявляют.

```hikari tsx
import { HkMenuActionItem, HkMenuSection } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const list: CSSProperties = { display: "grid", gap: "4px", width: "240px" };
const count: CSSProperties = { marginLeft: "6px", color: "#8a929e" };

export default {
  setup() {
    return () => (
      <div style={list}>
        <HkMenuSection
          label="Spaces"
          v-slots={{ label: () => <span>Spaces<span style={count}>3</span></span> }}
        >
          <HkMenuActionItem label="Personal" active />
          <HkMenuActionItem label="Team" />
          <HkMenuActionItem label="Archive" />
        </HkMenuSection>
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:4px;width:240px",
        MenuSection {
            label: "Spaces".to_string(),
            caption: Some(rsx! {
                span {
                    "Spaces"
                    span { style: "margin-left:6px;color:#8a929e", "3" }
                }
            }),
            div { class: "hk-menu-action-item", "Personal" }
            div { class: "hk-menu-action-item", "Team" }
            div { class: "hk-menu-action-item", "Archive" }
        }
    }
}
```
## Откуда берётся ритм

Обёртка — flex-колонка, чей промежуток повторяет собственный ритм строк родительского меню — по умолчанию 2px, а класс панели, которым пользуется само меню, публикует 4px. Две сложенные секции берут внешний отступ стека в 6px, чтобы два отягчённых подписью набора читались как две группы, а не как один длинный список. Горизонтальных отступов здесь нет: единственный отступ, который получают строки, — собственный отступ поверхности, а встроенный отступ подписи намеренно на волосок меньше, чем у строки, поэтому она висит чуть левее колонки значков строк.

Если ваш список разделяет строки отступами, а не промежутком, задайте токен промежутка секции в `0` и сохраните свои отступы: они всё равно применяются внутри обёртки.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |

### Rust

**Свойства** — `MenuSection`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `String` | `""` | Accessible group name AND the default visible caption text (Vue: `label`, REQUIRED — a Rust props struct is `Default`-constructible, so the required-ness is documented rather than enforced). |
| `caption` | `Option<Element>` | `None` | Richer visible caption content — a badge, a count (Vue: the `#label` slot). |
| `children` | `Element` | `(empty)` | The captioned rows (Vue: the default slot). |

<!-- api:end -->
## Доступность

- Обёртка — `div` с `role="group"` и `aria-label`, равным `label`, поэтому вспомогательные технологии объявляют имя группы до её строк, и группировка переживает даже то, что блок не рисует ничего, кроме подписи.
- Видимая полоса подписи — `aria-hidden="true"`. Это намеренно: группа уже объявляет имя, поэтому оставление полосы в дереве доступности прочитало бы подпись дважды, — и поэтому слот `#label` не должен держать ничего фокусируемого: фокусируемый узел внутри поддерева `aria-hidden` — нарушение `aria-hidden`-focus.
- Подпись не несёт `text-transform`. Регистром владеют переводчики, а слот, рендерящий «spaces» там, где свойство говорит «Spaces», — это несовпадение видимого и объявляемого.
- Секция — не список: её строки не становятся `role="option"` или `role="menuitem"` просто потому, что внутри неё, и `aria-activedescendant` не пишется. Семантику строк дают сами строки, а клавиатурную обработку уровня меню — контейнер меню.
- В Rust выдаётся та же структура, но с одним случаем меньше: в vdom нет узлов комментариев, поэтому подпись, которая во Vue компилируется в vnode-комментарий (пустой корень `v-if`), получить нельзя — оставшиеся правила видимости (пустой текст, пустые или вложенные фрагменты, любой элемент) переносятся дословно.

## Связанные компоненты

- [MenuActionItem](./menu-action-item.md) — строки, которые подписывает эта секция.
- [MenuIdentityItem](./menu-identity-item.md) — блок идентичности, который обычно сидит над первой секцией.
- [NavItem](./nav-item.md) — навигационная строка, когда набор строк принадлежит боковой панели, а не всплывающему меню.
- [NavSidebar](./nav-sidebar.md) — целая навигационная полоса, когда группировка — это собственная навигация приложения, а не секции меню.
