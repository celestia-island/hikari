---
title: Значок
icon: sparkle
component:
  layer: layer1
  group: typography
  order: 10
  vue: HkIcon
  rust: HkIcon
---

# Icon Значок

`HkIcon` рисует один глиф из собственного реестра lucide библиотеки внутри `span.hk-icon`. Он существует, чтобы остальная дизайн-система могла запрашивать глиф **по имени** — строкой, которую хост может носить в данных, i18n или теме — без импорта компонента на каждый значок. Это примитив глифа: кнопки, чипы, теги, бейджи и пустые состояния все обращаются к нему, а не рисуют собственный `<svg>`.

- Глиф внутри области попадания формы кнопки — это [HkIconButton](./icon-button.md), а не значок с обработчиком клика.
- Глиф в небольшой оттенённой капсуле, читающейся как токен, — это [HkIconChip](./icon-chip.md).
- Брендовая метка — [Logo](./logo.md); у `HkIcon` нет брендовых ассетов.
- О глифе нельзя говорить словами сам по себе: ему всегда нужна подпись рядом, кнопка или явный `aria-label` на своём хосте.

## Импорт

```tsx
import { HkIcon } from "@celestia-island/hikari";
```

Имя Vue экспортируется и как `HkIcon`, и как короткий псевдоним `HIcon`; примеры используют `HkIcon`. Компонент рендерит `<span>`, оборачивающий компонент lucide, поэтому доступное имя декоративного глифа — ничья работа — см. [Доступность](#доступность).

## Размеры

`size` — закрытый набор из семи ступеней — `16`, `20` (по умолчанию), `24`, `32`, `40`, `48`, `64` — и каждая из них правило таблицы стилей (`hk-icon-16` … `hk-icon-64`), а не встроенная ширина. Глиф масштабируется вместе с блоком; сам рисунок использует `currentColor`, поэтому значок наследует «чернила» от окружающего текста, если `color` не говорит иначе.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={16} />
    <HkIcon name="Sparkles" size={20} />
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="Sparkles" size={32} />
    <HkIcon name="Sparkles" size={40} />
    <HkIcon name="Sparkles" size={48} />
    <HkIcon name="Sparkles" size={64} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S16) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S20) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S32) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S40) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S48) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S64) }
    }
}
```

## Цветовые тона

`color` называет один из семи тонов темы — `primary`, `secondary`, `accent`, `success`, `warning`, `danger`, `muted` — и добавляет `hk-icon-{tone}`, который читает цветовую переменную палитры. Оставь его незаданным, и глиф сохраняет `currentColor`: значение по умолчанию для глифа, который едет внутри текста или цветной кнопки.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const column: CSSProperties = { display: "grid", gap: "8px", justifyItems: "center" };

export default () => (
  <div style={row}>
    <div style={column}>
      <HkIcon name="CheckCircle2" size={24} color="success" />
      <HkIcon name="AlertCircle" size={24} color="warning" />
      <HkIcon name="AlertTriangle" size={24} color="danger" />
    </div>
    <div style={column}>
      <HkIcon name="Info" size={24} color="primary" />
      <HkIcon name="Star" size={24} color="accent" />
      <HkIcon name="Clock" size={24} color="muted" />
    </div>
    <div style={column}>
      <HkIcon name="Sparkles" size={24} />
      <HkIcon name="Settings" size={24} color="secondary" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        HkIcon { icon: MdiIcon::CheckboxMarkedCircle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Success) }
        HkIcon { icon: MdiIcon::Alert, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Warning) }
        HkIcon { icon: MdiIcon::AlertTriangle, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Danger) }
        HkIcon { icon: MdiIcon::Information, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Primary) }
        HkIcon { icon: MdiIcon::Star, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Accent) }
        HkIcon { icon: MdiIcon::ClockOutline, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Muted) }
        HkIcon { icon: MdiIcon::AutoFix, size: GlyphSize::Rung(IconSize::S24) }
        HkIcon { icon: MdiIcon::Cog, size: GlyphSize::Rung(IconSize::S24), tone: Some(IconTone::Secondary) }
    }
}
```

