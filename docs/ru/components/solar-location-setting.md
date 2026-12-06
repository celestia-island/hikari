---
title: Настройка солнечного местоположения
icon: sun
component:
  layer: layer3
  group: window-desktop
  order: 654
  parent: theme-toggle
  vue: HkSolarLocationSetting
  rust: SolarLocationSetting
---

# SolarLocationSetting Настройка солнечного местоположения

`HkSolarLocationSetting` — карточка дневного местоположения: одна стандартная карточка, чьё тело называет стратегию, которой сейчас следует солнечные часы, с живой сводкой и единственной кнопкой Edit только со значком, открывающей [SolarLocationEditor](./solar-location-editor.md). Она относится к композиту переключателя темы, потому что управляемая солнцем тематизация hikari определяет географическую привязку через стратегию, которую пользователь может видеть и менять.

У лестницы стратегий три ступени, и карточка называет, какая в силе: **timezone** (по умолчанию, полностью офлайн — долгота выводится из IANA-зоны устройства, без запроса и без запроса разрешения), **ip** (классический веб-каскад: уже выданная браузерная геолокация → запрос по IP → оценка по часовому поясу) и **manual** (явно выбранная IANA-зона плюс полушарие).

### Когда использовать

- Клади её внизу страницы настроек, когда хост хочет, чтобы солнечные часы были видимы и редактируемы; карточка плюс модальный редактор покрывают всё взаимодействие.
- Когда хост хочет, чтобы запись ехала в полосе режима — форма, которую использует панель темы, — передай `solarEditor` в [ThemePanelContent](./theme-panel-content.md) и пропусти эту карточку.
- Это общая бизнес-часть, а не элемент управления формы: во Vue она сама читает состояние темы, поэтому её размещение под переключателем режима не требует никакой проводки.

## Импорт

```tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SolarLocationSetting, SolarLocationStrategy, SolarManualLocation, SolarHemisphere
use hikari_components::prelude::*; // SolarLocationSettingProps, rsx!, VNode, EventHandler
```

Rust-компонент находится в корне крейта вместе со своими типами значений — это единственная страница композита переключателя темы, которой не нужен импорт `theme::`, потому что `SolarLocationSetting` живёт в `layout`, а не в `theme`. `SolarLocationSettingProps` тоже в prelude, поэтому обе строки выше — обычные.

Четыре перечисления, которые хост называет напрямую, — `SolarLocationStrategy` (`Timezone` / `Ip` / `Manual`), `SolarHemisphere` (`North` / `South`), `SolarManualLocation` и `SolarGeo`; у каждой стратегии также есть `token()`, возвращающий строку объединения, которую хранит Vue (`"timezone"`, `"ip"`, `"manual"`), — это же и атрибут `data-strategy`, который пишет карточка.

## Строка сводки и значки стратегии

Тело — одна строка: глиф, текст сводки и действие Edit. Глиф следует стратегии — часы для часового пояса, глобус для IP, маркер карты для ручного режима — и `aria-hidden`, потому что текст сводки уже говорит то же самое.

Сводка имеет фиксированные формы, чтобы читаться единообразно: `Auto · By time zone`, `Auto · IP location` или `Manual · {zone} · {hemisphere}`. Только ручная ступень прибивает конкретную зону в строке; зона устройства на ступени часового пояса живёт в показании обнаруженного значения редактора — поэтому карточка её не повторяет.

`title` переопределяет заголовок карточки; **пустая строка** прячет заголовок целиком — для хостов, которые ставят над карточкой собственную метку раздела.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Timezone,
            system_time_zone: "Asia/Shanghai".to_string(),
        }
    }
}
```

## Элемент Edit и шлюз автоматического режима

Edit — стандартная призрачная кнопка со значком размером 28, несущая глиф карандаша, — не текстовая пилюля. Она гейтится автоматическим режимом: солнечные часы ведут тему только когда режим `system`, поэтому в ручном светлом или тёмном режиме кнопка отключена и посера.

Шлюз намеренно объяснён дважды. Обёртка несёт нативный `title`, потому что отключённая кнопка не получает событий указателя и никогда не показала бы подсказку; и то же предложение («Switch to Auto mode to change the daylight location») едет в визуально скрытом span, на который кнопка ссылается через `aria-describedby`, потому что нативно отключённый элемент управления не фокусируем, и клавиатурный пользователь иначе никогда не узнал бы почему.

`[D]` Vue выводит шлюз сам из `useTheme().currentMode`, поэтому карточке не нужна проводка. У Rust-зеркала нет движка темы, и оно принимает `editor_disabled` как свойство; хост, подающий `current_mode != System`, в точности воспроизводит поведение Vue.

`[D]` Id span причины на стороне Rust статичен (`hk-solar-edit-reason`), тогда как Vue выделяет по-экземплярный счётчиковый id, чтобы страница с двумя карточками не конфликтовала. Rust-хост, монтирующий несколько карточек, должен ограничить собственные id.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="Daylight location" onApplied={() => {}} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SolarLocationSetting {
            strategy: SolarLocationStrategy::Manual,
            manual_location: Some(SolarManualLocation {
                time_zone: "Europe/Berlin".to_string(),
                hemisphere: SolarHemisphere::North,
            }),
            editor_disabled: true,
        }
    }
}
```

