---
title: Avatar Аватар
icon: circle-user-round
component:
  layer: layer1
  group: data-display
  order: 10
  vue: HkAvatar
  rust: Avatar
---

# Avatar Аватар

`HkAvatar` — это чип идентичности: круглая поверхность фиксированного размера, которая либо показывает картинку, либо откатывается к первой букве имени. Это единственная грамматика аватара в библиотеке — круглый след, буквенный чип и защёлка неудачной загрузки изображения живут именно здесь, поэтому любой реестр, строка списка и поверхность аккаунта отрисовывают человека одинаково. Берите его всюду, где человек или организация представлены без привязанного действия.

- Когда сам аватар — это триггер, открывающий меню, используйте [HkAvatarButton](./avatar-button.md): он собирает тот же аватар и добавляет семантику кнопки.
- Счётчик или цветная точка, закреплённые в углу аватара, — это [HkCornerBadge](./corner-badge.md), а не вариант этого компонента.
- Короткий фрагмент метаданных, помечающий одну строку, — тип, состояние — это чип [Badge](./badge.md) или [Tag](./tag.md), а не аватар.

## Импорт

```tsx
import { HkAvatar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Avatar, AvatarSize
use hikari_components::prelude::*; // rsx!, VNode
```

Форма на Rust — обычная функция `Avatar(AvatarProps { … })`. Внутри `rsx!` любое свойство можно опустить, опущенное свойство принимает значение по умолчанию, а дочерние элементы компонента не отрисовываются вообще — содержимое аватара выводится только из `src` и `name`.

## Размеры

Три ступени — `sm`, `md` (по умолчанию) и `lg` — задаются классом `hk-avatar-{size}`: 32px, 40px и 48px по стороне, с соответствующим размером шрифта для буквенного чипа.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar size="sm" name="Ada Lovelace" />
    <HkAvatar name="Grace Hopper" />
    <HkAvatar size="lg" name="Alan Turing" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { size: AvatarSize::Sm, name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("Grace Hopper".to_string()) }
        Avatar { size: AvatarSize::Lg, name: Some("Alan Turing".to_string()) }
    }
}
```

## Изображение и откат к букве

С `src` компонент отрисовывает `<img>`, у которого `alt` равен `name`; без него — или как только это изображение не загрузилось — он отрисовывает первый символ `name`, приведённый к верхнему регистру, в чипе `span.hk-avatar-fallback`. Буква отката — это первый символ `name` в том смысле, в каком JavaScript считает символы, а при отсутствии `name` происходит откат к локализованному заполнителю `?`.

Защёлка неудачной загрузки изображения работает по URL: ответ 404 подменяет сломанную картинку ровно тем же буквенным чипом, который рисует ветка при отсутствии src, а указание в `src` нового URL даёт изображению новую попытку. Именно это не позволяет реестру показывать значок сломанного изображения браузера. Rust-зеркало отрисовывает любой переданный ему `src` — оно не хранит состояние загрузки, поэтому снимок показывает изображение.

```hikari tsx
import { HkAvatar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkAvatar
      src="data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E"
      name="Ada Lovelace"
    />
    <HkAvatar name="格蕾丝·霍珀" />
    <HkAvatar />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center",
        Avatar { src: Some("data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22%3E%3Crect width=%2240%22 height=%2240%22 fill=%22%237c9cff%22/%3E%3C/svg%3E".to_string()), name: Some("Ada Lovelace".to_string()) }
        Avatar { name: Some("格蕾丝·霍珀".to_string()) }
        Avatar {}
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `src` | `String` | — | — |
| `name` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

### Rust

**Свойства** — `Avatar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `src` | `Option<String>` | `None` | Image source; when absent the initial fallback renders. |
| `name` | `Option<String>` | `None` | User name (also the image `alt`). |
| `size` | `AvatarSize` | `AvatarSize::Md` | — |

<!-- api:end -->

## Доступность

- С изображением аватар нейтрален с точки зрения доступности: `<img alt>` равен `name`, так что имя человека объявляется один раз и чипу не нужна дополнительная подпись.
- Без изображения чип отката — это обычный текст, и доступным именем становится единственная инициал-буква. Когда эта буква — единственное, что различает двух человек в строке, поместите полное имя в собственный текст строки, чтобы объявлялась не только буква.
- Аватар не получает фокус и не несёт интерактивной семантики; сделать из него триггер — задача [HkAvatarButton](./avatar-button.md), и именно та страница рассказывает про клавиатуру.

## Связанные компоненты

- [HkAvatarButton](./avatar-button.md) — тот же круглый аватар в роли триггера меню.
- [HkCornerBadge](./corner-badge.md) — точка, счётчик или подпись, закреплённые в углу аватара.
- [HkBadge](./badge.md) — небольшая подпись с кодовым тоном, для метаданных, а не для идентичности.
