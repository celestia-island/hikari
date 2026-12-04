---
title: HoverRevealAction Действие по наведению
icon: eye-closed
component:
  layer: layer1
  group: buttons
  order: 90
  vue: HkHoverRevealAction
  rust: HoverRevealAction
---

# HoverRevealAction Действие по наведению

`HkHoverRevealAction` держит второстепенные действия строки вне поля зрения, пока они не понадобятся: содержимое хоста сидит в слоте по умолчанию, как всегда, а слот-расширение — встроенный кластер кнопок со значками — выезжает рядом с ним, когда на строку наводят, её нажимают или она получает фокус. В покое ничто из расширения не видно и не кликабельно.

- Второй элемент управления, который отодвигает основной внутри одной поверхности кнопки, — это [HkSupplementInset](./supplement-inset.md); этот компонент накладывает своё расширение на то, что следует за хостом.
- Действия, которые видны всегда, — это обычные [HkIconButton](./icon-button.md).

## Импорт

```tsx
import { HkHoverRevealAction } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // HoverRevealAction, HoverRevealPlacement, …
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon
```

## Наведение раскрывает

Слот по умолчанию — это хост; слот `extension` — кластер, который появляется. Корневой элемент — `span`, пока `as` не назовёт другой тег. Наведи на строку — или перейди в неё табом — и два действия выезжают справа; убери указатель, и они уходят после короткой задержки. Форма Rust рендерит статичный кадр, поэтому примеры, показывающие расширение, используют `forceRevealed` ниже.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      v-slots={{
        default: () => <span>budget-2026.tsv · 24 KB</span>,
        extension: () => (
          <>
            <HkIconButton icon="Copy" size={24} aria-label="Copy name" />
            <HkIconButton icon="Pencil" size={24} aria-label="Rename" />
          </>
        ),
      }}
    />
  </div>
);
```

## Размещение

`placement` выбирает сторону, с которой выезжает расширение: `right` (по умолчанию), `left`, `top` или `bottom`. `forceRevealed` пришпиливает расширение: пока он задан, таймер скрытия не запускается, поэтому кластер остаётся, как только появился. Снимок Rust применяет его при рендере и показывает все четыре расширения открытыми; в превью Vue наведи на строку, чтобы увидеть её направление. В форме Vue слот `extension` также получает `{ revealed }`, если кластеру нужно знать, на экране ли он.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "48px", alignItems: "flex-start" };
const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
};
const placements = [
  { placement: "right", caption: "Expands to the right (the default)" },
  { placement: "left", caption: "Expands to the left" },
  { placement: "top", caption: "Expands upward" },
  { placement: "bottom", caption: "Expands downward" },
] as const;

export default () => (
  <div style={column}>
    {placements.map(({ placement, caption }) => (
      <div key={placement} style={row}>
        <HkHoverRevealAction
          placement={placement}
          forceRevealed
          v-slots={{
            default: () => <span>{caption}</span>,
            extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
          }}
        />
      </div>
    ))}
  </div>
);
```

```hikari rust
let edit = || rsx! {
    IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
};
rsx! {
    div { style: "display:flex;flex-direction:column;gap:48px;align-items:flex-start",
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                force_revealed: true,
                main: rsx! { span { "Expands to the right (the default)" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Left,
                force_revealed: true,
                main: rsx! { span { "Expands to the left" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Top,
                force_revealed: true,
                main: rsx! { span { "Expands upward" } },
                extension: Some(edit()),
            }
        }
        div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px",
            HoverRevealAction {
                placement: HoverRevealPlacement::Bottom,
                force_revealed: true,
                main: rsx! { span { "Expands downward" } },
                extension: Some(edit()),
            }
        }
    }
}
```

## Тайминг и касание

`hideDelay` — сколько расширение остаётся после ухода указателя (по умолчанию 140ms). На сенсорном устройстве наведения нет: при `touchRevealMode="tap"` любое касание раскрывает его, и оно задерживается на `touchHideDelay`; при `"longpress"` палец должен сначала задержаться на `longPressDelay`, поэтому случайные касания и свайпы никогда не мигают действиями.

