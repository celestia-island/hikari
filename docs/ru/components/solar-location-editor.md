---
title: Редактор местоположения солнца
icon: sunrise
component:
  layer: layer3
  group: window-desktop
  order: 655
  parent: theme-toggle
  vue: HkSolarLocationEditor
  rust: SolarLocationEditor
---

# SolarLocationEditor Редактор местоположения солнца

`HkSolarLocationEditor` — модальное окно стратегии местоположения для дневного света, извлечённое из тела [SolarLocationSetting](./solar-location-setting.md), чтобы любой хост мог открыть его из собственного аффорданса. Оно принадлежит композиту переключателя темы: автоопция панели и карточка настроек обе заканчиваются здесь.

В модальном окне собирается стратегия — сегментированная полоса «Clock / Globe / MapPin»; под полосой одной строкой излагается принцип этой стратегии, а для двух не ручных ступеней за ней следует показание обнаруженного значения. OK применяет черновик, обновляет часы темы, закрывает окно и порождает `applied`.

Обе половины поставляются: `SolarLocationEditor` из крейта Rust — самостоятельная точка входа рядом с зеркалом [SolarLocationSetting](./solar-location-setting.md), и обе оборачивают **одно** тело редактора: карточка складывает его в своё модальное окно, а точка входа сама монтирует то же модальное окно `sm`. Половина Rust управляемая, как и любое здешнее зеркало: черновик (стратегия, зона, полушарие), показание обнаруженного значения и разрешённые координаты приходят как свойства, а два момента emit в Vue уходят как `on_close` (`update:modelValue(false)`) и `on_apply` (`applied` с выбранной стратегией). Показание подаёт хост, а не выводит компонент — опрос IP и отображение zone→band остаются заботой движка, которую этот крейт не несёт.

### Когда его использовать

- Открывайте его из автоопции панели (`solarEditor` в [ThemePanelContent](./theme-panel-content.md)) или из кнопки Edit карточки ([SolarLocationSetting](./solar-location-setting.md)); монтируйте напрямую, когда ни одна точка входа не подходит.
- В отличие от карточки, редактор **не несёт гейта авторежима** — запирать ли аффорданс (серый или скрытый), решает хост, потому что этот компонент и есть поверхность редактирования.

## Импорт

```tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;                        // SolarLocationEditor
use hikari_components::prelude::*;               // SolarLocationEditorProps, rsx!, VNode
use hikari_components::layout::SolarLocationEditor;
```
Видимое имя экспорта — `HkSolarLocationEditor`, и barrel ещё пишет его как `HSolarLocationEditor`. `modelValue` управляет состоянием открытия; `update:modelValue` сообщает о закрытии по любому пути, а `applied` несёт зафиксированную стратегию.

## Полоса стратегий и строка принципа

Полоса — сегментированный `HkTabs` в блочном режиме, с тремя опциями: timezone (глиф часов), ip (глиф глобуса) и manual (глиф метки на карте). Выбор меняет **только черновик** — ничего не применяется до OK. Строка принципа под полосой меняется вместе с черновиком, поэтому модальное окно всегда говорит, что сделала бы выбранная стратегия, а не что уже делает текущая.

