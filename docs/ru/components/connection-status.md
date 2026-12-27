---
title: Статус подключения
icon: plug
component:
  layer: layer3
  group: status-feedback
  order: 480
  vue: HkConnectionStatus
  rust: ConnectionStatus
---

# ConnectionStatus Статус подключения

`HkConnectionStatus` — это подвал подключения со всем готовым: таблетка статуса, сообщающая о канале связи, необязательный второй светофор для бэкенда и три полосы панели состояния администратора (левая, средняя, правая). Компонент компонует `useConnectionProbe` + `useEngineHealth` + `useConnectionInfo` + `HkStatusBar`, чтобы хосту не приходилось вручную собирать один и тот же подвал на каждой странице.

Важное свойство — то, чего он **не** делает: он никогда не обращается к сети. Проба внедряется. Когда родитель предоставляет `HK_CONNECTION_PROBE`, используется именно эта проба — и её `retryNow` — дословно; без внедрения оболочка рендерит инертное неизвестное состояние и никогда не отправляет запрос. Половина с проверкой работоспособности движка устроена так же: хост предоставляет ref конверта `/api/health` через `HK_ENGINE_HEALTH`.

- Свет статуса без версий, без пробы и без полос — это `StatusPill`; одна строка пар ключ/значение — это `StatusRow`.
- Строка действий страницы — это [ActionBar](./action-bar.md); этот компонент — подвал, а не панель инструментов.
- Rust-форма, `ConnectionStatus`, — та же оболочка, но с внедрением, **развёрнутым в свойства** — это её главное отличие, и оно описано ниже.

## Импорт

```tsx
import {
  HkConnectionStatus,
  HK_CONNECTION_PROBE,
  HK_ENGINE_HEALTH,
  type HkBackendStatus,
  type HkConnectionProbeSource,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ConnectionStatusProps, ConnectionBackendStatus
use hikari_components::prelude::*; // rsx!, VNode
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput}; // the fn + the probe enum
```

Barrel Vue экспортирует компонент (а также как `HConnectionStatus`) и два ключа внедрения, чтобы хост мог предоставить источник пробы. Стороне Rust нужен блочный `use` из `theme::`, прежде чем компонент можно будет написать в `rsx!`: `ConnectionStatus` не находится в корне крейта, и его enum пробы `ConnectionStateInput` тоже отсутствует в prelude — **оба** приходят из `hikari_components::theme`. А `ConnectionStatusProps` и `ConnectionBackendStatus` — из корня крейта.

## Полосы и индикатор бэкенда

`standalone` (по умолчанию `true`) оборачивает три полосы в собственный `footer.s-status-bar` оболочки; `standalone={false}` возвращает голый фрагмент — именно это нужно, когда подвал встраивается в полосу, которой уже владеет хост. Внутри левая полоса содержит таблетку статуса из `HkStatusBar` (передан `standalone={false}`), затем необязательный тег `backendStatus`, затем слот `left`. Центральная полоса присутствует всегда и всегда пуста — это распорка, которую использует сетка стиля. Правая полоса содержит слот `right`.

`backendStatus` — это `{ label, state }`, где `state` — одно из `ok` / `warn` / `error` / `unknown`. Компонент рендерит `.s-status-bar-tag` с цветной точкой, цвет которой берётся из state, подпись и слово состояния; слова приходят из `hikari::statusBar.backend.<state>` (OK / Degraded / Error / Unknown), так что локализованному хосту не нужно их передавать.

```hikari tsx
import { HkConnectionStatus, type HkBackendStatus } from "@celestia-island/hikari";

const backend: HkBackendStatus = { label: "Backend", state: "warn" };

export default () => <HkConnectionStatus version="0.1.0" backendStatus={backend} />;
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Connected,
        latency_ms: Some(12.0),
    }
}
```

Прочитай обе карточки вместе, и центральное отличие этой страницы видно сразу. TSX-карточка получает **никакой пробы** — в превью ничто не предоставляет `HK_CONNECTION_PROBE` — поэтому таблетка инертна и показывает нейтральное/неизвестное состояние покоя; тег бэкенда рядом всё равно рендерится, потому что эта половина — обычное свойство. Rust-карточке сообщено, что сказала бы проба (`probe_state: ConnectionStateInput::Connected`, `latency_ms: Some(12.0)`), и потому она рисует свет подключения и строку задержки. **Один и тот же компонент, противоположные авторы**: Vue читает состояние из внедрённой пробы, Rust принимает его как тринадцать явных свойств.

