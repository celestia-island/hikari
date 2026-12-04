---
title: Spinner Спиннер
icon: loader
component:
  layer: layer1
  group: feedback
  order: 40
  vue: HkSpinner
  rust: Spinner
---

# Spinner Спиннер

`HkSpinner` — небольшой вращающийся индикатор занятости: пять именованных размеров или явный диаметр в пикселях, необязательная подпись рядом с кругом и режим центрирования, который превращает его в стандартный блок «этот регион загружается».

- Когда у ожидания есть измеримая доля, покажи её: [HkProgressBar](./progress-bar.md) или [HkProgressRing](./progress-ring.md) сообщает пользователю, сколько осталось, вместо того чтобы говорить только, что что-то идёт.
- Когда ожидание блокирует всю поверхность, а не один регион, [HkLoadingVeil](./loading-veil.md) рисует затемнённый неинтерактивный фон с собственным спиннером.
- Когда форма содержимого уже известна, [HkSkeleton](./skeleton.md) даёт заглушку этой формы вместо вращения.

## Импорт

```tsx
import { HkSpinner, type SpinnerSize } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Spinner, SpinnerSize, SpinnerTone
use hikari_components::prelude::*; // rsx!, VNode
```

## Размеры

Пять именованных ступеней — `xs`, `sm`, `md` (по умолчанию), `lg` и `xl`. Число читается как диаметр в пикселях и переопределяет именованный класс — удобно, чтобы совпасть с глифом в строке, — и число побеждает класс, потому что испускается только одно из двух.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner size="xs" />
    <HkSpinner size="sm" />
    <HkSpinner />
    <HkSpinner size="lg" />
    <HkSpinner size="xl" />
    <HkSpinner size={28} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { size: SpinnerSize::Xs }
        Spinner { size: SpinnerSize::Sm }
        Spinner {}
        Spinner { size: SpinnerSize::Lg }
        Spinner { size: SpinnerSize::Xl }
        Spinner { size_px: Some(28.0) }
    }
}
```

## Подпись и тон

`text` ставит короткую подпись рядом с кругом — глагол того, что происходит, уже локализованный вызывающим кодом. `tone="current"` рисует спиннер цветом `currentcolor`, что и нужно внутри залитой кнопки, цветного баннера или любой поверхности, чьим «чернилам» текста спиннер должен соответствовать; по умолчанию `primary` сохраняет основной цвет темы.

```hikari tsx
import { HkSpinner, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "20px", alignItems: "center" };

export default () => (
  <div style={row}>
    <HkSpinner text="Loading reports" />
    <HkSpinner size="sm" text="Syncing" tone="current" />
    <HkButton variant="primary" loading>
      Saving
    </HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:20px;align-items:center",
        Spinner { text: Some("Loading reports".to_string()) }
        Spinner { size: SpinnerSize::Sm, text: Some("Syncing".to_string()), tone: SpinnerTone::Current }
    }
}
```

## Центрирование в регионе

`center` переводит обёртку в общую раскладку состояния загрузки: столбцовый макет с минимальным полом высоты, чтобы список или панель, меняющие тело на спиннер, не схлопывались. `minHeight` переопределяет этот пол для тесных контейнеров — строка передаётся как есть, число читается в пикселях — и имеет значение только вместе с `center`.

```hikari tsx
import { HkSpinner } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkSpinner center text="Loading invoices" />
    <HkSpinner center minHeight="120px" text="Reloading the chart" />
    <HkSpinner center minHeight={64} size="sm" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        Spinner { center: true, text: Some("Loading invoices".to_string()) }
        Spinner { center: true, min_height: Some("120px".to_string()), text: Some("Reloading the chart".to_string()) }
        Spinner { center: true, min_height: Some("64px".to_string()), size: SpinnerSize::Sm }
    }
}
```

## Доступность

- Спиннер декоративен: сам круг не несёт ни текста, ни роли, ни подписи, поэтому он никогда не объявляет «busy» сам по себе.
- Назови работу рядом с ним — передай `text` или помести спиннер в контейнер, который уже объявлен как занятый регион, и ставь `aria-busy` на регион, пока идёт запрос.
- Дополни медленный спиннер подписью, которая говорит, что происходит, а не голой анимацией, потому что одно движение не передаёт причины.
- При предпочтении уменьшенного движения анимация — дело CSS-таблицы, а не вызывающего кода: не строй собственный второй спиннер, чтобы её контролировать.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `size` | <code>[String, Number] as PropType&lt;SpinnerSize &#124; number&gt;</code> | `"md"` | — |
| `text` | `String` | `undefined` | — |
| `center` | `Boolean` | `false` | — |
| `tone` | <code>String as PropType&lt;"primary" &#124; "current"&gt;</code> | `"primary"` | — |
| `minHeight` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | `undefined` | — |

### Rust

**Свойства** — `Spinner`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `size` | `SpinnerSize` | `SpinnerSize::Md` | Named size; emits the `hk-spinner-<size>` modifier class. |
| `size_px` | `Option<f64>` | `None` | Vue's numeric `size`: a px diameter override emitted as an inline `width`/`height` style (takes precedence over the named class). |
| `text` | `Option<String>` | `None` | Optional label rendered next to the circle (`hk-spinner-text`). |
| `center` | `bool` | `false` | Center the spinner on both axes inside its container (the shared loading-state placement contract: column layout, min-height floor). |
| `tone` | `SpinnerTone` | `SpinnerTone::Primary` | Ink: theme primary (default) or `currentcolor`. |
| `min_height` | `Option<String>` | `None` | The `--hk-loading-min-height` override; only meaningful with `center` (Vue: `minHeight`, string or px number). |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |

<!-- api:end -->

## Связанные компоненты

- [HkLoadingVeil](./loading-veil.md) — блокирующее ожидание на весь экран с собственным спиннером.
- [HkProgressBar](./progress-bar.md) — ожидание с известной долей.
- [HkProgressRing](./progress-ring.md) — та же доля в виде круговой дуги.
- [HkSkeleton](./skeleton.md) — заглушки форм для известного макета.
- [HkEmptyState](./empty-state.md) — панель, которую регион показывает, когда загрузка закончилась ничем.
- [Button](./button.md) — текстовая кнопка, несущая спиннер, пока она отправляет.
