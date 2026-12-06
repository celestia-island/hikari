---
title: Фон обоев
icon: wallpaper
component:
  layer: layer3
  group: window-desktop
  order: 370
  vue: HkWallpaperBackdrop
  rust: WallpaperBackdrop
---

# WallpaperBackdrop Фон обоев

`HkWallpaperBackdrop` — это **покрывающая страницу поверхность** стека обоев: один фиксированный слой размером с вьюпорт с `z-index: -1` и одним художественным слоем внутри — `<img>`, `<video>` или `<canvas>`, — который выбирается состоянием обоев. Он рассчитан на регистрацию у `HkThemeDecor` в слоте `backdrop`, и именно так хост получает тематические обои, не встраивая компонент в каждую раскладку.

- **Корень — это сплошной пол**: он закрашивается `rgb(var(--color-background))`, что всегда и означало «сплошной» — виден фон страницы, а не цвет обоев. Режимы изображения, видео и конвейера монтируют свой слой поверх него.
- Всё глобальное для страницы остаётся за хостом: `body { background-image }`, затемняющая вуаль страницы и `html[data-wallpaper-art]` этим компонентом не пишутся. Вместо этого он выставляет `data-hk-wallpaper-art="true"` на своём собственном корне, и хост привязывает к этому свою вуаль.
- Декоративный виджет темы с другой задачей — это [ThemeDecor](./theme-decor.md); брендированное состояние на всю страницу — это [Splash](./splash.md).

## Импорт

```tsx
import {
  HkWallpaperBackdrop,
  HkThemeDecor,
  registerThemeDecor,
  type HkWallpaperBackdropMode,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;
use hikari_components::prelude::*; // WallpaperBackdropProps, rsx!, VNode
use hikari_components::theme::{WallpaperBackdrop, WallpaperSourceKind};
```

В Rust `WallpaperBackdrop` живёт в **`theme::`**, поэтому голого имени нет в глобе крейта. Против этого дерева компилировались четыре написания:

| Написание | Результат |
| --- | --- |
| `rsx! { WallpaperBackdrop { … } }` только с глобами крейта/прелюдии | **не компилируется** — `E0425: cannot find function, tuple struct or tuple variant \`WallpaperBackdrop\` in this scope` (а `E0433` для `WallpaperSourceKind`) |
| `rsx! { theme::WallpaperBackdrop { … } }` | **не компилируется** — `error: unexpected token` |
| `use hikari_components::theme::WallpaperBackdrop;`, затем голый тег | **компилируется** |
| `use hikari_components::theme::wallpaper_backdrop::{WallpaperBackdrop, WallpaperSourceKind};`, затем голый тег | **компилируется** |

Структуры `*Props` для зеркал темы находятся в прелюдии, поэтому именованный импорт должен покрыть только функцию и перечисления, которые она принимает.

## Лестница режимов и как она деградирует

Vue-форма выводит всё из `useWallpaper()`; Rust-форма **управляемая** — те же решения приходят как свойства, поэтому лестница чистая и тестируемая без DOM. Запрошенный режим по порядку:

1. `isSolid` → **сплошной**.
2. конвейер **и** идентификатор пресета → **pipeline**.
3. видео **и** непустой URL медиа → **video**.
4. любой непустой URL медиа → **image**.
5. иначе → **сплошной**.

### Единственный отказ

Затем к эффективному режиму применяется единственный отказ: запрос **pipeline** деградирует до **solid** при уменьшенном движении или после неудачного подключения — никогда до "пустого холста". На стороне Vue уменьшенное движение — это собственная подписка компонента через `useMediaQuery` (и именно отказ от подключения фактически останавливает цикл `onFrame`); на стороне Rust оба условия — это свойства (`reduce_motion`, `pipeline_stood_down`).

Когда режим установлен, корень по-прежнему закрашивает сплошной пол, а атрибут-переключатель `data-hk-wallpaper-art` равен `"true"` для всего, кроме solid, — и именно к нему привязывается вуаль страницы хоста.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

const filler = { width: "320px", height: "180px" } as const;

export default () => (
  <div style={{ display: "grid", gap: "16px", width: "320px" }}>
    <div style={{ position: "relative", ...filler }}>
      <p style={{ margin: 0, fontSize: "12px" }}>Backdrop is a fixed layer, so this box only holds the label.</p>
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperEffect, WallpaperPosition,
    WallpaperPowerPreference, WallpaperScale, WallpaperSourceKind,
};

