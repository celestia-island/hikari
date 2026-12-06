---
title: Передача авторизации
icon: log-out
component:
  layer: layer3
  group: auth-identity
  order: 30
  vue: HkAuthHandoff
---

# AuthHandoff Передача авторизации

`HkAuthHandoff` — это экран входа, который **не** является формой: заставка перенаправления перед тем, как браузер уходит на центральный вход, состояние «завершение» во время обмена на колбэке и четыре конечных состояния — успех, ошибка, истечение, запрет. Это грамматика карточки авторизации (логотип, название, описание), смонтированная на [AuthScreen](./auth-screen.md) и целиком управляемая одним свойством `status`.

- Обращайся к нему везде, где у шага входа нет полей: перенаправление при едином входе, обработчик OAuth-колбэка, страница, на которую пользователь попадает после того, как обмен токена уже завершён.
- Это **управляемый** компонент: он не строит URL и не читает токен. Хост передаёт `href` (или переходит сам по событию `redirect`) и решает, что значит `retry` и `back`.
- Поверхность с полями — это [AuthCard](./auth-card.md); этот компонент всегда рисует только статус.

Этот компонент **только для Vue** — в Rust-крейте нет зеркала `AuthHandoff`.

## Импорт

```tsx
import {
  HkAuthHandoff,
  type HkAuthHandoffAction,
  type HkAuthHandoffStatus,
} from "@celestia-island/hikari";
```

`status` — единственное обязательное свойство; всё остальное имеет значение по умолчанию, и именно значения по умолчанию делают компонент самодостаточным: `title` откатывается к тексту статуса из бандла `hikari::authHandoff.*`, `delayMs` равен `0`, а `actions` откатывается к `["back"]` для `failed` / `expired` / `forbidden` и к отсутствию кнопок для остальных трёх состояний.

## Шесть состояний

`status` равен `"redirecting" | "completing" | "success" | "failed" | "expired" | "forbidden"`, и он определяет три независимые вещи:

- **текст** — заголовок по умолчанию берётся из бандла ("Redirecting to sign-in…", "Completing sign-in…", "Signed in", "Sign-in could not be completed", "Your session expired. Sign in to continue.", "You do not have access to this page"). Переданный `title` полностью его заменяет; переданный `description` добавляет строку под ним.
- **живой регион** — `redirecting` и `completing` переходные: корень — `role="status"` с `aria-live="polite"`, несёт класс `is-transient`, а в теле рисуется центрированный спиннер. `success`, `failed`, `expired` и `forbidden` конечные: спиннера нет, а три состояния отказа переключают корень на `role="alert"`.
- **тело** — спиннер для переходных состояний; значок успеха (помеченный тем же текстом из бандла) для `success`, и только когда также передан `title`; в остальных случаях строка действий.

Корень также несёт `hk-auth-handoff--<status>`, поэтому таблицы стилей хоста могут адресовать отдельное состояние. Описание отказа (ошибка, истечение, запрет) не рендерится как подзаголовок: оно рендерится как ошибка [Alert](./alert.md) с выключенным живым регионом, потому что корень уже владеет объявлением.

### `forbidden` — вход выполнен, но доступа сюда нет

`forbidden` — состояние для вызывающего, который **уже вошёл** и всё равно не может открыть эту поверхность: страница только для администраторов, чужой тенант, возможность, которой нет в тарифе. Он намеренно использует ту же оболочку и ту же грамматику карточки, что и `failed` (один компонент, без второй поверхности «доступ запрещён»), и следует грамматике ошибок семейства: заголовок, читаемая строка, действие восстановления. Набор действий по умолчанию — `["back"]`: повтор не может выдать разрешение, поэтому повтор — это явный выбор хоста (`actions={["retry", "back"]}`) для отказов, которые действительно снимаются со второй попытки.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <HkAuthHandoff
    status="forbidden"
    title="Administrators only"
    description="This page needs the admin role. Ask a workspace owner to grant it."
    onBack={() => { window.location.assign("/"); }}
  />
);
```

Отказ, пришедший кодом провайдера, читается лучше с общей таблицей: `description={oauthErrorLine(code, t)}` (см. [режимы входа](./layer3/login-modes.md#sign-in-error-codes)).

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={stack}>
    <HkAuthHandoff status="redirecting" title="Redirecting to sign-in…" />
    <HkAuthHandoff status="completing" title="Completing sign-in…" />
  </div>
);
```

