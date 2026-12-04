---
title: Quote Цитата
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote Цитата

`HkQuote` — информационный блок в стиле Markdown-цитаты: вертикальная акцентная полоса на встроенном начале в цвете тона, сообщение, набранное рядом как цитируемая проза, и необязательная строка действий под прозой. Это домашняя грамматика для поверхности, которой есть что сказать, а не что показать, и она намеренно не имеет оформления карточки — ни значка, ни фона, ни радиуса, ни тени. Визуал — это *сама полоса*.

- Для отрывка связной прозы, который не является сообщением, набирай его напрямую; цитата — это утверждение с тоном, а не типографический вариант.
- Клавиша в прозе — это [HkKbd](./kbd.md), а встроенный знак направления — глиф стиля [Arrow](./arrow.md) — ни то, ни другое не цитата.
- Цитата не является карточкой пустого состояния: она не несёт ни иллюстрации, ни заливки. Когда сообщению нужно заполнить тело, передай `fit="fill"` и позволь блоку центрироваться в хосте, а не обзаводиться оформлением.

## Импорт

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` не держит собственного состояния: `title` — ведущая строка, `description` — следующая за ней проза, слот по умолчанию добавляет дальнейшее содержимое тела, а слот `action` — тихая строка кнопок. По умолчанию это регион `role="note"`, а необъявленные тобой свойства — `role`, `class`, `aria-*` — пробрасываются на корневой элемент.

## Заголовок и описание

`title` — это само цитируемое утверждение — жирное, основными «чернилами», по строке на абзац. `description` — приглушённое, меньшее продолжение, которое говорит, что это значит или куда идти дальше. Каждое отрисовывается только когда оно непустое, поэтому цитата в одну строку — это `title` без описания, и ни один текст не оставляет позади пустой строки.

Слот по умолчанию стоит под обоими, в той же колонке тела, для ссылки, короткого списка или увеличенного рисунка, которые два свойства выразить не могут.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## Тона

`tone` выбирает цвет полосы и ничего больше: `primary` (по умолчанию), `neutral`, `danger`, `warning` и `success` каждый отображается на один домашний токен цвета, а текст сохраняет стандартные основные и вторичные слоты в каждом тоне. Поэтому тон — это утверждение о весе сообщения, а не редизайн.

Для сообщения об ошибке собственная роль компонента по умолчанию `note` — пассивный регион, а не объявление; `role` не является объявленным свойством, поэтому место вызова, которому нужно, чтобы сообщение читалось по мере появления, передаёт `role="alert"` как атрибут, и проброс Vue перевешивает отрисованное значение по умолчанию. В TSX у этого атрибута нет типа: `vue-tsc` отвергает `<HkQuote role="alert" …>` с TS2322, поэтому хост Vue, которому нужно объявление, отрисовывает компонент через `h(HkQuote, { …, role: "alert" })` или через обёртку-шаблон.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## Вписывание и действия

`fit` решает, что делает внешняя коробка, никогда — как выглядит блок: `fill` (по умолчанию) заставляет коробку занять всю ширину и высоту хоста и центрирует блок цитаты внутри неё, что и есть случай «пустое тело панели»; `page` держит блок на собственной строке, ограниченным удобной мерой на широких экранах и центрированным по горизонтали, для отдельной заметки в колонке содержимого.

Слот `action` отрисовывает переносящуюся строку тихих кнопок под прозой — «Edit panel» и «Retry» — и является соседом тела, поэтому сохраняет собственные отступы отметки, а не более плотный зазор внутри тела.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## Доступность

- Корень — регион `role="note"`, поэтому цитата достижима как врезка, а не как текст тела; `note` не является live-регионом, поэтому сообщению, которое должно прервать, нужен `role="alert"`, переданный в месте вызова (см. Тона — у атрибута нет типа в TSX).
- Акцентная полоса — декорация, и каждый тон сохраняет стандартные «чернила» текста, поэтому цвет никогда не является единственным носителем сообщения — говори вес в `title`.
- Полоса читается в направлении письма (`border-inline-start`), поэтому цитата следует за окружающим `dir` вместо привязки к левому краю.
- `fit` меняет только макет: никакой фокусируемый элемент не добавляется, и цитата без слота `action` не имеет остановки в порядке Tab.
- Строка действий — собственная разметка вызывающего, поэтому имена, роли и кольцо фокуса её кнопок — дело самих кнопок; `HkQuote` лишь расставляет их.

## Связанные компоненты

- [HkKbd](./kbd.md) — атом клавиши-колпачка, для сочетания, названного внутри цитируемого сообщения.
- [Typography](./typography.md) — текстовый атом Rust, который набирает прозу, которую иначе несла бы цитата.
- [Comment](./comment.md) — блок комментария, для ветвящегося сообщения с автором и отметкой времени.
