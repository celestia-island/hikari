---
title: CopyBadge Копируемый бейдж
icon: copy
component:
  layer: layer1
  group: data-display
  order: 160
  vue: HkCopyBadge
  rust: CopyBadge
---

# CopyBadge Копируемый бейдж

`HkCopyBadge` — домашний стандарт для интерактивных тегов: бейдж, который никогда не выделяет текст и копирует по клику, с подсказкой «Click to copy». Выделение текста отключено у любого бейджа; этот добавляет вторые половины контракта — подсказку при наведении и само копирование, идущее через общий путь «буфер обмена с тостом», чтобы каждый хост подтверждал одним и тем же локализованным тостом.

- Отрисованная подпись — это полезная нагрузка по умолчанию; передавай `value`, когда строка, достойная копирования, отличается от отображаемой (короткий отображаемый id, за которым стоит более длинный).
- Тег, который только подпись, — это [HkTag](./tag.md); индикатор статуса — [HkStatusPill](./status-pill.md). Копируемый бейдж — тот, что является *кнопкой*.
- `action` начисто подменяет поведение по клику (открыть панель, перейти к записи). Это честно, только когда подсказка перестаёт обещать копирование — передавай `tooltip` вместе с ним.

## Импорт

```tsx
import { HkCopyBadge } from "@celestia-island/hikari";
```

```rust
use hikari_components::theme::copy_badge::CopyBadge; // under `theme::copy_badge`, not at the crate root
use hikari_components::prelude::*;                   // rsx!, VNode, Callback, BadgeVariant, BadgeSize
```

Rust-импорт намеренно в длинной форме: `CopyBadge` объявлен в `theme/copy_badge.rs`, и корень крейта его не реэкспортирует — `theme/mod.rs` реэкспортирует элементы модуля, но собственный `pub use theme::{ … }` корня перечисляет только API темы, поэтому ни `use hikari_components::*`, ни `use hikari_components::theme::CopyBadge` не вносят компонент. Rust-форма не имеет состояния и не владеет буфером обмена: `on_copy` получает разрешённую полезную нагрузку, а запись и подтверждающий тост делает хост.

## Копирующая грань

Клик сначала останавливает всплытие — тег внутри выделяемой строки копирует, не выделяя строку, — а затем копирует. Путь с клавиатуры — Enter или Space: прокрутка предотвращается, событие не доходит до строки, затем та же активация. `value` сохраняет пробелы дословно; пустой `value` не копирует ничего, а без `value` полезной нагрузкой становится обрезанная по краям подпись.

Только TSX-фасад может показать взаимодействие вживую; щёлкни по бейджу ниже, и полезная нагрузка копируется через общий путь «буфер обмена с тостом».

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge value="build_7c3e91aa4f2b">build_7c3e</HkCopyBadge>
    <HkCopyBadge variant="primary">#release-055</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string() }
        CopyBadge {
            label: "build_7c3e".to_string(),
            value: Some("build_7c3e91aa4f2b".to_string()),
        }
        CopyBadge { label: "#release-055".to_string(), variant: BadgeVariant::Primary }
    }
}
```

Rust-фасад рендерит статические грани бейджа: снимок не может выполнить клик, поэтому путь копирования там — сток `on_copy`: хост подключает его и владеет записью в буфер обмена и тостом.

## Анатомия бейджа

`variant` и `size` — собственные токены `HkBadge` (`default` / `primary` / `success` / `error` / `warning` / `info` / `muted` и `sm` / `md`), поэтому пилюля совпадает с бейджем рядом. `mono` переключает подпись на моноширинный шрифт, `uppercase` переводит её в верхний регистр, `pill` (включён по умолчанию) полностью скругляет её, `dot` добавляет ведущую точку статуса — которая без подписи сворачивает бейдж до одной точки. `color`, `bgColor` и `borderColor` переопределяют тон через CSS-переменные бейджа.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkCopyBadge variant="success" size="sm">ready</HkCopyBadge>
    <HkCopyBadge variant="warning" dot>degraded</HkCopyBadge>
    <HkCopyBadge variant="info" mono>trace_4a91</HkCopyBadge>
    <HkCopyBadge variant="muted" uppercase pill={false}>edge-2</HkCopyBadge>
    <HkCopyBadge bgColor="#eef2ff" color="#3730a3">themed</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "ready".to_string(), variant: BadgeVariant::Success, size: BadgeSize::Sm }
        CopyBadge { label: "degraded".to_string(), variant: BadgeVariant::Warning, dot: true }
        CopyBadge { label: "trace_4a91".to_string(), variant: BadgeVariant::Info, mono: true }
        CopyBadge {
            label: "edge-2".to_string(),
            variant: BadgeVariant::Muted,
            uppercase: true,
            pill: false,
        }
        CopyBadge {
            label: "themed".to_string(),
            bg_color: Some("#eef2ff".to_string()),
            color: Some("#3730a3".to_string()),
        }
    }
}
```