## Вывод состояния и переопределение idle

Обе стороны сводят одни и те же шесть сырых состояний пробы (`connected`, `degraded`, `disconnected`, `connecting`, `reconnecting`, `failed`) в четыре состояния таблетки (`connected`, `degraded`, `reconnecting`, `disconnected`), и обе отдают последнее слово `idle`. `degraded` — самостоятельный вердикт, а не оттенок `disconnected`: канал всё ещё отвечает, поэтому таблетка жёлтая («Соединение ухудшено») и никогда не красная; красный зарезервирован за «ни одна дорожка вообще не работает». `idle` прибивает свет и строку статуса к нейтральному серому состоянию покоя — «оболочка жива, сессии ещё нет» — **что бы ни сообщала проба**, потому что это утверждение об оболочке, а не вердикт о канале связи. Его выставляют поверхности аутентификации без сессии; залогиненные поверхности — никогда. Всё остальное — версии, строки информации, действия — сохраняет ту же проводку.

*Информация* о подключении (tier, качество, задержка, регион, счётчики повторов) на стороне Vue выводится, а не передаётся: `useConnectionInfo` сводит состояние, откатывается к транспортному tier, учитывающему localhost (`?? (isLocalhostUrl() ? "local" : "ws")`), выводит качество (сначала собственный вердикт пробы, затем общая лестница задержек, затем таблица tier) и вердикт деградации (флаг пробы, само состояние или плохое качество), задаёт значения по умолчанию для счётчиков через `?? 0` / `?? 3` / `?? null` и всегда сообщает `asn` равным null. Зеркало переносит эти шаги как чистые функции — `connection_info`, `connection_tier`, `connection_quality`, `connection_quality_from_latency`, `connection_quality_derived`, `connection_is_degraded`, `connection_info_state`, `connection_status` / `connection_status_with_probe`, `connection_is_localhost`, `connection_detect_region` — так что Rust-хост может воспроизвести любую из них в точности.

Вердикт деградации заслуживает отдельной фразы, потому что это то состояние, которое оператор видит чаще всего, и то, которое проба не должна классифицировать сама: оболочка рисует деградацию, когда состояние пробы — `degraded`, когда подключённая проба помечает `degraded: true` (гонку выиграла резервная дорожка) или когда выведенное качество — `poor`. Проба, которая знает только круговой обход, оставляет оба вердикта пустыми, и отвечает общая лестница — `<= 120ms` отлично, `<= 350ms` хорошо, `<= 900ms` терпимо, выше — плохо — та же лестница, по которой окрашивается чип задержки строки состояния.

```tsx
const probe: HkConnectionProbeSource = {
  result: ref<ProbeResult>({
    connected: true,
    state: "degraded",      // the poll lane answered; the push lanes did not
    transportTier: "poll",
    tier: "poll",
    latencyMs: 640,         // classified as "fair" by the shared ladder
    quality: "fair",        // OPTIONAL: the probe's own verdict wins outright
    degraded: true,         // OPTIONAL: a fallback lane won the race
    attemptNumber: 1,
    retryCount: 0,
    retryTotal: 3,
    countdown: 0,
  }),
  retryNow: () => {},
};
app.provide(HK_CONNECTION_PROBE, probe);
```

Зеркало принимает те же три факта как свойства — `probe_state: ConnectionStateInput::Degraded`, `degraded: bool`, `quality: Option<String>` — и сводит их через `connection_status_with_probe`, так что Rust-хост воспроизводит жёлтый свет, не владея объектом пробы.

Оверлей работоспособности движка — единственное место, где сервер побеждает локальную догадку: непустой `region`, отличный от неизвестного сентинела бэкенда `"XX"`, заменяет определённый регион, а `asn`, не равный nullish, заменяет локальный. В зеркале это `merge_engine_network`, а в Vue — computed `mergedInfo`.

