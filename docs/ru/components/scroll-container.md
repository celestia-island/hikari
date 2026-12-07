---
title: Контейнер прокрутки
icon: scroll
component:
  layer: layer2
  group: scroll-layout
  order: 10
  vue: HkScrollContainer
---

# ScrollContainer Контейнер прокрутки

`HkScrollContainer` — хост прокрутки библиотеки: рамка, которая превращает свой слот по умолчанию в единственный регион прокрутки поверхности, заменяет нативную полосу прокрутки оверлейной обвязкой и ощущает живую геометрию прокрутки, чтобы всё, что хост вешает по краю, — затухание, свечение, док, сигнал «наверх» — могло на неё реагировать. Используй его везде, где содержимое вырастает из своей рамки, а окружающий макет не должен двигаться.

- Для карточки, тело которой прокручивается внутри собственной обвязки, используй [HkCard](./card.md) с `scrollable`; прокруткой там владеет карточка.
- Чтобы прикрепить панель инструментов или заголовок шага к краю, пока содержимое прокручивается под ним, положи его в [HkScrollPin](./scroll-pin.md) внутри этого контейнера, а не в абсолютно позиционированную обёртку.
- Чтобы назвать видимую полосу строк прокручивающегося списка, оберни содержимое в [HkScrollProgressDock](./scroll-progress-dock.md).
- Краевые затухания и свечения рисует [HkEdgeGlow](./edge-glow.md); этот контейнер монтирует его за тебя, пока включён `fade` или `overflowGlow`.

## Импорт

```tsx
import { HkScrollContainer } from "@celestia-island/hikari";
```

Эта страница документирует только реализацию Vue: `packages/components/src` не поставляет контейнер прокрутки на Rust, поэтому все примеры ниже — TSX.

## Ось, переполнение и затухание

`axis` выбирает направление прокрутки — `vertical` (по умолчанию), `horizontal` или `both`. Контейнер записывает ощущённое переполнение по каждой оси на свой корень как `data-h-overflow` / `data-v-overflow`, каждое одно из `none` / `start` / `end` / `both`, чтобы хост мог стилизовать краевой элемент в чистом CSS. Ощущение использует мёртвую зону в 1px, поэтому субпиксельный макет никогда не сообщает о переполнении.

`fade` маскирует вьюпорт с тех сторон, где содержимое всё ещё прячется. `fadeDistance` (по умолчанию 96) — скрытое расстояние в пикселях, на котором зажжённая полоса углубляется от жёсткого обреза до полной полосы, поэтому вытягивание полоски наращивает затухание в хвосте, а прокрутка назад его откатывает; `0` или отрицательное значение вырождается в бинарную форму, где любой зажжённый край сразу прыгает к полной полосе.