Поскольку оболочка задаёт `min-height: 100dvh`, каждая карточка в этой колонке — блок размером со страницу; хост монтирует одновременно ровно одну из них и складывает их только в таком документе, как этот.

## Контракт перенаправления

`redirecting` — единственное состояние, которое действует само. При монтировании — и снова при каждом изменении `status`, `href` или `delayMs` — компонент взводит таймер на `delayMs` миллисекунд, а затем:

1. испускает `redirect` с целью (`href` или пустой строкой, если он не был передан);
2. читает, что вернул обработчик. `emit()` не может вернуть значение обратно, поэтому сырой слушатель вызывается напрямую из vnode компонента, и **`false` — это вето** — обработчик должен `return false`, чтобы отменить;
3. если никто не наложил вето и `href` был задан, присваивает `window.location`.

Без `href` компонент ничего не открывает, и перемещение выполняет хост в своём обработчике `redirect`. Таймер очищается при размонтировании, поэтому заставка, с которой ушли, не сработает позже.

`[D]` Вето `redirect` работает только при напрямую возвращённом `false`: обработчик, написанный как стрелочная функция с блочным телом и ничего не возвращающая, вето не накладывает, а обработчик, зарегистрированный обёрткой, которая проглатывает возвращаемое значение, тоже теряет право вето.
```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const target = ref("/login");
const note = ref("Navigation is vetoed below, so this panel stays put.");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkAuthHandoff
      status="redirecting"
      href={target.value}
      delayMs={60000}
      description={note.value}
      onRedirect={(href: string) => {
        note.value = `Would have navigated to ${href}`;
        return false;
      }}
    />
  </div>
);
```

В примере используется большой `delayMs`, чтобы предпросмотр не переходил со страницы посреди чтения; именно вето удерживает его на экране после срабатывания таймера.

## Действия, слоты и глаголы retry/back

`actions` — это список встроенных кнопок в порядке рендеринга, берущихся из `"retry" | "back"`. Каждая становится [Button](./button.md) с подписью из бандла ("Try again" / "Back to sign in"); первая читается как `primary` только в форме по умолчанию для ошибки/истечения/запрета, всё остальное — `secondary`.

Слот `actions` имеет полный приоритет: когда хост его предоставляет, встроенный список не рендерится вовсе. `header` и `footer` передаются оболочке — так брендовая полоса или набор ссылок присоединяется к странице передачи.

`retry` и `back` — обычные события. Что они означают — целиком решение хоста: retry обычно повторяет обмен, back обычно ведёт на страницу входа.

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");
const trail = ref("no action yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <div style={{ display: "flex", gap: "8px" }}>
      <button type="button" onClick={() => { status.value = "failed"; }}>failed</button>
      <button type="button" onClick={() => { status.value = "expired"; }}>expired</button>
      <button type="button" onClick={() => { status.value = "forbidden"; }}>forbidden</button>
      <span>{trail.value}</span>
    </div>
    <HkAuthHandoff
      status={status.value}
      description="The provider did not return a usable assertion."
      onRetry={() => { trail.value = "retry"; }}
      onBack={() => { trail.value = "back"; }}
    />
  </div>
);
```

## The screen is optional

The component brings its own screen by default: `HkAuthScreen` around the card, which is where the `min-height: 100dvh`, the header strip and the footer come from. A host that **already** owns the page — an app shell with its own `<main>`, a login page that wraps the card in its own `AuthScreen`, a stage that swaps hand-off states in place — passes `screen={false}`; leaving the default on nests two shells, which is two `100dvh` rows and a second `<main>` landmark in one document (celestia-erp #403 R2/R3: 996px of page in a 900px viewport).

`screen={false}` renders the card and nothing else:

- the same state root — `hk-auth-handoff--<status>`, the `is-transient` class, `role="status"` / `role="alert"` and the polite live region — so every status, action and announcement behaves exactly as it does on the full screen;
- **no** `HkAuthScreen`, therefore **no** `<main>`, no header strip, no footer and no `100dvh` of its own; the card is the only element the component renders;
- the `header` and `footer` slots are not rendered — there is no shell to feed, so that chrome belongs on your screen. The `actions` slot still lands, because it belongs to the card.

The live region stays the card's own: the card is the element that changes when `status` changes, so the host screen needs none — and must not wrap a second one around it, or every flip is announced twice.

```hikari tsx
import { HkAuthHandoff, HkAuthScreen } from "@celestia-island/hikari";
import { ref } from "vue";

