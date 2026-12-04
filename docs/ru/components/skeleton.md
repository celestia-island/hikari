---
title: Skeleton Скелетон
icon: bone
component:
  layer: layer1
  group: feedback
  order: 60
  vue: HkSkeleton
  rust: Skeleton
---

# Skeleton Скелетон

`HkSkeleton` — мерцающий блок-плейсхолдер: скруглённая полоса нужного размера, стоящая там, где будет содержимое, чтобы вёрстка сохраняла форму, а не прыгала, когда придут данные.

- Целая стопка строк с одним шагом промежутка между ними — [HkSkeletonList](./skeleton-list.md), только для Vue, складывающий этот атом.
- Безымянное ожидание — сохранение, вход, переход — это [HkSpinner](./spinner.md); скелетон осмыслен, только когда форма ответа уже известна.
- Как только загрузка завершается ничем, плейсхолдер заменяется [HkEmptyState](./empty-state.md), а не пустым регионом.

## Импорт

```tsx
import { HkSkeleton, type SkeletonTone } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // Skeleton, SkeletonTone
use hikari_components::prelude::*; // rsx!, VNode
```
## Ширина, высота и радиус

`width` и `height` — CSS-длины, поэтому строка текста на карточке шириной `100%` и высотой `16px`, а типичный аватар — квадрат с круговым радиусом. `radius` задаёт обработку углов — передайте `"50%"` для круга или любой токен, который знает таблица стилей. `animated` (включён по умолчанию) прогоняет мерцающую развёртку; выключение даёт застывший блок, что и есть более спокойный выбор для региона, который часто перезагружается.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="20px" />
    <HkSkeleton width="60%" height="16px" />
    <HkSkeleton width="40px" height="40px" radius="50%" />
    <HkSkeleton height="16px" animated={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        Skeleton { height: "20px".to_string() }
        Skeleton { width: "60%".to_string(), height: "16px".to_string() }
        Skeleton { width: "40px".to_string(), height: "40px".to_string(), radius: "50%".to_string() }
        Skeleton { height: "16px".to_string(), animated: false }
    }
}
```
## Тон

`tone` выбирает «чернила» блока: `primary` (по умолчанию) или `muted`, более тихий серый, используемый, когда плейсхолдер сидит на уже тонированной поверхности. Оба тона мерцают; меняется только цвет покоя.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = {
  display: "grid",
  gap: "12px",
  padding: "16px",
  border: "1px solid #e4e4e7",
  borderRadius: "8px",
  background: "#fafafa",
};

export default () => (
  <div style={card}>
    <HkSkeleton height="16px" tone="muted" />
    <HkSkeleton height="16px" tone="muted" width="80%" />
    <HkSkeleton height="16px" width="50%" />
  </div>
);
```

```hikari rust
rsx! {
    div {
        style: "display:grid;gap:12px;padding:16px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa",
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted }
        Skeleton { height: "16px".to_string(), tone: SkeletonTone::Muted, width: "80%".to_string() }
        Skeleton { height: "16px".to_string(), width: "50%".to_string() }
    }
}
```
## Строки в зеркале Rust

Зеркало Rust хранит одно дополнительное удобство, которого нет во Vue: `rows` рендерит N сложенных строк внутри собственного контейнера списка таблицы стилей, каждая строка во всю ширину, кроме последней, берущей 60%, чтобы блок читался как текст, а не как сплошная полоса. `rows` из одной (или ни одной) — ровно vue-шный атом — см. заметку об API ниже и предпочитайте [HkSkeletonList](./skeleton-list.md) на стороне Vue.

```hikari tsx
import { HkSkeleton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkSkeleton height="16px" />
    <HkSkeleton height="16px" />
    <HkSkeleton width="60%" height="16px" />
  </div>
);
```

```hikari rust
rsx! {
    Skeleton { rows: Some(3), height: "16px".to_string() }
}
```
## Доступность

- Каждый блок `aria-hidden`: плейсхолдер — декорация, и скринридер не должен объявлять стопку пустых div.
- Объявляйте ожидание на контейнере — `aria-busy="true"` на регионе, который грузится, снимаемое по приходу данных.
- Мерцание — анимация таблицы стилей; свойства остановить его для экземпляра сверх `animated={false}` нет. Предлагайте этот застывший вариант там, где движение мешало бы.
- Задавайте размеры блоков по метрикам настоящего содержимого; плейсхолдер, меняющий вёрстку при загрузке, хуже, чем отсутствие плейсхолдера.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `width` | `String` | `"100%"` | — |
| `height` | `String` | `"16px"` | — |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)"` | — |
| `animated` | `Boolean` | `true` | — |
| `tone` | `String as PropType<SkeletonTone>` | `"primary"` | — |

### Rust

**Свойства** — `Skeleton`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `width` | `String` | `"100%".to_string()` | Vue default `"100%"`. |
| `height` | `String` | `"16px".to_string()` | Vue default `"16px"`. |
| `radius` | `String` | `"var(--hk-radius-sm, 4px)".to_string()` | Vue default `"var(--hk-radius-sm, 4px)"`. |
| `animated` | `bool` | `true` | Shimmer sweep (`data-animated`; Vue default true, `false` omits the attribute entirely). |
| `tone` | `SkeletonTone` | `SkeletonTone::Primary` | Vue default `"primary"`. |
| `rows` | `Option<u32>` | `None` | Mirror-only rows convenience — `None` is the Vue atom (see the header delta). |

<!-- api:end -->
## Связанные компоненты

- [HkSkeletonList](./skeleton-list.md) — стопка этих блоков с одним промежутком и одним тоном.
- [HkSpinner](./spinner.md) — индикатор занятости для ожидания без известной формы.
- [HkEmptyState](./empty-state.md) — панель для завершённой загрузки, в которой ничего нет.
- [HkProgressBar](./progress-bar.md) — измеримое ожидание, показанное дорожкой.