let display = WallpaperDisplaySettings {
    position: WallpaperPosition::Center,
    scale: WallpaperScale::Cover,
    effect: WallpaperEffect::Frosted,
    brightness: -8,
};
rsx! {
    div { style: "display:grid;gap:16px;width:480px",
        // Image: the renderer takes the img branch.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/island.webp".to_string()),
            display,
        }
        // Pipeline requested but stood down by the host: the solid floor
        // paints, and no canvas is left behind pretending to draw.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Pipeline,
            media_url: None,
            pipeline_preset: Some("aurora".to_string()),
            reduce_motion: false,
            pipeline_stood_down: true,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        // Solid: the root is the whole surface.
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
    }
}
```

Превью TSX-карточки выше намеренно пустое: Vue-корень имеет `position: fixed; inset: 0; z-index: -1`, поэтому внутри примера в документе он оказывается позади страницы, а не внутри рамки. Это контракт, а не ошибка рендеринга — см. "Монтирование" ниже.

## Настройки отображения, яркость и холст конвейера

`display` — это `{ position, scale, effect, brightness }`. `position` принимает `left` / `center` / `right` (`left center` и так далее в испускаемом стиле), `scale` — `cover` / `stretch` / `contain` (`stretch` превращается в `object-fit: fill`), `effect` — `none` / `frosted` / `acrylic`, а `brightness` — целое число, ограниченное диапазоном `[-50, 50]`. И слой медиа, и холст читают один построитель фильтра, поэтому вид совпадает во всех ветках.

Холст конвейера получает не только фильтр, но и преобразование, и обе строки — чистые порты — включая форматирование `toFixed` из JS — поэтому направления Vue и Rust дают побайтово идентичные строки стилей.

**[D]** Ветка конвейера в Rust рендерит **инертный холст**: рукопожатия `createSurface` нет, потому что подключение драйвера требует живой ссылки на холст и контекста WebGL2, которые слой рендеринга Rust не предоставляет. Хост подключает свой драйвер вне полосы и сообщает результат через `pipeline_stood_down`. `power_preference` передаётся вместе для собственного создания контекста хостом. На стороне Vue роль этого выполняет свойство `createSurface`, и отсутствие фабрики само по себе является отказом.

```hikari tsx
import { HkWallpaperBackdrop, HkThemeDecor, registerThemeDecor } from "@celestia-island/hikari";

// Registering on the wildcard theme is what a host does to get the shared
// wallpaper stack; hikari does NOT put this component on the built-in floor
// (the floor cannot be configured away, and a page-covering layer must be
// the host's own decision).
registerThemeDecor({ themeId: "*", slot: "backdrop", component: HkWallpaperBackdrop });