Всё модальное окно — окно шириной `sm` с заголовком «Расположение солнечных часов» и подвалом Cancel / Apply. Cancel закрывает без применения и отбрасывает черновик; следующее открытие засевает его заново.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```
## Показание обнаруженного значения

Для ступени **timezone** показание показывает id зоны устройства плюс, когда стандартное смещение зоны на целый час попадает в один из 24 секторов колеса, переведённое имя полосы и её примеры городов; зоны вне этого колеса — получасовые вроде `Asia/Kolkata` или часовые вроде `Pacific/Apia` на +13 — откатываются к точному смещению UTC (`UTC+05:30`, `UTC`) вместо того, чтобы быть названными ближайшей полосой. Этот откат — намеренный выбор в пользу корректности, а не усечение.

Для ступени **ip** модальное окно опрашивает движок при входе на вкладку и сообщает только те поля, которые поиск действительно вернул: IP, source, автономную систему, организацию, цепочку регионов и часовой пояс IP. Строка source называет, **какой зарегистрированный источник поиска ответил**, — это id записи реестра, проставляемый сканированием, а не строка поставщика из тела ответа; она сопровождает каждое показание, которое порождает сканирование, ведь оно проставляет id ответившей записи. Строки не увидит только хост, у которого не зарегистрирован **ни один** источник поиска: опрос сразу уходит в состояние «не настроено» и показание не строит. Провал **первого** опроса показывает строку отказа; провал **обновления** сохраняет последние известные значения и говорит об этом, а не противоречит им. Пока опрос идёт, строка показывает компактный спиннер, а предложение об ожидании едет визуально скрытым узлом, поэтому регион всё равно объявляет, что происходит, без мигания текста.

Каждое значение — копируемый бейдж: щёлкните, чтобы скопировать, наведение об этом говорит. Технические id (id зон, IP, ASN) используют моноширинное начертание; длинные прозаические значения (списки городов, цепочки регионов) рендерятся мягко переносимым чипом вместо пилюли.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue={false} onUpdate:modelValue={() => {}} />
);
```
## Точка входа в Rust

Зеркало Rust монтирует ту же поверхность из свойств: `open` — это Vue-шный `modelValue`, `draft_strategy` / `draft_time_zone` / `draft_hemisphere` — начальные ref, а `detected` / `resolved_geo` несут показания. Cancel и ✕ модального окна порождают `on_close`; Apply сначала порождает `on_close`, затем `on_apply` с выбранной стратегией — тот самый порядок Vue (сначала `update:modelValue(false)`, затем `applied`).

```hikari rust
use hikari_components::layout::{
    SolarDetectedBadge, SolarDetectedReadout, SolarDetectedRow, SolarDetectedStatus,
    SolarHemisphere, SolarLocationStrategy, SolarProbeStatus, SOLAR_DEFAULT_GEO,
};

let on_strategy = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_zone = EventHandler::new(|_zone: String| {});
let on_hemisphere = EventHandler::new(|_hemisphere: SolarHemisphere| {});
let on_applied = EventHandler::new(|_strategy: SolarLocationStrategy| {});
let on_close = EventHandler::new(|()| {});

let detected = SolarDetectedReadout {
    rows: vec![
        SolarDetectedRow {
            label: "Detected zone".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "Asia/Shanghai".to_string(),
                mono: true,
                wrap: false,
            }],
        },
        SolarDetectedRow {
            label: "IP geo".to_string(),
            badges: vec![SolarDetectedBadge {
                text: "31.23, 121.47".to_string(),
                mono: true,
                wrap: false,
            }],
        },
    ],
    status: Some(SolarDetectedStatus {
        status: SolarProbeStatus::Probing,
        message: "IP lookup in flight".to_string(),
        retry_label: None,
    }),
};

rsx! {
    SolarLocationEditor {
        open: true,
        draft_strategy: SolarLocationStrategy::Timezone,
        draft_time_zone: "Asia/Shanghai".to_string(),
        draft_hemisphere: SolarHemisphere::North,
        detected: Some(detected),
        resolved_geo: Some(SOLAR_DEFAULT_GEO),
        on_retry_probe: None,
        on_strategy_change: Some(on_strategy),
        on_time_zone_change: Some(on_zone),
        on_hemisphere_change: Some(on_hemisphere),
        on_apply: Some(on_applied),
        on_close: Some(on_close),
    }
}
```

## Ручная панель: глобус и полушарие

Ручная ступень заменяет показание выборщиком глобуса IANA — 24 равных часовых сектора-клина на вращающейся безрамочной сфере из мировых плит, с постоянно включённым показанием в верхнем центре, — плюс явная сегментированная группа полушарий. Глобус грузится лениво: глобус Three.js и его доска попадают в граф бандла, только когда хост действительно открывает ручную панель.

**Полушарие никогда не выводится из зоны.** Выбор зоны двигает только зону; полушарие остаётся явным выбором пользователя, по умолчанию — северное значение. Под парой сидит строка разрешённых координат, вычисленная тем же резолвером, которым движок питает солнечные часы, поэтому широта и долгота, которые пользователь читает здесь, и есть числа, движущие тему.

