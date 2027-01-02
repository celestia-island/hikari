---
title: Строка состояния
icon: activity
component:
  layer: layer3
  group: page-scaffold
  order: 703
  parent: admin-shell
  vue: HkStatusBar
  rust: StatusBar
---

# StatusBar Строка состояния

`HkStatusBar` — пилюля состояния полосы подвала: точка светофора, версия обслуживаемой панели и (необязательно) версия движка, с карточкой подробностей по требованию, перечисляющей состояние соединения и задержку, а строкой под миллисекундами — уровень протокола, сетевой регион и номер AS, а также прогресс повтора и любые дополнительные строки, которые добавляет хост. Это полоса, которая сообщает оператору консоли, всё ли ещё то, на что он смотрит, говорит с тем, что за ним.

- Прибегай к ней как к слоту `footer` у [AdminShell](./admin-shell.md) / [FaceShell](./face-shell.md) — фиксированной полосе, зарезервированной внизу рамки — или как к голой пилюле внутри полосы, которой уже владеет хост (`standalone={false}`).
- `compact` сворачивает её до одной точки для телефонов и узких подвалов; состояние тогда едет в доступном имени, а строки подробностей переезжают в карточку.
- Пилюля, которая сообщает *состояние соединения* без строк версий, — это `StatusPill`; одна строка пар ключ/значение — `StatusRow`.

## Импорт

```tsx
import { HkStatusBar } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // StatusBar, StatusBarProps, StatusBarConnection, StatusBarExtraDetail
use hikari_components::prelude::*; // rsx!, VNode, VElement, event_handler
```

`HkStatusBar` есть в barrel-модуле Vue как сам компонент и как `HStatusBar`; полоса читает вердикт свежести данных страницы и хранилище сообщений состояния напрямую, поэтому большинство хостов не передаёт ничего сверх версий и состояния соединения. На стороне Rust `StatusBar` — компонент **корня крейта** со свойствами из prelude; `StatusBarConnection` (шесть состояний) и форма дополнительных подробностей тоже в корне крейта.

## Пилюля, версии и состояние соединения

`version` — собственная строка версии панели, по умолчанию `0.1.0`. `engine_version` добавляет вторую ячейку с подписью и прячется при отсутствии; `panel_build_hash` и `engine_build_hash` сливаются в свои строки по правилу семейства на основе множеств — каждый токен строки версии по пробелам, а затем штамп, получает ключ, дубликат отбрасывается, поэтому никакая пара входов не может напечатать одну идентичность дважды, а *другой* коммит всегда остаётся видимым (этот дрейф — сигнал устаревшей встроенной копии, который стоит видеть).

`connection_status` — одно из `connected`, `degraded`, `reconnecting`, `connecting`, `disconnected` (по умолчанию) или `idle`, и именно это рисует точка: зелёная для здорового канала, **жёлтая** для деградировавшего, янтарная для переподключающегося или подключающегося, красная для разъединённого и нейтральная серая для `idle`. `idle` — огонёк покоя «оболочка жива, но сессии нет», который носит страница входа.

`degraded` — первоклассное состояние «канал ещё работает, но плохо»: гонку выиграла резервная дорожка, либо круговой обход слишком медленный. Красный остаётся за «ни одна дорожка вообще не работает» — раньше медленный, но рабочий канал красили в красный, и это читалось как неисправность, которую оператор не может устранить.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "8px" };

export default () => (
  <div style={column}>
    <HkStatusBar version="0.12.3+7c1e2a4" engineVersion="0.4.0+91ab7de" connectionStatus="connected" latencyMs={18} standalone={false} />
    <HkStatusBar version="0.12.3" connectionStatus="reconnecting" attemptNumber={2} countdown={4} standalone={false} />
  </div>
);
```

```hikari rust
fn band() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3+7c1e2a4".to_string(),
        engine_version: Some("0.4.0+91ab7de".to_string()),
        connection_status: StatusBarConnection::Connected,
        latency_ms: Some(18.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {band()} } }
