---
title: ScrollPin Закреплённый элемент прокрутки
icon: pin
component:
  layer: layer2
  group: scroll-layout
  order: 20
  vue: HkScrollPin
---

# ScrollPin Закреплённый элемент прокрутки

`HkScrollPin` — закреплённое (sticky) содержимое с контрактом пустого пространства: слот едет по одному краю ближайшего помеченного хоста прокрутки и никогда не уезжает, а padding хоста путешествует вместе с ним, поэтому прикреплённая панель инструментов или заголовок шага сохраняют воздух, а не примыкают вплотную к заголовку выше. Это простая обёртка `position: sticky` — больше он ничего не рендерит, плюс контракт, который решает, откуда берётся пустое пространство.

- Для самого региона прокрутки используй [HkScrollContainer](./scroll-container.md); этот компонент — то, что ты кладёшь внутрь него.
- Чтобы вывесить пилюлю или док над прокручивающимся списком, это [HkScrollProgressDock](./scroll-progress-dock.md), а не pin.
- Для заголовка, который принадлежит карточке, а не региону прокрутки, правильное место — собственный слот заголовка карточки.

## Импорт

```tsx
import { HkScrollPin } from "@celestia-island/hikari";
```

Эта страница документирует только реализацию Vue: `packages/components/src` не поставляет pin прокрутки на Rust, поэтому все примеры ниже — TSX.

## Стороны

`side` — край хоста прокрутки, к которому крепить: `top` (по умолчанию), `bottom`, `left` или `right`. Вертикальный скроллер крепит верх и низ, горизонтальный — левую и правую стороны; сторона, противоречащая объявленной оси хоста, выдаёт предупреждение для разработки, а не ошибку рантайма, поэтому несовпадение остаётся видимым, пока код строится.

Pin должен находиться в потоке прокрутки хоста — не внутри предка с `position: absolute` или `position: fixed` и не за предком с `overflow: hidden` между ним и хостом, что сломало бы липкость. Наложение слоёв делается за тебя: pin всплывает над содержимым прокрутки, а хост может перенастроить слой через `--hk-scroll-pin-z` или свойство `z`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const top: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const bottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top">
      <div style={top}>Inbox</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom">
      <div style={bottom}>5 threads</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

## Стратегии

`strategy` решает, кто владеет пустым пространством, которое хост резервирует под содержимое:

- `auto` (по умолчанию) читает хост: хост, который сам рисует свои желоба (у него есть атрибут `data-pad-cover` и он объявляет соответствующее значение `--hk-scroll-pad-*`), разрешается в `offset`; любой другой хост разрешается в `bleed`.
- `offset` останавливается на объявленной хостом линии желоба и позволяет хосту нарисовать зону выше или ниже pin, поэтому прокрученное содержимое исчезает под пустым пространством, а не проступает сквозь щель.
- `bleed` впитывает padding хоста из потока в сам pin (padding плюс отрицательная маржа), поэтому собственный фон pin рисуется поверх зоны padding и пустое пространство путешествует вместе с прикреплённым содержимым. Это безопасно только для граничного pin — верхний bleed pin должен быть первым элементом содержимого прокрутки, а нижний bleed pin — последним, — потому что иначе отрицательная маржа наложилась бы на предыдущего соседа.
- `none` — простой закреплённый элемент вплотную к краю, для хоста без объявленного padding или потребителя, отказавшегося от контракта.

Разрешённая стратегия записывается на корень как `data-strategy`, чтобы у таблицы стилей был один переключатель, к которому привязаться. Разрешение выполняется один раз, при монтировании: pin, сменивший хост, должен быть перепривязан потребителем.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import { HkScrollPin } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "200px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const bar: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)" };
const barTop: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderBottom: "1px solid var(--hi-color-border)" };
const barBottom: CSSProperties = { padding: "8px", background: "var(--hi-color-surface)", borderTop: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };

export default () => (
  <HkScrollContainer style={box}>
    <HkScrollPin side="top" strategy="bleed">
      <div style={barTop}>Filters</div>
    </HkScrollPin>
    <div style={body}>
      <p>Line one.</p>
      <p>Line two.</p>
      <p>Line three.</p>
      <p>Line four.</p>
      <p>Line five.</p>
    </div>
    <HkScrollPin side="bottom" strategy="bleed">
      <div style={barBottom}>Summary</div>
    </HkScrollPin>
  </HkScrollContainer>
);
```

Оба pin выше стоят на границе содержимого прокрутки, и именно это делает `bleed` — стратегию, в которую разрешается `auto` на хосте, который не рисует собственного желоба, — законным для них. Панели инструментов посреди потока следует давать `strategy="none"`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `side` | `String as PropType<ScrollPinSide>` | `"top"` | — |
| `strategy` | `String as PropType<ScrollPinStrategy>` | `"auto"` | — |
| `z` | `Number` | `undefined` | — |

<!-- api:end -->

## Доступность

- Pin не добавляет ни роли, ни имени, ни точки табуляции: это обёртка. Всё, что в неё попадает, сохраняет собственную семантику, поэтому панель инструментов в pin остаётся панелью инструментов, а прикреплённое содержимое всё равно достижимо в порядке чтения.
- Закреплённое содержимое остаётся там, куда его ставит макет, поэтому порядок DOM — это порядок чтения: pin, который является первым потомком содержимого прокрутки, предшествует всему, над чем он всплывает, и в дереве доступности, и на экране.
- Прикреплённая строка, которая при закреплении закрывает содержимое, — только визуальный оверлей; под ней фактическое содержимое всё ещё есть в дереве, поэтому пользователь скринридера прочитает весь список, не прокручивая.
- Компонент предупреждает в разработке, когда хост не помечен или сторона противоречит оси хоста. Оба предупреждения указывают на реальный отказ удобства — pin без контракта пустого пространства примыкает вплотную, а горизонтальный pin на вертикальном скроллере никогда не закрепляется.
- Здесь ничего не держит слушателя, поэтому размонтирование не требует уборки, и pin не оставляет после себя состояния.

## Связанные компоненты

- [HkScrollContainer](./scroll-container.md) — помеченный хост прокрутки, внутри вьюпорта которого закрепляется этот pin.
- [HkScrollProgressDock](./scroll-progress-dock.md) — пилюля полосы строк, пристыкованная ко краю вьюпорта.
- [HkEdgeGlow](./edge-glow.md) — нарисованная краевая полоса, для содержимого, которое прячется, а не закрепляется.
- [HkCard](./card.md) — карточка, чей собственный заголовок — фиксированная строка над прокручиваемым телом.
