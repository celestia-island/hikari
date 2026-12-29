---
title: Режимы входа
icon: git-fork
component:
  layer: layer3
  group: auth-identity
  order: 604
  vue: HkLoginFlow
  parent: login-flow
---

# Режимы входа

Hikari поставляет один поток входа (`HkLoginFlow`) и три элемента вокруг него, которые позволяют каждому фронтенду Celestia монтировать один и тот же интерфейс входа из документа политики входа сервера: адаптер обнаружения, экран передачи и строки каналов, способные становиться настоящими ссылками.

```mermaid
flowchart LR
  D[Документ политики входа] --> A[hkLoginPlanFromDiscovery]
  A -->|local / federated| F[HkLoginFlow]
  A -->|relay| S[HkAuthHandoff status=redirecting]
  S --> R[Центральный вход]
  R -->|callback| C[HkAuthHandoff status=completing]
  C -->|успех| O[HkAuthHandoff status=success]
  C -->|ошибка| X[HkAuthHandoff status=failed / expired]
```

## Три режима

| Режим | Форма пароля | Строки провайдеров | Что монтирует хост |
| --- | --- | --- | --- |
| `local` | Один канал учётных данных | Все входы видов, отличных от `oauth` (сейчас `passkey`, `custom`) | `HkLoginFlow` с одним каналом, без группы сегментов |
| `federated`, `password: true` | Один канал учётных данных | Все методы (`oauth`, `passkey`, `custom`) под формой | `HkLoginFlow` с одним каналом |
| `federated`, `password: false` | Нет | Каждый метод становится своим каналом `sso` | `HkLoginFlow` с каналом на каждый метод |
| `relay` | Нет | Нет | **Без `HkLoginFlow`** — `HkAuthHandoff` выполняет переход на центральный вход |

## Адаптер обнаружения

`loginDiscovery.ts` — набор чистых функций: без реактивности, без запросов, без сборки URL. Типы соответствуют документу поле в поле (`version`, `mode`, `password`, `methods[]`, `relay`).

```tsx
import {
  hkLoginPlanFromDiscovery, hkRelayEntryHref,
  HkAuthHandoff, HkLoginFlow,
} from "@celestia-island/hikari/vue";

const plan = hkLoginPlanFromDiscovery(policy, {
  credentialsKey: "cloud",          // по умолчанию "cloud"
  credentialsLabel: "Celestia",     // необязательная подпись сегмента
  divider: "Другие способы входа",  // необязательно; без него не отображается
});
const channel = ref(plan.defaultChannel ?? "");
```

| Экспорт | Результат |
| --- | --- |
| `hkLoginPlanFromDiscovery(doc, copy?)` | `{ mode, channels, defaultChannel }`; в режиме relay `channels` — это `[]`, а `defaultChannel` — `null` |
| `hkRelayEntryHref(doc, returnTo?)` | `null` вне режима relay; иначе URL точки входа, адрес возврата добавляется только если это путь того же источника |
| `hkIsSameOriginPath(raw)` | `true` для `/x`; `false` для `//host`, `/`, относительных и абсолютных URL, а также для любого пути с обратной косой чертой, управляющим символом или форматирующим символом, меняющим отображение (то же правило, что kirino применяет к целям навигации) |

Неизвестные типы методов и методы с пустым `id` игнорируются — адаптер никогда не выбрасывает исключение на документе, который не понимает.

## Экран передачи

`HkAuthHandoff` — экран входа, не являющийся формой: заставка режима relay, обмен callback и конечные состояния. Построен на `HkAuthScreen` и использует грамматику карточки входа (логотип, заголовок, описание).

```tsx
<HkAuthHandoff
  status={state}                 // "redirecting" | "completing" | "success" | "failed" | "expired"
  logoSrc="/logo.svg"
  href={entryHref ?? undefined}  // redirecting: цель перехода
  delayMs={600}
  onRedirect={(href) => allow(href)}  // верните false, чтобы отменить
  onRetry={() => restart()}
  onBack={() => router.push("/login")}
/>
```

| Свойство | По умолчанию | Действие |
| --- | --- | --- |
| `status` | обязательно | Спиннер и вежливая live-область для `redirecting` / `completing`; `role="alert"` для `failed` / `expired` |
| `title` / `description` | `undefined` | Переопределяет текст состояния из `hikari::authHandoff.*`; описание по умолчанию отсутствует |
| `logoSrc` | `undefined` | Без логотипа |
| `href` | `undefined` | Если задан, компонент выполняет переход после `delayMs`; иначе хост переходит по `redirect` |
| `delayMs` | `0` | Сколько показывать заставку перед переходом |
| `actions` | `["back"]` для `failed` / `expired`, `[]` иначе | Встроенные кнопки; слот `actions` заменяет их |