## Имена, псевдонимы и наборы

`name` — строка, а не тип: имя вне реестра нигде в библиотеке не является ошибкой типа — `iconByName` отвечает `Info`, поэтому опечатка рисует серую "i" вместо падения. Разрешаются три записи:

1. Ключ реестра ровно как записан — имя экспорта lucide в PascalCase, как его ключует реестр (`"Sparkles"`, `"Trash2"`, `"Settings"`, а также псевдонимы `CheckCircle2` / `AlertTriangle` / `AlertCircle`).
2. То же имя, приведённое к заглавной из строки в нижнем регистре / kebab / snake: `iconByName` делает заглавными начало строки и начало каждого прогона `-` / `_` и убирает разделители, поэтому сервер или словарь темы может передать `"chevron-left"` или `"trash-2"`. Это перезапись ключа реестра, а не второй ключ: `"chevronleft"` даёт `Chevronleft`, которого нет в реестре, поэтому рисуется `Info`.
3. Два смысловых ключа `close` и `back`, которые сначала проходят через функциональный конвейер: зарегистрированный набор material может заменить глиф собственным очищенным SVG (тема, меняющая семейство оформления окна), а без набора они откатываются к встроенным псевдонимам — `close` это `X` из lucide, `back` — `ChevronLeft`.

```hikari tsx
import { HkIcon } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <HkIcon name="Sparkles" size={24} />
    <HkIcon name="trash-2" size={24} />
    <HkIcon name="ChevronLeft" size={24} />
    <HkIcon name="close" size={24} />
    <HkIcon name="back" size={24} />
  </div>
);
```

Первые два рисуют один и тот же глиф через две записи — ключ реестра, затем kebab-строку, приведённую к нему. Последние два — смысловые ключи. Ничто здесь не валидируется во время компиляции: имя, которое ни во что не разрешается, молча рендерит запасной `Info`, поэтому проверяй новое имя по реестру (`packages/vue/src/composables/iconRegistry.ts`) перед выпуском.

## Rust-зеркало

Крейт несёт собственное зеркало этого компонента, `HkIcon` (`packages/components/src/utils/icon.rs`): ту же обёртку `span.hk-icon`, те же семь ступеней размера и семь цветовых тонов — скомпилированные из той единственной таблицы стилей, которую поставляет сборка Vue, — и ту же рамку svg lucide вокруг глифа. Отличия лежат ровно там, где контракт Vue требует возможностей времени выполнения, которых нет у типизированного набора значков Rust:

- Глиф — это типизированное перечисление `MdiIcon`, а не строка. Vue разрешает `name` через реестр времени выполнения — с переклейкой kebab-case и безмолвным откатом к `Info`, описанными выше, — тогда как у набора Rust реестра времени выполнения нет: неизвестное имя вообще нельзя записать, и глифом отката служит явный `MdiIcon::Information`.
- Функциональные ключи `close` / `back` не зеркалятся: их содержимое — необработанная SVG-строка, приходящая из конфигурации хоста во время выполнения, чего закрытое перечисление нести не может. `MdiIcon::Close` рисует тот же глиф, в который разрешается встроенный псевдоним.
- `color` становится `tone: Option<IconTone>` — те же семь тонов, `None` вместо не заданного `color`; глиф сохраняет `currentColor`.
- `size` становится `GlyphSize`: `GlyphSize::Rung(IconSize::…)` — общий для обеих половин канал ступеней, а `GlyphSize::Exact(px)` зеркалит канал голого lucide — атрибуты `width`/`height` на svg, без ступени — для сайта, чей двойник Vue кладёт голый lucide.
- Половина Rust явно называет то, что сайт Vue выражает через CSS хоста и элемент, оборачивающий значок: `svg_class` (атрибут class на самом svg), `mechanism` (`Intrinsic` сохраняет атрибуты размера, `ParentCss` убирает их, так что правилом хоста единолично владеет коробка), `glyph_box` и `svg_attr_host` (едет ли разметка в `span.hk-icon` и в его не рисующем хосте `display:contents`), и `stroke_width` (атрибут stroke-width для отдельного глифа).

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `name` | `String` | — | ✓ |
| `size` | <code>Number as PropType&lt;16 &#124; 20 &#124; 24 &#124; 32 &#124; 40 &#124; 48 &#124; 64&gt;</code> | `20` | — |
| `color` | <code>String as PropType&lt;"primary" &#124; "secondary" &#124; "accent" &#124; "success" &#124; "warning" &#124; "danger" &#124; "muted"&gt;</code> | — | — |