## Отключённая грань и грань действия

`disabled` полностью убирает интерактивность: нет подсказки, нет курсора-указателя, нет семантики кнопки — рендерится простая инертная грань бейджа, а класс «только копирование» удаляется, чтобы правила курсора и фокуса из таблицы стилей тоже не применялись. `action` заменяет копирование колбэком и должен идти вместе со своим `tooltip`, иначе подсказка при наведении продолжит заявлять копирование.

```hikari tsx
import { HkCopyBadge } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" };
const open = () => window.alert("The host opens its own panel here.");

export default () => (
  <div style={row}>
    <HkCopyBadge disabled>acct_9f2c41</HkCopyBadge>
    <HkCopyBadge action={open} tooltip="Open the run panel">#run-4a91</HkCopyBadge>
  </div>
);
```

```hikari rust
use hikari_components::theme::copy_badge::CopyBadge;
rsx! {
    div { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap",
        CopyBadge { label: "acct_9f2c41".to_string(), disabled: true }
        CopyBadge {
            label: "#run-4a91".to_string(),
            action: Some(Callback::new(|_unit: ()| {})),
            tooltip: Some("Open the run panel".to_string()),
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
| `value` | `String` | `undefined` | — |
| `tooltip` | `String` | `undefined` | — |
| `action` | `Function as PropType<() => void>` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `variant` | `String as PropType<BadgeVariant>` | `"default"` | — |
| `dot` | `Boolean` | `false` | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md"&gt;</code> | `"md"` | — |
| `mono` | `Boolean` | `false` | — |
| `uppercase` | `Boolean` | `false` | — |
| `pill` | `Boolean` | `true` | — |
| `color` | `String` | `undefined` | — |
| `bgColor` | `String` | `undefined` | — |
| `borderColor` | `String` | `undefined` | — |

### Rust

**Свойства** — `CopyBadge`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `Option<String>` | `None` | What a click copies; `None` falls back to the rendered `label` (Vue: the badge root's `textContent`, trimmed). |
| `tooltip` | `Option<String>` | `None` | Tooltip override; `None` uses the localized "Click to copy". |
| `action` | `Option<Callback<()>>` | `None` | Swaps the click behavior outright (must come with a custom `tooltip` so the hint stops claiming copy — Vue warns otherwise). |
| `disabled` | `bool` | `false` | Render the inert badge face: no tooltip, no click, no cursor. |
| `variant` | `BadgeVariant` | `BadgeVariant::Default` | — |
| `dot` | `bool` | `false` | — |
| `size` | `BadgeSize` | `BadgeSize::Md` | — |
| `mono` | `bool` | `false` | — |
| `uppercase` | `bool` | `false` | — |
| `pill` | `bool` | `true` | — |
| `color` | `Option<String>` | `None` | — |
| `bg_color` | `Option<String>` | `None` | — |
| `border_color` | `Option<String>` | `None` | — |
| `label` | `String` | `""` | The rendered badge text (also the default copy payload base). |
| `class` | `String` | `""` | Host class merged onto the badge root (Vue: `attrs.class`). |
| `on_copy` | `Option<Callback<String>>` | `None` | Copy sink — receives the resolved payload (wasip2 has no clipboard; see the CLIPBOARD delta). |

<!-- api:end -->

## Доступность

- Тег — настоящая кнопка: `role="button"`, `tabindex="0"`, и Enter / Space оба вызывают preventDefault и stopPropagation перед активацией, поэтому тег внутри выделяемой строки никогда не выделяет и не прокручивает строку.
- Клик останавливает всплытие до того, как копирует; поэтому оборачивать тег в кликабельную карточку безопасно.
- Пока подсказка видима, её поповер связан с бейджем через `aria-describedby` в Vue, поэтому подсказка объявляется при фокусе; у `Tooltip` в Rust-зеркале эту связь вместо этого держит обёртка.
- Отключённая грань не сохраняет ни семантику кнопки, ни подсказку, поэтому она не объявляется как доступная для действия — состояние должно передаваться формулировкой.
- `.hk-badge` запрещает выделение текста на базовом уровне, поэтому копируемый бейдж никогда не может быть выделен наполовину перетаскиванием, начатым в окружающем тексте.

## Связанные компоненты

- [HkTag](./tag.md) — та же пилюля без контракта копирования, для фильтров и выделений, которые пользователь снимает.
- [HkStatusPill](./status-pill.md) — компактный индикатор состояния с точкой и словами.
- [HkShareBar](./share-bar.md) — строка пропорций; его Rust-зеркало принимает тот же шов `on_copy`.
- [Comment](./comment.md) — блок комментария, где копируемый дескриптор обычно стоит рядом с автором.