```hikari tsx
import { HkHoverRevealAction, HkIconButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = {
  display: "flex",
  gap: "12px",
  alignItems: "center",
  padding: "8px 12px",
  border: "1px solid #e4e4e7",
  borderRadius: "6px",
  maxWidth: "420px",
};

export default () => (
  <div style={row}>
    <HkHoverRevealAction
      hideDelay={400}
      touchRevealMode="longpress"
      longPressDelay={600}
      forceRevealed
      v-slots={{
        default: () => <span>Press and hold on a touch screen</span>,
        extension: () => <HkIconButton icon="Pencil" size={24} aria-label="Edit" />,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:12px;align-items:center;padding:8px 12px;border:1px solid #e4e4e7;border-radius:6px;max-width:420px",
        HoverRevealAction {
            hide_delay: 400.0,
            touch_reveal_mode: HoverRevealTouchMode::LongPress,
            long_press_delay: 600.0,
            force_revealed: true,
            main: rsx! { span { "Press and hold on a touch screen" } },
            extension: Some(rsx! {
                IconButton { icon: Some(MdiIcon::Pencil), size: IconButtonSize::S24, aria_label: Some("Edit".to_string()) }
            }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `hideDelay` | `Number` | `140` | — |
| `touchHideDelay` | `Number` | `3000` | — |
| `touchRevealMode` | <code>String as PropType&lt;"tap" &#124; "longpress"&gt;</code> | `"tap"` | — |
| `longPressDelay` | `Number` | `500` | — |
| `as` | `String` | `"span"` | — |
| `placement` | `String as PropType<HoverRevealPlacement>` | `"right"` | — |
| `forceRevealed` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `revealChange` | `boolean` |

### Rust

**Свойства** — `HoverRevealAction`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `hide_delay` | `f64` | `140.0` | Mouse-leave hide delay in ms (Vue default 140). |
| `touch_hide_delay` | `f64` | `3000.0` | How long a touch-revealed extension lingers after the finger lifts (Vue default 3000). |
| `touch_reveal_mode` | `HoverRevealTouchMode` | `HoverRevealTouchMode::Tap` | When a touch reveals the extension (Vue default `tap`). |
| `long_press_delay` | `f64` | `500.0` | Rest duration before a `longpress` reveal fires (Vue default 500). |
| `as_tag` | `String` | `"span".to_string()` | The host tag (Vue prop `as`, default `"span"`). |
| `placement` | `HoverRevealPlacement` | `HoverRevealPlacement::Right` | Placement side of the extension (Vue default `right`). |
| `force_revealed` | `bool` | `false` | Pin the extension open (Vue default false). |
| `main` | `Element` | `(empty)` | The main slot. |
| `extension` | `Option<Element>` | `None` | The extension slot (the revealed action cluster). |
| `on_reveal_change` | `Option<EventHandler<bool>>` | `None` | Vue's `revealChange` emit. |

<!-- api:end -->

## Замечания

- `revealChange` сообщает о каждом переходе с новым состоянием — для хоста, которому нужно знать, когда кластер на экране.
- В форме Vue `forceRevealed` применяется, когда меняется, а не когда компонент с ним монтируется: строка, смонтированная пришпиленной, раскрывается первым наведением и остаётся открытой с тех пор.
- Rust-зеркало держит своё состояние на узле DOM, а не в свойствах, и привязывает только семейство мыши: ручки касаний читает хост, который сам управляет экспортированным автоматом касаний.
- Расширение `pointer-events: none`, пока не раскрыто, поэтому клик никогда не попадает на невидимое действие.

## Доступность

- Пользователи клавиатуры получают расширение через `:focus-within`: переход табом в хост раскрывает его до того, как фокус сдвинется внутрь.
- Не прячь единственный путь к действию за наведением: на сенсорном экране наведения нет, поэтому предложи те же действия ещё и в меню или оставь `touchRevealMode="tap"`.

## Связанные компоненты

- [HkIconButton](./icon-button.md) — обычное содержимое слота расширения.
- [HkSupplementInset](./supplement-inset.md) — дополнительный элемент управления внутри одной поверхности кнопки.