### Rust

**Свойства** — `HkIcon`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `icon` | `MdiIcon` | `MdiIcon::Help` | The glyph (Vue: the `name` string resolved through the lucide registry; here the typed member — see the file header delta). |
| `size` | `GlyphSize` | `GlyphSize::Rung(IconSize::S20)` | The size: a rung (`GlyphSize::Rung`, Vue's `HkIcon size`) or an exact pixel number (`GlyphSize::Exact`, a raw lucide icon's `size`). |
| `tone` | `Option<IconTone>` | `None` | The ink tone (Vue: `color`; unset keeps `currentColor`). |
| `svg_class` | `String` | `String::new()` | Extra classes for the glyph's `<svg>` — Vue's `class` ATTRIBUTE on the lucide component, which lands on the svg and nowhere else (`<ChevronRight size={14} class="hk-dtp-trigger-chev" />`). |
| `mechanism` | `GlyphMechanism` | `GlyphMechanism::Intrinsic` | WHO sizes the glyph — Vue's four mechanisms (see `GlyphMechanism`). |
| `glyph_box` | `GlyphBox` | `GlyphBox::Span` | Vue's `slot` prop: wrap the svg in `span.hk-icon` (see `GlyphBox`). |
| `svg_attr_host` | `bool` | `true` | Whether the `<svg>` is wrapped in the paint-inert `display:contents` host. |
| `stroke_width` | `Option<String>` | `None` | The svg's own `stroke-width` (Vue: a per-glyph `stroke-width` prop). |

<!-- api:end -->

## Доступность

- Обёртка — `<span class="hk-icon">` без роли и без доступного имени. Декоративный глиф, стоящий рядом со своим текстом, правильно молчит; это обычный случай, и он ничего не требует от хоста.
- Глиф, который *является* содержимым элемента управления, берёт имя у этого элемента управления. В [HkIconButton](./icon-button.md) имя — `aria-label` кнопки; `HkIcon` внутри обычного `<button>` нуждается в имени, написанном на этой кнопке.
- Когда глиф несёт смысл, который окружающий текст не повторяет, ставь `role="img"` и `aria-label` на элемент-хост, которым владеет хост — `HkIcon` не объявляет ни того, ни другого, а типизации JSX во Vue принимают только свойства, объявленные компонентом, поэтому оборачивай значок (или используй кнопку), а не пробрасывай их.
- Имена не валидируются во время компиляции. Ошибочно написанный `name` проходит проверку типов, рендерит запасной `Info`, а пользователь скринридера слышит то, что говорит подпись хоста — которая теперь лжёт. Проверяй имя по реестру, пока пишешь.
- Размер — это класс, а не стиль: `16` — стандартная ступень для строчного текста, `20` — ступень основного текста по умолчанию; держи 32 и выше для отдельных меток, а не для текстовых строк.

## Связанные компоненты

- [HkIconButton](./icon-button.md) — один глиф как настоящая кнопка, с кольцом фокуса и проводкой подписи кнопки со значком.
- [HkIconButtonGroup](./icon-button-group.md) — несколько кнопок со значками в одной сегментированной дорожке.
- [HkIconChip](./icon-chip.md) — глиф в оттенённой капсуле, для токенов и статусов.
- [Badge](./badge.md) — текстовая метка, которая часто несёт значок.
- [Logo](./logo.md) — брендовая метка, изображение или заполнитель с тоном.