```

Первая карточка — здоровая форма: две ячейки версий и зелёная точка. Вторая — посреди переподключения, где карточка показала бы строку повтора с бюджетом попыток и убывающим отсчётом. Зеркало пишет те же поля в snake case и берёт слитые значения напрямую, потому что `connectionInfo` там уплощён.

## Огонёк деградации

Деградировавший канал объявляют, а не скрывают. Пилюля становится ЖЁЛТОЙ, её слово состояния читается «Соединение ухудшено», а карточка подробностей не добавляет поясняющей строки под этим словом (курсивная строка-подсказка удалена 2026-12-29 — слово заголовка само несёт вердикт). Огонёк намеренно **не** повторяет попытку по нажатию (повторять нечего: дорожка ответила), он не отращивает ни лестницу повторов, ни строку «Click to retry», а вспышка восстановления по-прежнему принадлежит только зелёному огоньку — возвращение из деградации в норму и есть настоящее восстановление, и оно мигает; первое подключение за жизнь компонента по-прежнему проходит тихо.

Вердикт принадлежит пробе, и оба рантайма сводят его одинаково. Vue рисует деградацию, когда состояние пробы — `degraded`, когда подключённая проба помечает `degraded: true` (гонку выиграла резервная дорожка) или когда выведенное качество — `poor`; `useConnectionInfo` делает тот же свод для `HkConnectionInfo.state`. Зеркало несёт те же три состояния (`StatusBarConnection::Degraded`, `ConnectionStateInput::Degraded`, `ConnectionInfoState::Degraded`) и те же два вердикта пробы как свойства (`degraded: bool`, `quality: Option<String>`). Хосту, который знает только круговой обход в миллисекундах, классифицировать его не нужно: это делает общая лестница задержек — `<= 120ms` отлично, `<= 350ms` хорошо, `<= 900ms` терпимо, выше — плохо — и по той же лестнице окрашивается чип задержки.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar version="0.12.3" connectionStatus="degraded" latencyMs={640} standalone={false} />
);
```

```hikari rust
fn degraded_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Degraded,
        latency_ms: Some(640.0),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {degraded_pill()} } }
```

Карточка выше — жёлтая форма: одна пилюля, один круговой обход в 640ms и никаких повторов нигде.

## Карточка подробностей: состояние, сводка задержки и повторы

Карточка открывается только когда хост попросит: `popup_open` — управляемое в зеркале и принадлежит содержанию во Vue, а нажатие на пилюлю означает одно и то же «попросить открыть и, когда режим это позволяет, повторить» в обеих формах. Внутри заголовок всегда — определённое состояние, никогда не заглушка «загружается», строки версий показываются сразу, а зависящие от пробы элементы (повтор, транспортная строка под задержкой, дополнительные подробности) присоединяются только когда их факты существуют.

`transport_tier` теперь — метка протокола в строке сводки под плашкой задержки, а не отдельная строка. Сторожевое значение `none` (и `unknown`) подавляет всю транспортную строку, что передаёт настольная оболочка, когда «connected» означает только то, что локальное лицо живо и описывать транспорт нечего. `region`, `asn` и `is_localhost` сохраняют свои факты во второй строке как `region · AS<n> · Local`; регион по-прежнему остаётся анализом на основе ASN, предоставленным вызывающей стороной — это изменение лишь переносит место отображения и не меняет ни вердикт, ни источник данных. `attempt_number` / `max_retries` / `countdown` заполняют строку повтора. `extra_details` добавляет строки хоста (конечная точка шлюза, реестр) после строк версий.

Столбец метаданных ограничен `min(200px, 45vw)` и выровнен по правому краю; метка протокола сохраняет ширину, ячейка сети усекается многоточием, а полная фраза остаётся читаемой через `title`. Во время подключения метка читается как `Probing...` и несёт цвет предупреждения. При стороже `none`/`unknown` вся транспортная строка подавляется (как и раньше); плашка задержки, если она есть, остаётся одна.

Чип задержки окрашивается по той же лестнице, что и вердикт деградации: `<= 120ms` и `<= 350ms` читаются как здоровые, `<= 900ms` носит оттенок предупреждения, и только более медленный круговой обход становится красным — панель со 100ms на медленном аплинке не неисправность.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    connectionStatus="connecting"
    transportTier="ws"
    latencyMs={42}
    attemptNumber={1}
    countdown={2}
    onRetry={() => {}}
    extraDetails={[{ key: "gateway", label: "Gateway", value: "gw-01.example" }]}
  />
);
```

```hikari rust
fn card_rows() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        connection_status: StatusBarConnection::Connecting,
        transport_tier: Some("ws".to_string()),
        latency_ms: Some(42.0),
        attempt_number: Some(1),
        max_retries: Some(3),
        countdown: Some(2.0),
        extra_details: vec![StatusBarExtraDetail {
            key: "gateway".to_string(),
            label: "Gateway".to_string(),
            value: "gw-01.example".to_string(),
            ..Default::default()
        }],
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {card_rows()} } }
```

Карточка выше — форма «факты приходят»: задержка со сводкой протокола под ней, бюджет повтора с обратным отсчётом и одна строка, предоставленная хостом. Строка соединения всегда заголовок; всё остальное появляется по мере того, как появляются его факты.

## Самостоятельная полоса, сжатие и отличия

`standalone` (по умолчанию `true`) оборачивает пилюлю в собственную полосу оболочки `footer.s-status-bar`, фиксированную у низа вьюпорта с z-index панели инструментов — это та форма, которую хочет слот `footer` оболочки. `standalone={false}` возвращает только пилюлю, чтобы хост, владеющий своим подвалом, посадил её в собственный бар.

`compact` сворачивает пилюлю до точки: без инлайнового текста состояния (постоянное направление — состояние едет в доступном имени) и строки версий переезжают в карточку. `inline_versions` показывает строки версий снова, даже пока сжато, — для широких подвалов, делящих полосу с центрированным переключателем; таблица стилей снова складывает их ниже 1024px, где побеждает ширина переключателя.

**[D]** Отличия зеркала, как их заявляет его собственный заголовок: `connectionInfo` уплощён в свойства, которые хост сливает; **нет таймера открытия/закрытия по наведению и нет сенсорного движка** — зеркало сохраняет семантику касания на `click` и позволяет хосту вести `popup_open` из собственных событий указателя; вспышка восстановления — управляемый флаг `recovered`, вычисляемый `status_bar_recover_flash`, а не внутренний таймер на 1200ms; обратный отсчёт повтора использует зеркалированный компонент цифр, но у ячейки версии нет зеркала бегущей строки, поэтому длинная идентичность ветки обрезается, а не прокручивается; имена регионов разрешаются через ключ i18n, затем через сырой код; а глифы lucide на стороне Vue отображаются на упакованные члены lucide, которые рисуют имена `MdiIcon`. Vue также сам читает хранилище сообщений состояния, тогда как зеркало принимает `actions` как элемент-слот.

```hikari tsx
import { HkStatusBar } from "@celestia-island/hikari";

