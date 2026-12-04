---
title: AmbientLayer Фоновый слой
icon: scan
component:
  layer: layer2
  group: popovers
  order: 150
  vue: HkAmbientLayer
  rust: AmbientLayer
---

# AmbientLayer Фоновый слой

`HkAmbientLayer` — общий хост для всегда видимых **аннотаций**, которые должны рисоваться поверх каждого попапа, включая подложку модального окна. Это самый маленький компонент в этой группе и самый строгий в отношении своей задачи: одна обёртка на весь вьюпорт, фиксированная полоса документа, события указателя по умолчанию выключены, а всё видимое — слот хоста.

- Прибегай к нему, когда что-то должно оставаться читаемым *при открытых окнах*: номер идентификации экрана над доской, метка записи, показания киоска. Это аннотация, а не взаимодействие.
- Не прибегай к нему для чего-либо кликабельного по умолчанию или для чего-либо, чем владеет окно. Интерактивное оформление, которое должно пережить диалог, — это [FloatingLayer](./floating-layer.md); меню или привязанная панель — это [Popover](./popover.md) или [SelectPanel](./select-panel.md).
- Компонент существует из-за конкретного дефекта (Vue, 2026-11-05): карточка идентификации экрана телепортировалась в `<body>` с вручную прописанным `z-index: 5000`, поэтому дерево модального окна её перекрывало, и карточка просвечивала сквозь затемнение как приглушённый фон. Выбор слоя — решение **библиотеки** — один корень HUD, одна полоса, — а не число, задаваемое каждым потребителем.

## Импорт

```tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AmbientLayer, AmbientLayerPointerEvents, AMBIENT_LAYER_DOCUMENT_Z,
                                   // ambient_layer_style, ambient_layer_landmark
use hikari_components::prelude::*; // AmbientLayerProps, VNode, Element, rsx!
```

Форма Rust — это `AmbientLayer(AmbientLayerProps { … })`. Его содержимое — `children: Element`, слот по умолчанию, и, в отличие от других слоёв в этой группе, события указателя здесь *типизированы*: `pointer_events: AmbientLayerPointerEvents` (`None` / `Auto`), что отображается на токен `data-pointer-events` листа.

## Полоса, выраженная числами

Оба рантайма поставляют одну и ту же полосу документа, и модуль Vue документирует её как таблицу (значения из `overlay/hudRoot.ts`):

| z-index | Поверхность |
| --- | --- |
| 90000 | `#hk-overlay-root` — каждый попап, включая подложку модального окна |
| 90050 | `#hk-hud-root` — фоновый HUD (этот слой) |
| 95000 | завеса ошибки |
| 96000 | перехват аварийного оповещения |
| 100001 | заголовок окна оболочки |
| 100002 | `#hk-top-root` — присоединения полосы заголовка |

Полоса — это пользовательское свойство (`--hk-z-hud`, значение по умолчанию `90050`), поэтому тематизированный лист шкалы может перемещать её, не трогая код компонента. `AMBIENT_LAYER_DOCUMENT_Z` — константа Rust, несущая ту же величину по умолчанию.

Vue телепортирует слой в `#hk-hud-root` и даёт обёртке только *.local* порядок — `style={{ zIndex: String(props.zIndex) }}`, по умолчанию `1`, — поскольку корень уже стоит на полосе документа. Именно поэтому корень HUD и существует: `#hk-overlay-root` — огороженный дом каждого *интерактивного* плавающего слоя, а HUD нечего делать в z-арифметике менеджера попапов.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "200px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Screen 12">
      <div>Screen 12</div>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:200px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Screen 12".to_string()),
            z_index: 1,
            children: rsx! {
                div { "Screen 12" }
            },
        }
    }
}
```

Обе карточки собирают одни и те же два элемента: `div.hk-ambient-layer[data-pointer-events="none"][role="region"][aria-label="Screen 12"]` с аннотацией внутри. Различается то, *откуда берётся полоса*. Карточка TSX пишет голый локальный порядок и полагается на `#hk-hud-root` для места 90050. Карточке Rust телепортироваться некуда — корня HUD у неё нет, — поэтому арифметику несёт сама обёртка: `z-index:calc(var(--hk-z-hud, 90050) + 0)` для места по умолчанию — то есть `band + z_index - 1`, так что `z_index: 1` — низ полосы, а большие числа укладываются ближе к пользователю.

> **Пробел Rust — нет корня HUD.** Нет ни `<Teleport>`, ни `#hk-hud-root`: слой рендерится на месте, а `position: fixed` из таблицы стилей плюс встроенный расчёт `z-index` ставят его на ту же полосу документа, которую занимает корень HUD Vue. Хосты обязаны держать его вне предков с трансформацией или `contain` — тот же дефект документируют [FloatingLayer](./floating-layer.md) и зеркала `Modal` / `Drawer`.

## События указателя: опция включает только дочерние элементы