```hikari tsx
import { HkConnectionStatus } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkConnectionStatus idle version="0.1.0" />
  </div>
);
```

```hikari rust
use hikari_components::theme::{ConnectionStatus, ConnectionStateInput};
rsx! {
    ConnectionStatus {
        idle: true,
        version: "0.1.0".to_string(),
        probe_state: ConnectionStateInput::Reconnecting,
        attempt_number: 2,
        retry_total: 3,
        countdown: 4,
    }
}
```

Это та пара, которая доказывает переопределение. Rust-карточке дана проба в состоянии *переподключения* с живым обратным отсчётом повтора — и она рисует тот же нейтральный свет idle, что показывает TSX-карточка, потому что `idle` побеждает пробу на обеих сторонах. Поставь `idle: false` в зеркале, и эти счётчики повторов выйдут наружу; этот единственный булев флаг — разница между «готово к входу» и «мы пробуем снова».

## Отличия

- **Внедрение → свойства.** `HK_CONNECTION_PROBE` / `HK_ENGINE_HEALTH` становятся явными свойствами в зеркале (`probe_state`, `transport_tier`, `latency_ms`, `degraded`, `quality`, `attempt_number`, `retry_total`, `countdown`, `engine_version`, `engine_build_hash`, `engine_region`, `engine_asn`, `locale`, `localhost`, `on_retry`), значения по умолчанию которых дословно повторяют инертную пробу. Никакого поиска в контексте, никакого fetch — никогда.
- **Странность, сохранённая дословно.** Оболочка Vue передаёт `attemptNumber` ещё и как `retryCount` хука информации (`ProbeResult.retryCount` — устаревший псевдоним). Зеркало воспроизводит эту проводку — `retry_count: Some(props.attempt_number)` — так что хост, читающий счётчик повторов, видит одно и то же число на обеих сторонах.
- **Два факта хоста становятся свойствами.** В Vue `detectRegion()` читает `navigator.language`, а `isLocalhostUrl()` читает `window.location.hostname`; у хоста wasip2 нет ни того, ни другого, поэтому зеркало принимает `locale` (по умолчанию `"en"`) и `localhost` (по умолчанию `false`).
- **Форма сетевого оверлея.** Vue сливает объект `network`, когда конверт работоспособности его несёт; зеркало принимает `engine_region` / `engine_asn` как два необязательных свойства, и наличие любого из них означает, что объект сети существовал. Объект сети без обоих полей всё равно ничего не сливает, так что результаты совпадают.
- **[D] `inlineVersions` есть только в Vue.** У `HkStatusBar` есть опция компактного режима, сохраняющая строки версий встроенными ниже 1024px; `HkConnectionStatus` её пробрасывает, но в `ConnectionStatusProps` зеркала такого поля нет, и его вызов `StatusBar` его не передаёт. Поэтому Rust-подвал в компактном режиме сворачивает версии как по умолчанию, чего бы ни хотел хост.
- **[D] ключи i18n.** Слова о бэкенде читаются из `components.hk.statusBar.backend.{ok,warn,error,unknown}` в Rust против `hikari::statusBar.backend.*` в Vue, с теми же английскими запасными значениями (OK / Degraded / Error / Unknown).
- **Устаревание данных.** Оболочка Vue читает стор свежести данных страницы (`useDataFreshness`) и пробрасывает `dataStatus` вместе с отстающими полосами, так что таблетка может пожелтеть, когда какая-то опросная полоса отстаёт. У зеркала нет стора, и оно ничего из этого не моделирует — Rust-подвал сообщает о канале связи, а не о данных страницы.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `backendStatus` | <code>Object as PropType&lt;HkBackendStatus &#124; undefined&gt;</code> | `undefined` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `idle` | `Boolean` | `false` | — |

### Rust

