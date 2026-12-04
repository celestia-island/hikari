---
title: Tag Тег
icon: tag
component:
  layer: layer1
  group: data-display
  order: 40
  vue: HkTag
---

# Tag Тег

`HkTag` — vue-шный чип: компактная подпись, кодированная тоном, для токена, фильтра или выбора, с необязательным ведущим глифом и необязательной кнопкой закрытия, чей × его убирает. Кнопка закрытия — стандартная кнопка-значок библиотеки на её ступени в 16px, поэтому чип и остальной хром делят одну грамматику кнопок. Обращайтесь к нему, когда пользователь может видеть — или закрыть — сущность, прикреплённую к чему-либо.

- Только Vue: в корне крейта нет зеркала этой страницы. Одноимённый компонент Rust `Tag` — более старая поверхность миграции с другой разметкой; он документирован на [Tag (legacy)](./tag-legacy.md), и эти двое **не** являются зеркалами друг друга.
- Статический статус, который нельзя закрыть, — это [Badge](./badge.md).
- Поле, собирающее несколько тегов в значение-массив, — [HkTagInput](./tag-input.md); оно складывает такие чипы внутри поля.

## Импорт

```tsx
import { HkTag } from "@celestia-island/hikari";
```
Имя Vue экспортируется и как `HkTag`, и как короткий псевдоним `HTag`; примеры используют `HkTag`. Элемент — `<span>`, поэтому тег, который ещё и кнопка или ссылка, — композиция, которую строит хост, а не свойство.

## Варианты

Шесть тонов: `default`, `primary`, `success`, `warning`, `danger` и `info`. Каждый задаёт оттенок, «чернила» и рамку чипа из палитры темы.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag>Default</HkTag>
    <HkTag variant="primary">Primary</HkTag>
    <HkTag variant="success">Success</HkTag>
    <HkTag variant="warning">Warning</HkTag>
    <HkTag variant="danger">Danger</HkTag>
    <HkTag variant="info">Info</HkTag>
  </div>
);
```
## Размеры и ведущий глиф

У `size` две ступени: `sm` и `md` (по умолчанию). Слот `#icon` рендерится в `span.hk-tag-icon` перед текстом с уменьшенной прозрачностью и получает размер от того глифа, который вы в него положите, — у самого чипа нет свойства значка.

```hikari tsx
import { HkTag } from "@celestia-island/hikari";
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkTag size="sm">Small</HkTag>
    <HkTag>Medium</HkTag>
    <HkTag variant="primary" v-slots={{ icon: () => <HkIcon name="Star" size={16} /> }}>
      Starred
    </HkTag>
    <HkTag variant="info" v-slots={{ icon: () => <HkIcon name="Info" size={16} /> }}>
      Info
    </HkTag>
  </div>
);
```
## Закрываемость

`closable` добавляет кнопку закрытия, которая по нажатию порождает `close` и сама больше ничего не делает — чип не убирает себя со страницы, поэтому списком владеет хост и убирает запись. `closeLabel` становится `aria-label` этой кнопки; оставленный незаданным, он сохраняет разметку до свойства байт в байт, что важно, потому что иначе кнопка безымянна.

Образец ниже держит собственный список, чтобы удаление было видно: нажатие × убирает тег, а теги возвращаются перезагрузкой образца.

```hikari tsx
import { ref } from "vue";
import { HkTag } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => {
  const topics = ref(["design", "widgets", "release"]);
  return (
    <div style={row}>
      {topics.value.map((topic) => (
        <HkTag
          key={topic}
          variant="primary"
          closable
          closeLabel={`Remove ${topic}`}
          onClose={() => {
            topics.value = topics.value.filter((entry) => entry !== topic);
          }}
        >
          {topic}
        </HkTag>
      ))}
      <HkTag closable={false}>{topics.value.length} left</HkTag>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `variant` | `String as PropType<TagVariant>` | `"default"` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `closable` | `Boolean` | `false` | — |
| `closeLabel` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `close` | — |

<!-- api:end -->
## Доступность

- Чип — `<span>` без роли: он не фокусируется и ничего не добавляет к порядку Tab. Достижима только кнопка закрытия, и это кнопка-значок, поэтому она берёт фокус как остальной хром.
- У кнопки закрытия нет видимого текста, поэтому её имя должно прийти из `closeLabel`. Без него кнопка объявляется безымянной кнопкой; пользователь скринридера не отличит «Remove release» от «Remove widgets».
- Не кладите в тег интерактивное содержимое, кроме кнопки закрытия: вложенная ссылка или кнопка внутри неинтерактивного чипа читается как заблудший элемент управления.
- Текст — это подпись; тон никогда не сообщение, поэтому держите смысл в словах.

## Связанные компоненты

- [Tag (legacy)](./tag-legacy.md) — одноимённая поверхность миграции в Rust, которая не является зеркалом этого чипа.
- [Badge](./badge.md) — статическая подпись, кодированная тоном, без кнопки закрытия.
- [HkTagInput](./tag-input.md) — поле, превращающее список тегов в значение-массив.
- [HkCornerBadge](./corner-badge.md) — метка, привязанная к углу другого элемента.