export default () => (
  <HkStatusBar
    version="0.12.3"
    engineVersion="0.4.0"
    connectionStatus="connected"
    standalone={false}
    compact
    inlineVersions
    dataStatus="stale"
    dataLanes={[{ key: 1, label: "Providers list", lastOkAt: 1_700_000_000 }]}
    onRefreshData={() => {}}
  />
);
```

```hikari rust
fn compact_pill() -> VNode {
    let bar = StatusBar(StatusBarProps {
        version: "0.12.3".to_string(),
        engine_version: Some("0.4.0".to_string()),
        connection_status: StatusBarConnection::Connected,
        standalone: false,
        compact: true,
        inline_versions: true,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bar])
}
rsx! { div { {compact_pill()} } }
```

Карточка Vue — сжатая-но-инлайновая форма с вердиктом устаревших данных: жёлтый огонёк и действие перезапуска принадлежат каналу свежести Vue, который зеркало не несёт (у него нет свойств дорожки). Карточка Rust — та же пилюля без полосы, показывающая две строки, оставленные инлайн.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `version` | `String` | `"0.1.0"` | — |
| `engineVersion` | <code>String as PropType&lt;string &#124; null&gt;</code> | `null` | — |
| `panelBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `engineBuildHash` | <code>String as PropType&lt;string &#124; undefined&gt;</code> | `undefined` | — |
| `connectionStatus` | <code>String as PropType&lt; "connected" &#124; "degraded" &#124; "reconnecting" &#124; "disconnected" &#124; "connecting" &#124; "idle" &gt;</code> | `"disconnected"` | — |
| `connectionInfo` | <code>Object as PropType&lt;HkConnectionInfo &#124; null&gt;</code> | `null` | — |
| `standalone` | `Boolean` | `true` | — |
| `compact` | `Boolean` | `false` | — |
| `inlineVersions` | `Boolean` | `false` | — |
| `onRetry` | `Function as PropType<() => void>` | `undefined` | — |
| `latencyMs` | `Number` | `null` | — |
| `transportTier` | `String as PropType<string>` | `undefined` | — |
| `attemptNumber` | `Number` | `undefined` | — |
| `countdown` | `Number` | `undefined` | — |
| `extraDetails` | `Array as PropType< Array<{ key: string; icon?: unknown; label: string; value: string }> >` | `undefined` | — |
| `dataStatus` | <code>String as PropType&lt;"idle" &#124; "fresh" &#124; "stale"&gt;</code> | `undefined` | — |
| `dataLanes` | `Array as PropType<Array<{ key: number; label: string; lastOkAt: number }>>` | `undefined` | — |
| `onRefreshData` | `Function as PropType<() => void>` | `undefined` | — |
| `statusMessages` | <code>Array as PropType&lt;readonly HkStatusMessageRow[] &#124; undefined&gt;</code> | `undefined` | — |

### Rust