Обёртка занимает весь вьюпорт. Поэтому она призрак: `pointer-events: none` по умолчанию, а `pointerEvents="auto"` возвращает события указателя **только дочерним элементам слота**. Включение их на самой обёртке проглотило бы каждый щелчок позади «интерактивного» HUD — исправление R2 S2 в библиотеке Vue. Держи след интерактивного HUD маленьким, чтобы он никогда не накрывал то, что аннотирует.

```hikari tsx
import { HkAmbientLayer } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stage: CSSProperties = {
  position: "relative",
  height: "220px",
  border: "1px solid #27272a",
  borderRadius: "8px",
  background: "#18181b",
  color: "#fafafa",
};

export default () => (
  <div style={stage}>
    <HkAmbientLayer label="Recording" pointerEvents="auto">
      <button type="button">Stop recording</button>
    </HkAmbientLayer>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "position:relative;height:220px;border:1px solid #27272a;border-radius:8px;background:#18181b;color:#fafafa",
        AmbientLayer {
            label: Some("Recording".to_string()),
            pointer_events: AmbientLayerPointerEvents::Auto,
            z_index: 2,
            children: rsx! {
                button { "type": "button", "Stop recording" }
            },
        }
    }
}
```

Карточка TSX — это чип-аннотация с настоящим глаголом — тот единственный случай, для которого опция и существует. Карточка Rust говорит то же самое типизированным перечислением: `data-pointer-events="auto"` на обёртке, чья собственная область попадания остаётся прозрачной, а кнопка внутри ловит нажатие. `z_index: 2` ставит его на шаг выше места первого примера — это единственный порядок, который этот компонент понимает — он никогда не сравнивается с окнами.

`[D]` **Пустая подпись несимметрична `aria_label` в других слоях.** Vue связывает `aria-label={props.label}` безусловно и добавляет `role="region"` только когда подпись непустая, поэтому `label: ""` и «подписи нет» различаются: пустая строка всё равно выдаёт `aria-label=""`. Зеркало Rust воспроизводит это в точности — `Option<String>` = `None` отбрасывает оба атрибута, `Some("")` выдаёт `aria-label=""` без роли — а `ambient_layer_landmark(label)` — экспортируемый предикат, решающий роль.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `pointerEvents` | <code>String as PropType&lt;"none" &#124; "auto"&gt;</code> | `"none"` | — |
| `zIndex` | `Number` | `1` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Свойства** — `AmbientLayer`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `pointer_events` | `AmbientLayerPointerEvents` | `AmbientLayerPointerEvents::None` | Whether the layer's CONTENT accepts pointer input (default `none`). |
| `z_index` | `i32` | `1` | Stacking order among ambient layers (Vue: `zIndex`, default 1). |
| `label` | `Option<String>` | `None` | Accessible name for the layer as a landmark (Vue: `ariaLabel`); an empty value drops `role` but still emits `aria-label=""` (Vue binds the attribute unconditionally). |
| `children` | `Element` | `(empty)` | The annotation widgets (Vue: the default slot). |

<!-- api:end -->

## Доступность

- `label` — это имя ориентира (landmark) слоя: непустое значение даёт `role="region"` **и** `aria-label`. Называй аннотацию, несущую информацию («Screen 12», «Recording»); чисто декоративный хост не должен нести подписи вовсе.
- **Не** объявляй повторно. Карточка внутри обычно несёт свою собственную роль статуса (карточка идентификации экрана — это `role="status"` на обеих сторонах), и эта обёртка добавляет вокруг неё ориентир; второй live-регион здесь даёт двойное объявление.
- При `pointerEvents="auto"` интерактивное содержимое фокусируемо, но обёртка, в которой оно сидит, всё ещё призрак размером со вьюпорт: держи число остановок табуляции внутри HUD равным одной-двум и никогда не вкладывай контейнер, который считает, что владеет клавиатурой.
- Аннотация, которая видна всегда, всегда находится и в дереве доступности. Всё, что достаточно длинно, чтобы читать по требованию, принадлежит поповеру, а не здесь.
- `[D]` Корень Vue — `#hk-hud-root` (`pointer-events: none`, `isolation: isolate`); у зеркала Rust корня нет, и оно ставит полосу на обёртку. Ни один корень намеренно не является `aria-hidden`: ревизия Vue от 2026-11-10 (#1206) убрала сплошь скрытый корень оверлея, потому что он прятал от вспомогательных технологий каждый попап. Правило, заменившее его, действует на обеих сторонах — декоративные *слои* помечают себя `aria-hidden`, общие *корни* — никогда.

## Связанные компоненты

- [FloatingLayer](./floating-layer.md) — другая всегда включённая полоса: оформление, прозрачное для указателя по построению, для инструментов страницы, а не для аннотаций.
- [Modal](./modal.md) — окно, чью подложку этот слой должен перерисовывать.
- `HkScreenIdentifyCard` / `ScreenIdentify` — карточка статуса, ради предотвращения дефекта которой (2026-11-05) этот слой и существует; она несёт объявление `role="status"`, которое эта обёртка намеренно не добавляет.
- [Popover](./popover.md) — для содержимого, принадлежащего триггеру и подлежащего закрытию.