## Редактор, который она открывает, и граница движка

Нажатие Edit открывает [SolarLocationEditor](./solar-location-editor.md) как небольшое модальное окно. Он заново засевает черновик из движка при каждом открытии, поэтому хост, оставляющий смонтированными оба, получает свежий черновик на каждом посещении. При применении редактор вызывает сеттеры движка, обновляет часы темы, закрывается и испускает `applied` — что эта карточка реиспускает. Самостоятельный редактор не несёт шлюза автоматического режима: гейтить *элемент* — решение хоста, и эта карточка и есть гейтящий хост.

`[D]` Движок не зеркалирован вовсе. Rust-карточка принимает стратегию, сохранённую ручную привязку и id системной зоны как свойства, а показание обнаруженного значения редактора приходит готовым через свойство `detected`; хост владеет IP-пробой и её повтором. Одно следствие стоит назвать: крейт рендерит блок показания для **любой** стратегии черновика, когда `detected` равно `Some`, включая ручную, где Vue всегда его прячет. Хост, копирующий Vue, должен передавать `None` для ручного черновика.

`[D]` При применении Vue также вызывает `refreshThemeClock()`. На стороне Rust такого вызова делать не нужно; хост применяет черновую стратегию через `on_apply` и обновляет собственные часы.

```hikari tsx
import { HkSolarLocationSetting } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const card: CSSProperties = { width: "360px" };

export default () => (
  <div style={card}>
    <HkSolarLocationSetting title="" onApplied={(_strategy) => {}} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `undefined` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `applied` | `SolarLocationStrategy` |

### Rust

**Свойства** — `SolarLocationSetting`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The live strategy (Vue: `solarLocationStrategy`). |
| `manual_location` | `Option<SolarManualLocation>` | `None` | The stored manual fix (Vue: `solarManualLocation`). |
| `system_time_zone` | `String` | `"UTC".to_string()` | The device's IANA zone id (Vue: `systemTimeZoneId()` — `Intl` is the host's job here; the default matches Vue's fallback). |
| `card_title` | `Option<String>` | `None` | The settings card's header title (Vue: the `title` prop). |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The editor's detected-value readout (Vue renders it for the timezone / ip drafts from its engine). |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed (Vue: `probeSolarIpInsight(true)` — the host owns the probe). |
| `open` | `bool` | `false` | Editor visibility (Vue: the `open` ref — the host seeds the draft on every open, like `seedDraft()`). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `editor_disabled` | `bool` | `false` | Locks the Edit control (native `disabled`) and switches the wrapper's tooltip to the `editAutoOnly` string. |
| `on_open` | `Option<EventHandler<()>>` | `None` | The Edit button was pressed; the host seeds the draft and opens. |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (✕ / overlay / Cancel). |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (Vue: `onSelectTimeZone` — the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy. |

<!-- api:end -->

## Доступность

- Элемент управления Edit — настоящий `<button>` с доступным именем «Edit»; его отключённое состояние нативное (`disabled`), поэтому он также убран из порядка табуляции — и именно поэтому объяснение обязано существовать где-то ещё.
- Это объяснение доступно по двум каналам: `title` на span-обёртке для пользователей указателя и визуально скрытый текстовый узел, на который ссылается `aria-describedby`, для пользователей клавиатуры и вспомогательных технологий. Второй канал важнейший; хост, который перестилизует карточку, обязан сохранить упомянутый узел в DOM.
- Глиф сводки — `aria-hidden`, поэтому строка объявляет слова стратегии один раз, а не ещё и как безымянное изображение.
- Заголовок карточки — настоящий заголовок карточки (`h3` внутри заголовка карточки), когда показывается; при `title=""` нет заголовка вовсе, и собственная метка окружающей секции становится единственным заголовком — в этом и задуманное применение этого свойства.
- Открываемое модальное окно — именованный диалог с подвалом Cancel / Apply; его собственные факты доступности (сегментированная полоса стратегии, копируемые бейджи обнаруженного значения, регион статуса пробы) принадлежат [SolarLocationEditor](./solar-location-editor.md). Та страница документирует только сторону Vue; Rust-зеркало этой карточки встраивает зеркалированное модальное окно, чьё поведение фокуса — поведение рамки, без ловушки.

## Связанные компоненты

- [SolarLocationEditor](./solar-location-editor.md) — модальное окно стратегии, которое открывает эта карточка, и поверхность для прямого монтирования, когда хост владеет собственной точкой входа.