Контейнеру нужна ограниченная рамка от своего контекста — растяжение в сетке, max-height, flex-родитель, — иначе прокручивать нечего.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "360px" };
const box: CSSProperties = { maxHeight: "140px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const strip: CSSProperties = { display: "flex", gap: "8px", padding: "8px", width: "900px" };

export default () => (
  <div style={column}>
    <HkScrollContainer fade style={box}>
      <div style={body}>
        <p>Line one.</p>
        <p>Line two.</p>
        <p>Line three.</p>
        <p>Line four.</p>
        <p>Line five.</p>
      </div>
    </HkScrollContainer>
    <HkScrollContainer axis="horizontal" fade style={box}>
      <div style={strip}>
        <span>One</span>
        <span>Two</span>
        <span>Three</span>
        <span>Four</span>
        <span>Five</span>
        <span>Six</span>
      </div>
    </HkScrollContainer>
  </div>
);
```

Горизонтальный пример — тот случай, для которого существуют оверлейная полоса прокрутки и затухания по inline-оси: полоска шире своей рамки. `align="center"` там тоже допустим и центрирует подходящее содержимое, тогда как переполняющееся содержимое откатывается к inline-началу — безопасное центрирование, которого не может дать `justify-content: center`, потому что оно обрезает вместо прокрутки.

## Доки, подсказки о выделении и свечение переполнения

Включения на основе ощущения три. `overflowGlow` подсвечивает физические края, которые всё ещё прячут содержимое, и «дышит» — для поверхностей, убравших нативную полосу и всё равно обязанных сказать «есть ещё»; `selectionHint` подсвечивает верхний или нижний край, когда потомок, совпадающий с `selectionSelector` (по умолчанию `aria-current`, `aria-selected="true"` или `.is-active`), лежит вне видимой полосы. Оба монтируют общий painter [HkEdgeGlow](./edge-glow.md) как непрокручиваемого потомка корня — поэтому полоса никогда не уезжает вместе с содержимым.

Слоты `dockTop` / `dockBottom` держат док, который остаётся прикреплённым, пока содержимое прокручивается: в режиме `dockMode="pin"` по умолчанию док — непрокручиваемый flex-сосед вьюпорта, поэтому вьюпорт уменьшается на его высоту, а остаток высоты окна виден под коротким содержимым. `dockMode="ride"` напротив монтирует нижний док в потоке, после содержимого, за блочным распорком ровно измеренной высоты дока — короткое содержимое тянется прямо под доком, длинное получает тот же воздух в конце прокрутки. Ride игнорируется при `axis="horizontal"` и документирован как неподдерживаемый вместе с `autoFollow`.

```hikari tsx
import { HkScrollContainer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const box: CSSProperties = { maxHeight: "180px", maxWidth: "360px", border: "1px solid var(--hi-color-border)" };
const body: CSSProperties = { height: "320px", padding: "8px" };
const dock: CSSProperties = { padding: "8px", borderTop: "1px solid var(--hi-color-border)" };

export default () => (
  <HkScrollContainer
    style={box}
    overflowGlow
    v-slots={{
      dockBottom: () => <div style={dock}>12 rows · pinned dock</div>,
      default: () => (
        <div style={body}>
          <p>Line one.</p>
          <p>Line two.</p>
          <p>Line three.</p>
          <p>Line four.</p>
          <p>Line five.</p>
        </div>
      ),
    }}
  />
);
```

Прикреплённый док — это flex-сосед: рамка, которую ты даёшь контейнеру, — вся поверхность, док забирает из неё свою высоту, а содержимое прокручивается в оставшемся. `dockFade` включён по умолчанию и применяется к прикреплённому доку: нижний край растворяется под ним посреди прокрутки, а затем полоса уходит, как только последняя строка прижимается, поэтому припаркованный список не остаётся навсегда затенённым.

## Клавиатура, именование и экспонируемое API

`keyboardScroll` (включён по умолчанию) делает вьюпорт фокусируемым через `tabindex="0"` и обрабатывает стрелки, PageUp / PageDown, Home и End — но только пока фокус держит сам вьюпорт, поэтому внутреннее поле ввода или кнопка сохраняют свои клавиши. Зажатый модификатор прерывает обработку, поэтому IME и масштабирование браузера не затрагиваются. `scrollRole` и `scrollLabel` называют вьюпорт; используй не-живую роль вроде `region` для потокового содержимого, потому что `log` и `feed` объявляют каждую добавленную строку.

Компонент экспонирует императивную поверхность: `scrollTo`, `scrollToElement`, `scrollToEnd`, `scrollToStart`, `getScrollElement`, `getScrollTop`, `refresh`, `getOverflow`, `isNearEnd`, `recheck` и ref `backTopVisible`. `approachEnd` вместе с `approachDistance` испускают `approachEnd`, когда вьюпорт приближается к своему вертикальному концу на порог — крючок бесконечной загрузки. Оба — интерактивные возможности, поэтому неподвижного примера здесь у них нет.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `as` | `String` | `"div"` | — |
| `axis` | `String as PropType<ScrollAxis>` | `"vertical"` | — |
| `mode` | `String as PropType<ScrollMode>` | `"traditional"` | — |
| `scrollbar` | `Boolean` | `true` | — |
| `markers` | `Array as PropType<OverlayScrollbarMarker[]>` | `() => []` | — |
| `markersWidth` | `Number` | `undefined` | — |
| `mapSegments` | `Array as PropType<OverlayScrollMapSegment[]>` | `undefined` | — |
| `autoFollow` | `Boolean` | `false` | — |
| `keyboardScroll` | `Boolean` | `true` | — |
| `scrollRole` | `String` | `undefined` | — |
| `scopeRole` | `String as PropType<ScrollRole>` | `undefined` | — |
| `scrollLabel` | `String` | `undefined` | — |
| `overscanScreens` | `Number` | `1` | — |
| `align` | `String as PropType<ScrollAlign>` | `"start"` | — |
| `anchor` | <code>String as PropType&lt;"start" &#124; "end"&gt;</code> | `"start"` | — |
| `fade` | `Boolean` | `false` | — |
| `fadeDistance` | `Number` | `96` | — |
| `overflowGlow` | `Boolean` | `false` | — |
| `followAffordance` | `Boolean` | `false` | — |
| `approachEnd` | `Boolean` | `false` | — |
| `approachDistance` | `Number` | `160` | — |
| `dockFade` | `Boolean` | `true` | — |
| `dockTailClearance` | `Boolean` | `false` | — |
| `dockMode` | <code>String as PropType&lt;"pin" &#124; "ride"&gt;</code> | `"pin"` | — |
| `backTopShow` | `Number` | `undefined` | — |
| `backTopHide` | `Number` | `undefined` | — |
| `selectionHint` | `Boolean` | `false` | — |
| `selectionSelector` | `String` | `'[aria-current]:not([aria-current="false"]), [aria-selected="true"], .is-active'` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `approachEnd` | — |
| `update:backTopVisible` | `boolean` |

<!-- api:end -->

## Доступность

- Вьюпорт фокусируем по умолчанию (`keyboardScroll`), и именно это вообще позволяет клавиатурному пользователю добраться до региона прокрутки; выключение меняет соответствие требованиям на одну точку табуляции меньше.
- `scrollRole` и `scrollLabel` — aria-поверхность вьюпорта. Прокручиваемый регион без обоих безымянен: дай региону прокрутки с отдельным содержимым `scrollRole="region"` и `scrollLabel`, чтобы он появился в списке ориентиров скринридера.
- Предпочитай не-живую роль для содержимого, которое продолжает расти. `log` и `feed` несут неявную живую семантику и читались бы вслух по каждой добавленной строке по мере поступления.
- Home и End перескакивают в начало и конец вьюпорта, не меняя фокус, поэтому позиция прокрутки может меняться, пока фокус клавиатуры стоит на месте.
- Оверлейная полоса прокрутки — обвязка; прокрутка региона по-прежнему собственная браузера, поэтому клавиатурный пользователь или пользователь скринридера никогда не блокируется нарисованной полосой.

## Связанные компоненты

- [HkScrollPin](./scroll-pin.md) — закреплённое (sticky) содержимое внутри вьюпорта этого контейнера, с контрактом пустого пространства.
- [HkScrollProgressDock](./scroll-progress-dock.md) — пилюля, называющая видимую полосу строк списка внутри вьюпорта.
- [HkEdgeGlow](./edge-glow.md) — общий painter краёв, который этот контейнер монтирует для `fade` и `overflowGlow`.
- [HkCard](./card.md) — меньшая поверхность, которая прокручивает собственное тело.
