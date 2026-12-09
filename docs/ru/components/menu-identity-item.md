---
title: Строка идентичности меню
icon: id-card
component:
  layer: layer2
  group: menus-tabs
  order: 70
  vue: HkMenuIdentityItem
  rust: MenuIdentityItem
---

# MenuIdentityItem Строка идентичности меню

`HkMenuIdentityItem` — строка идентичности в шапке пользовательского меню: круглый аватар рядом с именем и необязательным подзаголовком, с необязательным набором бейджей под ними. Аватар — изображение, когда вы даёте ему URL, и чип с буквой, когда нет, а URL, который не загрузился, откатывается к тому же чипу, а не к глифу сломанного изображения браузера.

- Это *презентационная* строка, а не элемент управления: у неё нет обработчика щелчка, нет цели фокуса и нет состояния при наведении с обеих сторон, поэтому действия учётной записи рядом собраны из отдельных строк вроде [MenuActionItem](./menu-action-item.md).
- Её отступ — это собственный отступ строки панели меню с зарезервированной прозрачной рамкой, поэтому она выравнивается со строками действий и навигационными строками выше в том же списке.
- Группа строк под подписью — [MenuSection](./menu-section.md); навигационная строка с собственными состояниями — [NavItem](./nav-item.md).

## Импорт

```tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuIdentityItem
use hikari_components::prelude::*; // MenuIdentityItemProps, rsx!, VNode
```
Rust-форма — обычная функция, `MenuIdentityItem(MenuIdentityItemProps { … })`, и структура есть в prelude. Внутри `rsx!` любое свойство можно опустить — все пять полей имеют значения по умолчанию, — поэтому пустой блок рендерит чип «?» с пустой текстовой колонкой. Слот `#badges` во Vue — это поле `badges`, и это `Option<Element>`: пишите `badges: Some(rsx! { … })`.

Зеркало — построчный перенос рендера Vue: оба дают одни и те же имена классов из одной таблицы стилей (вложенной в крейт с `no_hash`, поэтому `.hk-menu-identity-item*` буквальны с обеих сторон). Две поведенческие дельты документированы ниже, а не оставлены на обнаружение.

## Аватар, откат к букве и alt-текст

Ячейка аватара 36px в поперечнике с `aria-hidden="true"` — аватар декоративен, а идентичность — это имя рядом с ним. Что заполняет ячейку, зависит от `avatarUrl`:

- истинный URL рендерит `<img>` с `object-fit: cover`; alt-текст — это `avatarAlt` или `name`, когда `avatarAlt` пуст (Vue рендерит `avatarAlt || name`; `menu_identity_img_alt` в Rust — та же функция);
- пустой URL или URL, который браузер не смог загрузить, рендерит чип с буквой: первый символ `name` в верхнем регистре или `?`, когда имени нет. Защёлка неудачной загрузки общая с `HkAvatar` и `HkAvatarButton` (`useAvatarImage`) и работает на URL, поэтому новый `avatarUrl` получает свежую попытку вместо того, чтобы оставаться сломанным всю жизнь строки.

`name` и `subtitle` рендерятся каждый только когда непусты, поэтому пустая строка означает «нет строки», а не пустую строку. Имя, длиннее колонки, обрезается многоточием; обе строки — `white-space: nowrap` с `text-overflow: ellipsis`.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          avatarUrl="https://example.com/ada.png"
          name="Ada Lovelace"
          subtitle="ada@celestia.world"
          avatarAlt="Portrait"
        />
        <HkMenuIdentityItem
          avatarUrl="https://example.com/missing.png"
          name="Grace Hopper"
          subtitle="grace@celestia.world"
        />
        <HkMenuIdentityItem name="ada lovelace" subtitle="Fallback letter, unnamed alt" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            avatar_url: "https://example.com/ada.png".to_string(),
            name: "Ada Lovelace".to_string(),
            subtitle: "ada@celestia.world".to_string(),
            avatar_alt: "Portrait".to_string(),
        }
        // A 404 in the browser flips Vue's row to the letter chip; the
        // snapshot has no such event, so the mirror renders the image branch.
        MenuIdentityItem {
            avatar_url: "https://example.com/missing.png".to_string(),
            name: "Grace Hopper".to_string(),
            subtitle: "grace@celestia.world".to_string(),
        }
        MenuIdentityItem {
            name: "ada lovelace".to_string(),
            subtitle: "Fallback letter, unnamed alt".to_string(),
        }
    }
}
```
Защёлка неудачной загрузки есть только во Vue, потому что это состояние, переживающее между рендерами: у зеркала Rust нет состояния на экземпляр, и оно рендерит ветку `img` всякий раз, когда `avatar_url` непуст, поэтому устаревший URL в форме Rust сохраняет глиф сломанного изображения браузера, пока хост не передаст другой URL.

## Бейджи и полоса пустого слота

Слот `#badges` рендерится внутри `div.hk-menu-identity-item__badges` — оборачивающегося flex-ряда на 2px под подзаголовком. Чипы, положенные туда, сохраняют свой размер и «чернила»; ряд лишь выравнивает и переносит их.

Обёртка существует всякий раз, когда слот *предоставлен*, даже если он ничего не держит, — ровно как предоставленный, но пустой слот Vue, который сохраняет полосу с отступом. Во Vue слот проверяется на присутствие (`slots.badges && …`), поэтому передача пустой функции всё равно рендерит обёртку; в Rust предоставленный `badges: Some(…)` тоже её рендерит, включая `Some(empty_vnode())`. Опустите слот или передайте `None`, чтобы обёртки не было вовсе.