Применение вызывает движок в фиксированном порядке: ручное местоположение сохраняется только для ручной ступени, затем задаётся стратегия, затем `refreshThemeClock()` заново разрешает, затем модальное окно закрывается и порождается `applied`. Сеттеры сбрасывают мемо движка, но не разрешают заново сами, поэтому явное обновление — часть компонента, а не работа хоста.

```hikari tsx
import { HkSolarLocationEditor } from "@celestia-island/hikari";

export default () => (
  <HkSolarLocationEditor modelValue onUpdate:modelValue={() => {}} onApplied={() => {}} />
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `applied` | `SolarLocationStrategy` |

### Rust

**Свойства** — `SolarLocationEditor`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Editor visibility (Vue: `modelValue`; the setting passes `true` because its own modal already gates it). |
| `draft_strategy` | `SolarLocationStrategy` | `SolarLocationStrategy::Timezone` | The drafted strategy (Vue: `draftStrategy`). |
| `draft_time_zone` | `String` | `""` | The drafted IANA zone id (Vue: `draftTimeZone`). |
| `draft_hemisphere` | `SolarHemisphere` | `SolarHemisphere::North` | The drafted hemisphere (Vue: `draftHemisphere`) — NEVER re-derived from the zone; picking it is the point of the manual knob. |
| `detected` | `Option<SolarDetectedReadout>` | `None` | The detected-value readout (Vue derives it; see `SolarLocationSettingProps::detected`). |
| `resolved_geo` | `Option<SolarGeo>` | `None` | The manual pane's resolved readout. |
| `on_retry_probe` | `Option<EventHandler<()>>` | `None` | The readout's retry affordance was pressed. |
| `on_strategy_change` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | A strategy option was picked in the editor. |
| `on_time_zone_change` | `Option<EventHandler<String>>` | `None` | A globe band was picked (the zone only, never the hemisphere). |
| `on_hemisphere_change` | `Option<EventHandler<SolarHemisphere>>` | `None` | A hemisphere option was picked. |
| `on_apply` | `Option<EventHandler<SolarLocationStrategy>>` | `None` | OK was pressed; carries the drafted strategy (Vue's `applied`). |
| `on_close` | `Option<EventHandler<()>>` | `None` | The modal asked to close (Vue emits `update:modelValue(false)` on ✕ / Cancel / after an apply; the standalone entry calls this). |

<!-- api:end -->
## Доступность

- Модальное окно — именованный диалог («Расположение солнечных часов»); полоса стратегий внутри него несёт `ariaLabel` = тот же заголовок, поэтому радиогруппа никогда не бывает безымянной группой внутри именованного поповера.
- Полоса — `radiogroup` из кнопок `radio` с `aria-checked` и скользящим tabindex, поэтому три стратегии — одна остановка Tab, достижимая стрелками — тот же контракт, что у любой другой сегментированной полосы библиотеки.
- Строка опроса «в полёте» — `role="status"` с `aria-live="polite"`: спиннер декоративен, а предложение, объясняющее его, визуально скрыто, а не отсутствует, поэтому пользователь скринридера узнаёт, что опрос идёт, а затем узнаёт его результат.
- Строка отказа — видимый текст рядом с настоящей кнопкой «Retry», поэтому путь восстановления достижим без чтения региона состояния.
- Копируемые бейджи объявляют намерение копирования собственной подсказкой при наведении и являются настоящими кнопками; варианты mono и wrap меняют только лицо, не семантику.
- Группа полушарий — подписанная сегментированная полоса («Hemisphere»), а строка разрешённых координат — простая проза: это показание, а не элемент управления, и роли она не несёт.
- Выборщик глобуса — интерактивная 3D-поверхность; это инструмент указателя внутри ручной панели, и зону он пишет ту же, что записал бы интернационализированный список зон, поэтому хост, которому нужен путь только с клавиатуры, должен предложить собственный список, а не полагаться на глобус.

## Связанные компоненты

- [SolarLocationSetting](./solar-location-setting.md) — карточка настроек, чья кнопка Edit открывает это модальное окно, и единственный вход для хостов, не рендерящих панель темы.