События: `redirect(href)`, `retry()`, `back()`. Слоты: `header`, `footer` (передаются в `HkAuthScreen`), `actions`.

## Коды ошибок входа

Каждый фронтенд, завершающий цикл OAuth / OIDC, получает код ошибки по сети — от провайдера (`access_denied`, `invalid_scope`, …) или собственный код relay (`unlinked`, `already_linked`, …). hikari поставляет одну таблицу для обоих, поэтому пользователь читает предложение одного и того же вида, на каком бы уровне ни произошёл сбой:

```tsx
import { oauthErrorCodeFromQuery, oauthErrorLine, oauthErrorText, useI18n } from "@celestia-island/hikari";

const { t } = useI18n();
const code = oauthErrorCodeFromQuery(window.location.search);   // reads `error`, then `oauth_error`
const text = oauthErrorText(code, t);                           // a sentence, in the app's locale
```

| Экспорт | Результат |
| --- | --- |
| `OAUTH_ERROR_CODES` | набор RFC 6749 §4.1.2.1: `invalid_request`, `unauthorized_client`, `access_denied`, `unsupported_response_type`, `invalid_scope`, `server_error`, `temporarily_unavailable` |
| `OIDC_ERROR_CODES` | дополнения из OpenID Connect Core §3.1.2.6: `login_required`, `consent_required`, `interaction_required`, `account_selection_required`, `registration_not_supported` |
| `TOKEN_ENDPOINT_ERROR_CODES` | набор RFC 6749 §5.2, который relay пересылает из обмена токенами, выполняемого им на стороне сервера: `invalid_client`, `invalid_grant`, `unsupported_grant_type` |
| `JAR_ERROR_CODES` | набор RFC 9101 §7 для подписанных объектов запроса — ровно четыре, и это всё, что тот раздел определяет: `invalid_request_uri`, `invalid_request_object`, `request_not_supported`, `request_uri_not_supported` |
| `BEARER_ERROR_CODES` | набор RFC 6750, который ресурс, защищённый bearer-токеном, возвращает во время передачи: `invalid_token`, `insufficient_scope` |
| `OIDC_REQUEST_NOT_SUPPORTED_CODE` | `request_not_supported_oidc` — вариант написания OpenID Connect для `request_not_supported` из RFC 9101. Оба есть в таблице; вариант OIDC вынесен в отдельное пространство имён, потому что семейство `hikari::oauthError.*` не может держать один ключ дважды |
| `HIKARI_HANDOFF_ERROR_CODES` | собственные причины передачи семейства — **весь** словарь значений по сети, который бэкенд ayane записывает в `?oauth_error=`: `denied`, `state`, `code`, `binding`, `mismatch_provider`, `token`, `identity`, `unreachable`, `unlinked`, `already_linked`, `link_failed`, `store`, `unconfigured`, `unknown_provider`, `not_configured` |
| `KNOWN_OAUTH_ERROR_CODES` | объединение всего перечисленного выше — 37 кодов, без дубликатов |
| `oauthErrorText(code, t?)` | читаемое предложение; на английском, если переводчик не передан. Небрежные написания по сети (`" access_denied "`, `"Access_Denied"`) сводятся к своему коду |
| `oauthErrorLine(code, t?)` | то же предложение, что и `oauthErrorText` (псевдоним — исходное написание доступно из `oauthErrorCodeLabel` для хостов, которые хотят его логировать) |
| `oauthErrorKey(code)` | ключ `hikari::oauthError.*`, стоящий за этим предложением |
| `oauthErrorCodeLabel(code)` | код в исходном виде, как его должен печатать экран (пусто для `""` / `null` / `undefined`) |
| `oauthErrorCodeFromQuery(query)` | код из callback-URL: сначала `error`, затем `oauth_error` |

Три набора RFC, стоящие за перенаправлением, нужны потому, что relay на стороне сервера их **пересылает**: он сам выполняет обмен кодом, поэтому ответ провайдера §5.2 никогда не доходит до браузера как перенаправление — relay повторно испускает его в собственном поле `error`. То же верно для отказа JAR (§9101) и для вызова с bearer-защитой, выполняемого во время передачи (§6750). Код, приходящий таким путём, — реальное значение по сети, а не причуда сервера, поэтому все три читаются как предложения, а не как «Неизвестная ошибка входа».