**Свойства** — `ConnectionStatus`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `panel_build_hash` | `Option<String>` | `None` | — |
| `backend_status` | `Option<ConnectionBackendStatus>` | `None` | The secondary backend traffic light (Vue: `backendStatus`). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true). |
| `compact` | `bool` | `false` | Forwarded to the StatusBar — collapse the pill to the bare dot. |
| `idle` | `bool` | `false` | Resting override: pins the light to the neutral idle state whatever the probe reports (sessionless surfaces set it). |
| `probe_state` | `ConnectionStateInput` | `ConnectionStateInput::Disconnected` | — |
| `transport_tier` | `Option<String>` | `Some("unknown".to_string())` | Canonical transport tier (INERT sentinel: `"unknown"`). |
| `latency_ms` | `Option<f64>` | `None` | — |
| `quality` | `Option<String>` | `None` | The probe's own quality verdict (Vue: `ProbeResult.quality`), when the transport measured one — it wins over the latency ladder. |
| `degraded` | `bool` | `false` | The probe's degraded verdict (Vue: `ProbeResult.degraded`): the link still answers, but only through a fallback lane or with a poor round-trip. |
| `attempt_number` | `u32` | `0` | 1-based connect-attempt counter (also wired as the hook's `retryCount` — the deprecated-alias quirk, kept verbatim). |
| `retry_total` | `u32` | `0` | — |
| `countdown` | `u32` | `0` | Seconds until the next automatic probe attempt. |
| `engine_version` | `Option<String>` | `None` | — |
| `engine_build_hash` | `Option<String>` | `None` | — |
| `engine_region` | `Option<String>` | `None` | Server-reported region (`XX` is the unknown sentinel, ignored). |
| `engine_asn` | `Option<u32>` | `None` | — |
| `locale` | `String` | `"en".to_string()` | `detectRegion`'s input (Vue: `navigator.language`; wasip2 default `en`). |
| `localhost` | `bool` | `false` | `isLocalhostUrl()`'s verdict (Vue: `window.location.hostname`). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | `retryNow` (Vue's inert default is a no-op). |
| `left` | `Option<Element>` | `None` | Extras after the status tags (Vue: the `left` slot). |
| `right` | `Option<Element>` | `None` | Extras on the far right (Vue: the `right` slot). |
| `actions` | `Option<Element>` | `None` | Forwarded to the StatusBar's status-row cluster (Vue: the `actions` slot). |

<!-- api:end -->

## Доступность

- Таблетка статуса — настоящий элемент управления, а не украшение: тег это `<span role="button" tabindex="0">`, который открывает поповер с деталями. Он сам обрабатывает Enter и Space (с `preventDefault`), так что вся таблетка достижима и управляема с клавиатуры.
- В режиме `compact` таблетка сворачивается до точки и получает `aria-label`, который проговаривает состояние и обе версии; в полном режиме подписи — видимый текст, поэтому `aria-label` не добавляется, и имя берётся из содержимого. Это имя — то же слово, что использует видимая строка статуса, поэтому деградировавший канал объявляется как «Соединение ухудшено» — никогда как подключённый и никогда как отключённый. Именно это разделение не даёт свёрнутой форме стать безымянной кнопкой.
- Точка бэкенда несёт своё состояние **только цветом** — у span точки нет `aria-hidden`, но нет и текста, а слово состояния сидит рядом в `.s-status-bar-tag-value`, поэтому объявление читается как "Backend, Degraded", а не полагается на оттенок. Держи `label` коротким, а работу пусть делает слово состояния.
- Центральная полоса — пустой `<div>` без роли и без содержимого; это чисто распорка сетки, и она ничего не добавляет в дерево доступности.
- Слоты `left`, `right` и `actions` пробрасываются как есть — имена, роли и порядок фокуса целиком приходят из того, что хост кладёт внутрь. Слот `actions` прилегает к правому краю строки статуса — это единственная возможность восстановления в поповере после того, как подписанный повтор был выведен из употребления.
- Когда опрос отключён и хост не подключил никакого действия, поповер рендерит строку `role="button" tabindex="0"` "Click to retry", которая обрабатывает Enter и Space — так что путь повтора существует даже без слота хоста.
- Переопределение idle меняет объявление, а не только отрисовку: оболочка в idle сообщает, что она в idle, даже пока проба переподключается — в этом и смысл свойства, и для пользователя скринридера это читается правильно.

## Связанные компоненты

- [ActionBar](./action-bar.md) — другой контейнер из `theme::` на этом слое: строка действий, а не подвал состояния.
