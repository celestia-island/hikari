---
title: QrCode QR-код
icon: qr-code
component:
  layer: layer1
  group: data-display
  order: 170
  vue: HkQrCode
  rust: QrCode
---

# QrCode QR-код

`HkQrCode` рендерит сканируемый QR-код из произвольной полезной нагрузки — типично URI `otpauth://` для подключения двухфакторной аутентификации. Код всегда — тёмные модули на белой карточке, независимо от темы приложения, поэтому остаётся сканируемым в тёмном режиме; пустая полезная нагрузка или нагрузка из одних пробелов не рендерит кода вовсе.

- Полезная нагрузка кодируется в байтовом режиме с автоопределением версии (1–40) и уровнем коррекции ошибок, который вы передадите, поэтому более длинная строка просто делает код плотнее.
- Одноразовый код, который вводит пользователь, — задача [HkOtpInput](./otp-input.md); QR-код нужен, чтобы передать секрет на другое устройство.
- Копируемая ссылка настройки — [HkCopyBadge](./copy-badge.md); QR-код — «отсканируй меня» для этой же строки.

## Импорт

```tsx
import { HkQrCode } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // QrCode, QrErrorCorrectionLevel
use hikari_components::prelude::*; // rsx!, VNode
```
Обе формы кодируют одну и ту же матрицу одним и тем же вендорным кодировщиком, поэтому код, отрисованный одной, побайтово идентичен в модулях коду, отрисованному другой. Форма Vue перекодирует в `watch`; форма Rust перекодирует на каждом рендере — тот же наблюдаемый контракт для хоста, передающего значение внутрь.

## Полезная нагрузка и размер

`value` — полезная нагрузка; `size` — отрисованный квадрат в пикселях CSS (по умолчанию 168), а `margin` — тихая зона в модулях (по умолчанию 2). Держите тихую зону не меньше двух модулей, если карточка не белая — сканерам нужна светлая рамка, чтобы найти код.

Блок Vue ниже рисует матрицу; блок Rust рендерит ту же полезную нагрузку сеткой SVG.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari" size={168} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" size={120} margin={4} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "otpauth://totp/hikari:ada@example.com?secret=JBSWY3DPEHPK3PXQ&issuer=hikari".to_string(),
            size: 168.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            size: 120.0,
            margin: 4.0,
        }
    }
}
```
## Коррекция ошибок

`level` обменивает плотность на стойкость: `L` (~7% восстановимого), `M` (по умолчанию, ~15%), `Q` (~25%) и `H` (~30%). Код, напечатанный на поверхности, которую поцарапают или сфотографируют под углом, хочет `Q` или `H`; чистому коду на экране достаточно `M`. Версию решает полезная нагрузка, поэтому более высокий уровень для той же строки делает тот же квадрат плотнее.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="L" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="M" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="Q" size={112} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" level="H" size={112} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::L,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::M,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::Q,
            size: 112.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            level: QrErrorCorrectionLevel::H,
            size: 112.0,
        }
    }
}
```
## «Чернила», инверсия и подпись

`colorDark` и `colorLight` красят модули; `inverse` меняет их местами для продвинутого использования на тёмной карточке — но светлый код на тёмном труднее поймать многим камерам телефонов, поэтому светлая карточка по умолчанию остаётся выбором с высоким контрастом. `label` рендерит подпись под кодом *и* становится его доступным именем; без подписи имя откатывается к локализованному «QR code».

Зеркало Rust выдаёт SVG вместо отрисовки холста (у него нет операции холста): та же сетка модулей, тот же класс `hk-qr-canvas`, та же карточка. Переполняющая полезная нагрузка рендерит светлую карточку без модулей в обеих формах.

```hikari tsx
import { HkQrCode } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Enrolment link" size={132} />
    <HkQrCode value="https://example.com/enrol?token=4f9a" label="Inverse" size={132} inverse />
    <HkQrCode value="  " label="Nothing to encode" size={132} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Enrolment link".to_string(),
            size: 132.0,
        }
        QrCode {
            value: "https://example.com/enrol?token=4f9a".to_string(),
            label: "Inverse".to_string(),
            size: 132.0,
            inverse: true,
        }
        QrCode {
            value: "  ".to_string(),
            label: "Nothing to encode".to_string(),
            size: 132.0,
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
| `value` | `String` | `""` | — |
| `size` | `Number` | `168` | — |
| `margin` | `Number` | `2` | — |
| `level` | `String as PropType<QrErrorCorrectionLevel>` | `"M"` | — |
| `colorDark` | `String` | `"#000000"` | — |
| `colorLight` | `String` | `"#ffffff"` | — |
| `inverse` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |
| `disabled` | `Boolean` | `false` | — |

### Rust

**Свойства** — `QrCode`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `value` | `String` | `""` | Payload to encode (Vue default `""`); whitespace-only renders nothing. |
| `size` | `f64` | `168.0` | Rendered square size in CSS px (Vue default 168). |
| `margin` | `f64` | `2.0` | Quiet-zone width in modules (Vue default 2). |
| `level` | `QrErrorCorrectionLevel` | `QrErrorCorrectionLevel::M` | Error-correction level (Vue default `"M"`). |
| `color_dark` | `String` | `"#000000".to_string()` | Dark module ink (Vue default `"#000000"`). |
| `color_light` | `String` | `"#ffffff".to_string()` | Light module ink (Vue default `"#ffffff"`). |
| `inverse` | `bool` | `false` | Swap dark/light (advanced use with a dark card; Vue default false). |
| `label` | `String` | `""` | Optional caption under the QR (also the accessible name when set). |
| `disabled` | `bool` | `false` | Declared in Vue and never read there — kept inert for prop parity (see the header delta). |

<!-- api:end -->
## Доступность

- Код — изображение с именем: `role="img"` плюс `aria-label`, который равен `label`, когда он задан, и локализованному «QR code» иначе. Голое имя «QR code» ничего не говорит пользователю скринридера о том, что сканируется, — передавайте `label` всякий раз, когда у полезной нагрузки есть человечески значимая цель.
- Подпись — видимый текст, а не замена имени: вспомогательные технологии читают имя, а зрячие пользователи читают подпись.
- Ничто в карточке не фокусируется, и ни одно событие не порождается; QR-код — статическая поверхность.
- Светлая карточка намеренна, а не декоративна: тёмный режим не должен перекрашивать модули, потому что код низкого контраста или инвертированный не сканируется. Проверяйте контраст собственных пар `colorDark` / `colorLight` перед выпуском.

## Связанные компоненты

- [HkCopyBadge](./copy-badge.md) — копируемая строковая версия того же токена подключения.
- [HkOtpInput](./otp-input.md) — поле одноразового кода, вторая половина двухфакторного потока.
- [Comment](./comment.md) — блок комментария, когда цель сканирования делят в ветке заметок.