У каждого кода есть своё предложение во всех 11 языках. **Неизвестный код обрабатывается отказоустойчиво (fail-open), но не проглатывается**: отображается общее предложение *с сохранением кода* — «Неизвестная ошибка входа (xyz123)» — потому что обращение в поддержку, в котором назван код, позволяет поставить диагноз, а сообщение «произошёл сбой» — нет. Ни в одном предложении нет плейсхолдера `{code}`: код дописывает сама функция, поэтому всё работает с собственным `t()` hikari, который ничего не интерполирует. Отобразите предложение на экране передачи, передав его как `description`:

```tsx
import { HkAuthHandoff, oauthErrorCodeFromQuery, oauthErrorLine, useI18n } from "@celestia-island/hikari";

export default () => {
  const { t } = useI18n();
  const code = oauthErrorCodeFromQuery(window.location.search);
  return (
    <HkAuthHandoff
      status="failed"
      description={oauthErrorLine(code, t)}
      onBack={() => { window.location.assign("/login"); }}
    />
  );
};
```

Когда таблица не знает кода, сообщайте исходное значение из `oauthErrorCodeLabel(code)` (или отправьте `code` в свой репортер ошибок) — это та половина, которую общее предложение дать не может.

## Строки-ссылки

`HkAuthChannelListEntry` — и передающий её `HkLoginSsoChannel` — может содержать `href`. Тогда строка отображается как настоящая `<a href>`: клик средней кнопкой и Ctrl-клик работают, краулеры видят цель. `select(key)` (или `sso-click`) по-прежнему срабатывает первым, и переход никогда не блокируется. Отключённая ссылка не имеет `href`, пропускается как отключённая кнопка и несёт `aria-disabled="true"`. Без `href` строка остаётся `<button type="button">`, как и раньше.

## Обязанности хоста

- Проверяйте документ политики входа на сервере; hikari доверяет тому, что ему передали.
- В режиме relay не монтируйте `HkLoginFlow` — монтируйте `HkAuthHandoff`.
- Передавайте в качестве адреса возврата только пути того же источника; используйте `hkIsSameOriginPath` или собственный список разрешений.
- `href` строк тоже должен быть путём того же источника (документ проверяется на сервере); hikari его не проверяет.

## Встроенная строка центрального поставщика идентичности

У центрального поставщика идентичности (`provider: "erp"` в документе политики входа) нет в протоколе собственного имени и значка, поэтому каждый хост придумывал свои — голый `erp` в строке или вручную набранный «Celestia ID» без значка. hikari предоставляет оба значения по умолчанию:

- **Имя** — `hkCentralAuthName()` или тот самый `t(HK_CENTRAL_AUTH_NAME_KEY, HK_CENTRAL_AUTH_NAME_EN)`, который вы написали бы вручную (`hikari::loginFlow.providerCelestiaAuth`, есть во всех 11 языках). Предпочитайте `hkCentralAuthName()`: она читает собственный языковой контекст hikari, поэтому имя остаётся переведённым даже в хосте, чей каталог i18n не объединяет ключи `hikari::`. Вызывайте её в рендере или в `computed`, но не на уровне модуля.
- **Значок** — `hkCentralAuthMarkSrc`, встроенный data URI WebP размером 64×64. Выводите его в 16×16; в исходнике заложены поля, дающие тот же оптический размер, что и у соседних глифов.

Настройка оператора всегда важнее: `label` или `icon` поставщика, заданные в конфигурации развёртывания, не заменяются. Встроенное имя берётся только когда метка выродилась в id (`hkProviderLabelIsId`), встроенный значок — только когда сервер его не прислал. Развёртывание, где этот поставщик не настроен, не меняется — по умолчанию при самостоятельном размещении остаются локальные логин и пароль.

Из hand-off следует ещё одно правило отображения: у канала перенаправления (sso) второй ступени обычно нет, поэтому `step="verify"` на нём показывает тело учётной записи как защитный вариант. Если хост получил список факторов через hand-off OAuth и передаёт `verifyFactors`, канал sso отрисовывает ступень проверки так же, как канал с учётными данными, — иначе развёртывание «только SSO» с MFA зайдёт в тупик.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->