const status = ref<"failed" | "expired" | "forbidden">("failed");

export default () => (
  <HkAuthScreen>
    {{
      header: () => <strong>Workspace</strong>,
      default: () => (
        <HkAuthHandoff status={status.value} screen={false} onBack={() => { /* route away */ }} />
      ),
    }}
  </HkAuthScreen>
);
```

The same shape inside a host shell that brings its OWN landmark is the erp case — the host's `<main>` is the only one on the page:

```hikari tsx
import { HkAuthHandoff } from "@celestia-island/hikari";

export default () => (
  <main class="app-stage">
    <HkAuthHandoff status="forbidden" screen={false} description="This page needs the admin role." />
  </main>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `status` | `String as PropType<HkAuthHandoffStatus>` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `href` | `String` | `undefined` | — |
| `delayMs` | `Number` | `0` | — |
| `actions` | `Array as PropType<readonly HkAuthHandoffAction[]>` | `undefined` | — |
| `screen` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `redirect` | `string` |
| `retry` | — |
| `back` | — |

<!-- api:end -->

## Доступность

- Живой регион находится на корне карточки, и его вежливость следует за статусом: `polite`, пока состояние переходное, ничего дополнительного при успехе и `role="alert"` (неявно assertive) для ошибки, истечения и запрета. Описание при ошибке намеренно **не** открывает второй живой регион — встроенное в него предупреждение об ошибке имеет `ownsLiveRegion={false}` — поэтому смена состояния объявляется один раз.
- `role="status"` и `role="alert"` берутся у одного и того же элемента во всех состояниях, поэтому смена статуса — это одновременное изменение роли и текста элемента. Хосты, меняющие `status` у смонтированного экземпляра, получают одно объявление на изменение; хост, перемонтирующий на каждый статус, получает каждый раз новый регион.
- Логотип по построению декоративный: это `<img>` с `alt=""` и `aria-hidden="true"`, поэтому он никогда не соперничает с названием за доступное имя карточки.
- Значок успеха — обычный текст внутри карточки, а не живой регион, поэтому он объявляется только как часть тела карточки, когда до него доходят фокус или порядок чтения.
- Кнопки действий — обычные кнопки в порядке чтения после тела. Управления фокусом нет: при монтировании ничто не получает фокус, а при размонтировании ничто не восстанавливается, поэтому хосту, который переходит императивно, стоит подумать о том, куда попадёт фокус на целевой странице.
- Спиннер, который рисуют переходные состояния, — это `<div>` без роли и без текста: он декоративный, а объявление идёт от собственного живого региона карточки. Пока перенаправление в ожидании, у карточки нет состояния «занято».
- Таймер перенаправления невидим для вспомогательных технологий — ничто не объявляет «переход через N секунд». Хост, которому это нужно, должен сам рендерить обратный отсчёт в `description` и держать `delayMs` с ним в такт.

## Связанные компоненты

- [AuthScreen](./auth-screen.md) — оболочка, на которой построен этот экран.
- [AuthCard](./auth-card.md) — та же грамматика карточки для поверхности, у которой есть поля.
- [Alert](./alert.md) — строка ошибки, которую передача при ошибке, истечении или запрете рендерит для своего описания.
- [режимы входа](./layer3/login-modes.md#sign-in-error-codes) — таблица кодов ошибок RFC 6749 / OIDC и `oauthErrorText`.
- [Button](./button.md) — кнопка, в которую превращаются встроенные действия `retry` / `back`.