```hikari tsx
import { HkMenuIdentityItem, HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };
const chips: CSSProperties = { display: "flex", gap: "4px", flexWrap: "wrap" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem
          name="Ada Lovelace"
          subtitle="Owner"
          v-slots={{
            badges: () => (
              <div style={chips}>
                <HkTag variant="primary">PRO</HkTag>
                <HkTag>2FA</HkTag>
              </div>
            ),
          }}
        />
        <HkMenuIdentityItem name="Ada Lovelace" subtitle="No badges slot at all" />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "Owner".to_string(),
            badges: Some(rsx! {
                div { style: "display:flex;gap:4px;flex-wrap:wrap",
                    span { class: "hk-badge", "PRO" }
                    span { class: "hk-badge", "2FA" }
                }
            }),
        }
        MenuIdentityItem {
            name: "Ada Lovelace".to_string(),
            subtitle: "No badges slot at all".to_string(),
        }
    }
}
```
Чипы в примере Vue — это чипы [Tag](./tag.md). В крейте Rust нет зеркала этого компонента (его `Tag` — нативный компонент крейта Rust, оригинал, существовавший до зеркала), поэтому пример Rust сохраняет вид чипа через `span.hk-badge`, класс, который уже используют бейджи библиотеки.

## Откат к букве, байт в байт

Vue читает `(name || "?").charAt(0).toUpperCase()`; `menu_identity_fallback_initial` в Rust читает первый `char` имени и переводит его в верхний регистр. Для ASCII и для букв BMP они совпадают, включая случаи расширения, которые делят оба движка (`"ß".toUpperCase()` равно `"SS"` с обеих сторон).

Они расходятся на астральных символах. `charAt(0)` в JavaScript адресует кодовую единицу UTF-16, поэтому имя, начинающееся с эмодзи, даёт половину суррогатной пары, и `toUpperCase` не меняет её; `char` в Rust — один скаляр Unicode, поэтому зеркало показывает сам эмодзи. Имена, начинающиеся с комбинирующего знака или селектора вариаций, ведут себя так же: Vue берёт одну кодовую единицу, Rust — один скаляр. Держите первый символ простой буквой, когда откатный чип важен.

```hikari tsx
import { HkMenuIdentityItem } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const panel: CSSProperties = { display: "grid", gap: "12px", width: "260px" };

export default {
  setup() {
    return () => (
      <div style={panel}>
        <HkMenuIdentityItem name="ada lovelace" />
        <HkMenuIdentityItem name="ß-traße" />
        <HkMenuIdentityItem name="🦦 otter" subtitle="astral first character" />
        <HkMenuIdentityItem />
      </div>
    );
  },
};
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:260px",
        MenuIdentityItem { name: "ada lovelace".to_string() }
        // Both engines expand the sharp s: "ß".to_uppercase() is "SS".
        MenuIdentityItem { name: "ß-traße".to_string() }
        // Vue takes one UTF-16 code unit here (half the pair); Rust takes
        // the whole scalar, so the glyph below is the emoji.
        MenuIdentityItem {
            name: "🦦 otter".to_string(),
            subtitle: "astral first character".to_string(),
        }
        MenuIdentityItem {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `avatarUrl` | `String` | `""` | — |
| `name` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `avatarAlt` | `String` | `""` | — |

### Rust

**Свойства** — `MenuIdentityItem`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `avatar_url` | `String` | `""` | Avatar image URL; empty renders the letter fallback (Vue: `avatarUrl`). |
| `name` | `String` | `""` | Primary line (Vue: `name`, default `""`). |
| `subtitle` | `String` | `""` | Secondary line under the name — login email, department… (Vue: `subtitle`, default `""`). |
| `avatar_alt` | `String` | `""` | Accessible label for the avatar image; empty falls back to `name` (Vue: `avatarAlt`, default `""`). |
| `badges` | `Option<Element>` | `None` | The badges run (Vue: the `#badges` slot). |

<!-- api:end -->
## Доступность

- Сама строка — `role="presentation"` и не привязывает обработчиков, поэтому ничто в ней не фокусируется и ни одно состояние не объявляется. Меню, которому нужно «открыть настройки учётной записи», ставит рядом настоящий элемент управления, а не делает эту строку кликабельной.
- Ячейка аватара — `aria-hidden="true"`, а значит, `alt` на `<img>` никогда не объявляется: скринридер читает строку с именем. `avatarAlt` всё равно стоит задавать для случая, когда изображение достигается вне этой скрытой ячейки (скопированный URL, «открыть изображение» из контекстного меню), и он откатывается к `name`, когда пуст.
- Чип с буквой — это `span` внутри скрытой ячейки, поэтому он тоже не объявляется: откатный аватар никогда не читается как случайная буква после имени.
- Имя и подзаголовок — простые `span` в колонке, поэтому они читаются по порядку («Ada Lovelace, Owner») без разделителя, кроме вёрстки; держите подзаголовок уточняющей фразой, а не вторым именем.
- Бейджи рендерятся внутри текстовой колонки и *не* скрыты, поэтому их текст (чипы в примере или написанная вручную строка) объявляется после подзаголовка. Два коротких чипа читаются хорошо; длинная строка — нет.

## Связанные компоненты

- [MenuActionItem](./menu-action-item.md) — интерактивные строки под этим блоком идентичности.
- [MenuSection](./menu-section.md) — отягчённый подписью набор, который группирует эти строки под блоком идентичности.
- [NavItem](./nav-item.md) — навигационная строка, когда речь о пункте назначения, а не об идентичности.
- [NavSidebar](./nav-sidebar.md) — готовая навигационная полоса, чьи строки делят ведущий край этой строки.