export default () => (
  <div style={{ display: "grid", gap: "12px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Registered on the backdrop slot. The resolved layer is fixed to the viewport.
    </p>
    <div style={{ minHeight: "40px", borderTop: "1px solid rgb(var(--color-text) / 10%)" }}>
      <HkThemeDecor slot="backdrop" />
    </div>
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};
use hikari_components::theme::theme_decor::{ThemeDecor, ThemeDecorRecord};

// The registry is the host's, on the Rust side: the same "*" / "backdrop"
// registration, as a record whose render builds the surface.
let registry = vec![ThemeDecorRecord {
    theme_id: "*".to_string(),
    slot: "backdrop".to_string(),
    builtin: false,
    declares_size: false,
    render: Callback::new(|_size: Option<String>| {
        rsx! {
            WallpaperBackdrop {
                kind: WallpaperSourceKind::Video,
                media_url: Some("/wallpapers/aurora.mp4".to_string()),
                pipeline_preset: None,
                reduce_motion: false,
                pipeline_stood_down: false,
                display: WallpaperDisplaySettings::default(),
                power_preference: WallpaperPowerPreference::LowPower,
            }
        }
    }),
}];
rsx! {
    div { style: "display:grid;gap:12px;width:360px",
        ThemeDecor {
            slot: "backdrop".to_string(),
            theme_id: "night".to_string(),
            registry,
            size: None,
        }
    }
}
```

## Монтирование и два экземпляра, которые может иметь хост

Vue-компонент рендерит каждый слой внутри **своего собственного корня** — без записей в `document.body`, без фиксированных глобальных идентификаторов, без очистки на уровне модуля, — поэтому два экземпляра — это две независимые поверхности. Это намеренное исправление потребительской реализации, которую он заменил, где две раскладки монтировали один и тот же рендерер и делили один набор глобальных идентификаторов и одну singleton-очистку конвейера.

Цена отказа от добавления в `body` в том, что хост должен разместить его там, где **ни один предок не создаёт содержащий блок для `position: fixed`**: любой `transform`, `filter` или `will-change` выше него тихо перепривязывает слой. Ставьте его на вершину дерева приложения.

```hikari tsx
import { HkWallpaperBackdrop } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px", width: "360px" }}>
    <p style={{ margin: 0, fontSize: "12px" }}>
      Two surfaces side by side: each instance owns its own root. Because the
      root is fixed with z-index -1, both render behind this example rather
      than in it.
    </p>
    <HkWallpaperBackdrop />
    <HkWallpaperBackdrop />
  </div>
);
```

```hikari rust
use hikari_components::theme::wallpaper_backdrop::{
    WallpaperBackdrop, WallpaperDisplaySettings, WallpaperPowerPreference, WallpaperSourceKind,
};

rsx! {
    div { style: "display:grid;gap:8px;width:360px",
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Solid,
            media_url: None,
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
        }
        WallpaperBackdrop {
            kind: WallpaperSourceKind::Image,
            media_url: Some("/wallpapers/paper.webp".to_string()),
            pipeline_preset: None,
            reduce_motion: false,
            pipeline_stood_down: false,
            display: WallpaperDisplaySettings::default(),
            power_preference: WallpaperPowerPreference::HighPerformance,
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
| `powerPreference` | `String as PropType<WebGLPowerPreference>` | `"high-performance"` | — |
| `createSurface` | <code>Function as PropType&lt;HkWallpaperSurfaceFactory &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Свойства** — `WallpaperBackdrop`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `kind` | `WallpaperSourceKind` | `WallpaperSourceKind::Solid` | What the wallpaper state's source is (Vue: `isSolid` / `isPipeline` / `isVideo` from `useWallpaper()`). |
| `media_url` | `Option<String>` | `None` | The active media url (Vue: `mediaUrl`); empty = no media. |
| `pipeline_preset` | `Option<String>` | `None` | The resolved pipeline preset id (Vue: `pipelinePreset`). |
| `reduce_motion` | `bool` | `false` | The reduced-motion verdict (Vue: its own `useMediaQuery` subscription — see the header delta). |
| `pipeline_stood_down` | `bool` | `false` | The pipeline branch could not start (no WebGL2 / no driver / driver declined — the host reports the failed attach). |
| `display` | `WallpaperDisplaySettings` | `Default::default()` | The active wallpaper's display settings (Vue: `displaySettings`). |
| `power_preference` | `WallpaperPowerPreference` | `WallpaperPowerPreference::HighPerformance` | WebGL context attribute for the pipeline canvas (Vue default `"high-performance"`; consumed by the host's driver attach). |

<!-- api:end -->

## Доступность

- Корень несёт `aria-hidden="true"` во всех режимах, на обеих сторонах, а слой `<img>` также поставляется с `alt=""`: фон — это украшение, и он никогда не объявляется.
- Ничто в фоне не фокусируемо и не управляемо, поэтому он не добавляет ни точек табуляции, ни целей указателя. Слой видео имеет `muted`, `autoplay`, `playsinline` и `disablepictureinpicture`, и именно это вообще позволяет браузеру автоматически его воспроизводить.
- Условие уменьшенного движения реально и должно соблюдаться хостом при записи свойств: хост на Rust, который оставляет `reduce_motion` на его значении по умолчанию `false` у пользователя с `prefers-reduced-motion`, создаёт анимированный слой, которого по контракту не должно существовать никогда.
- Поскольку слой находится позади страницы, повреждённый или не загрузившийся источник медиа невидим, а не выглядит сломанным: сплошной пол всегда есть как запасной вариант.

## Связанные компоненты

- [ThemeDecor](./theme-decor.md) — резолвер слотов, на который этот компонент и рассчитан регистрироваться, и единственное место, где тема решает, что такое фон.