**Свойства** — `StatusBar`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `has_connection_info` | `Option<bool>` | `None` | Whether Vue's `connectionInfo` object exists (`None` derives it from the flattened fields; see the header's flattening delta). |
| `version` | `String` | `"0.1.0".to_string()` | The served panel version line (Vue default `"0.1.0"`). |
| `engine_version` | `Option<String>` | `None` | The engine's version line; `None` hides the engine row. |
| `panel_build_hash` | `Option<String>` | `None` | The panel's build stamp (merged once with `version`). |
| `engine_build_hash` | `Option<String>` | `None` | The engine's build stamp. |
| `connection_status` | `StatusBarConnection` | `StatusBarConnection::Disconnected` | Connection state. |
| `quality` | `Option<String>` | `None` | Probe quality (<code>excellent &#124; good &#124; fair &#124; unknown &#124; …</code>). |
| `latency_ms` | `Option<f64>` | `None` | Round-trip latency in ms. |
| `transport_tier` | `Option<String>` | `None` | Transport tier (`ws` / `http` / `none` / `unknown` …); `None` reads as `ws`, like Vue's `props.transportTier ?? info.tier ?? "ws"`. |
| `attempt_number` | `Option<u32>` | `None` | Retry attempt number (the retry row renders while connecting). |
| `max_retries` | `Option<u32>` | `None` | The retry budget (defaults to 3, like Vue). |
| `countdown` | `Option<f64>` | `None` | Countdown seconds until the next retry. |
| `region` | `Option<String>` | `None` | The probed network region code. |
| `asn` | `Option<u32>` | `None` | The probed AS number. |
| `is_localhost` | `bool` | `false` | The panel is a local one (no transport/region facts). |
| `standalone` | `bool` | `true` | Render the shell's own `footer.s-status-bar` band (Vue default true); `false` renders the tag alone for a host that owns its footer. |
| `compact` | `bool` | `false` | Collapse the pill to the bare dot (the version rows move into the details card via the sheet's `[data-compact]` rule). |
| `inline_versions` | `bool` | `false` | Keep the version rows inline even when `compact` — the sheet's `[data-compact][data-inline-versions]` rule shows what `[data-compact]` alone hides, and folds them back below 1024px (the mirrored sheet carries the fold). |
| `extra_details` | `Vec<StatusBarExtraDetail>` | `[]` | Extra rows appended after the version rows. |
| `popup_open` | `bool` | `false` | CONTROLLED details-card visibility (Vue: `popupOpen`). |
| `popup_touch_opened` | `bool` | `false` | Whether the open card was opened by a TAP — Vue uses it to close on an outside tap instead of the mouseleave timer (touch has no hover model). |
| `popup_anchor` | `Option<PopoverAnchorRect>` | `None` | The trigger rect to anchor the card against (`feedback::popover::anchor_rect_from_element_id` measures one by id). |
| `recovered` | `bool` | `false` | CONTROLLED recovery-flash flag (Vue: the `recovering` ref); see `status_bar_recover_flash`. |
| `actions` | `Option<Element>` | `None` | The host's action cluster for the card's header row (Vue: the `actions` slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry requested (Vue: `props.onRetry`). |
| `on_popup_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired card state (Vue: the popover's `update:modelValue`, plus the hover/tap engines the mirror leaves to the host). |

<!-- api:end -->

## Доступность

- Пилюля — элемент `role="button"` с `tabindex="0"` и `aria-label`, описывающим состояние соединения; в компактном режиме эта подпись ещё и место, где живёт текст состояния, поэтому точка никогда не остаётся единственным носителем смысла. Это имя проговаривает и слово деградации («Соединение ухудшено · 0.12.3»): жёлтая точка сама по себе оставила бы пользователя скринридера с цветом и без вердикта.
- Ячейки версий несут атрибуты `title` с полным текстом, поэтому обрезанная идентичность ветки всё равно читаема при наведении и скринридером, который читает title, даже там, где бегущая строка иначе прокручивала бы её.
- Обратный отсчёт в строке повтора — общая прокручивающаяся цифра и декоративен так же, как обратный отсчёт экрана идентификации, — бюджет повтора назван словами рядом с ним.
- Карточка подробностей — поверхность поповера, привязанная к пилюле, а не модальное окно: она не запирает фокус и не блокирует страницу. Хост, который открывает её по касанию, должен также обеспечить закрытие касанием снаружи, потому что у зеркала нет собственного таймера закрытия по наведению.
- Полоса `position: fixed` внизу с z-index панели инструментов; резервирование её высоты через оболочку (заполненный слот `footer` или `footer_height`) — вот что держит последние строки содержимого из-под неё.
- Вердикт данных страницы — когда хост его поставляет — никого не перевешивает: разъединённое соединение красное, а соединяющееся янтарное в любом случае, а вердикт устаревания показывается только на иначе здоровом огне, поэтому огонь никогда не лжёт о соединении, сообщая об устаревших данных. Деградировавший канал сохраняет свой вердикт по той же причине: дорожка данных страницы не может снова сделать зелёным работающий, но медленный канал.

## Связанные компоненты

- [AdminShell](./admin-shell.md) — рамка, чей слот `footer` сажает эту полосу, и компонент, который резервирует высоту полосы под прокручиваемым телом.
