---
title: Карточка подтверждения MFA
icon: shield-user
component:
  layer: layer3
  group: auth-identity
  order: 602
  vue: HkMfaVerifyCard
  rust: MfaVerifyCard
  parent: login-flow
---

# MfaVerifyCard Карточка подтверждения MFA

- Монтируй её отдельно, когда поверхность владеет собственной рамкой, или передай `bare`, когда рамка хоста уже есть; [LoginFlow](./login-flow.md) использует голую форму, чтобы карточка вокруг неё никогда не растворялась.
- Карточка ведёт второй фактор, который объявляет бэкенд; первым занимается [SignInCard](./sign-in-card.md), а список альтернативных точек входа — [AuthChannelList](./auth-channel-list.md).
- Отличается от карточки учётной записи: она подтверждает фактор, а не имя и пароль, и не держит никакого собственного знания о бэкенде.

## Импорт

```tsx
import { HkMfaVerifyCard, type HkMfaFactor } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MfaVerifyCard, MfaProof, MfaStep
use hikari_components::prelude::*; // MfaVerifyCardProps, rsx!, VNode
```

Форма Rust — обычная функция, `MfaVerifyCard(MfaVerifyCardProps { … })`. `factors` — список объявленных видов; `HkMfaFactor` — объединение `"passkey" | "totp" | "sms" | "password"`, а на стороне Rust те же слоты — `MfaStep::{Otp, Recovery}`.

## Выбор фактора и поле доказательства

`factors` — объявленная лестница. Неизвестные виды отфильтровываются, а карточка выбирает стартовый фактор в порядке лестницы — passkey, затем TOTP, затем SMS, затем пароль, — поэтому фактор, устойчивый к фишингу, всегда ведёт, когда он есть. Пустой список рендерит карточку без выбора, а не мёртвую карточку, а `showFactorPicker={false}` — правильное решение, когда развёртывание объявляет ровно один фактор: выбор из одного варианта над полем — декорация.

`passkey` подтверждается пустой строкой (церемония WebAuthn — дело хоста, и она остаётся на стороне потребителя); `totp` и `sms` — строки кода из шести ячеек, причём `sms` дополнительно получает разделённую форму 3+3 и действие повторной отправки; `password` — текстовое поле, намеренно последнее — выбор-запасной вариант, никогда не подсвеченный по умолчанию, когда есть что-то сильнее. Отправка блокируется, пока усечённое доказательство не достигает шести символов, и защита также блокирует при `loading` или `disabled`.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["passkey", "totp", "sms", "password"]} accountName="ada" />
    <HkMfaVerifyCard factors={["sms"]} accountName="ada" showFactorPicker={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            sms: true,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
        }
    }
}
```

Выбор зеркала предлагает два своих шага под собственными локализованными подписями (`Verification code` / `Recovery code`), где глифы `ClockOutline` и `FileEdit` замещают `KeyRound` и `FilePenLine` из Vue; `sms` в карточке Rust несёт разделитель и строку повторной отправки ровно как ветвь `sms` во Vue. Скелетон ниже показывает, как карточка Vue выводит собственную копию заголовка, — и почему формулировка выбора фактора — часть контракта:

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard
      factors={["totp"]}
      accountName="ada"
      title="One more step"
      subtitle="Open your authenticator app and enter the code"
    />
  </div>
);
```

```hikari rust
rsx! {
    MfaVerifyCard {
        step: MfaStep::Otp,
        account_name: "ada".to_string(),
        title: Some("One more step".to_string()),
        subtitle: Some("Open your authenticator app and enter the code".to_string()),
    }
}
```

Переопределения `title` / `subtitle` побеждают выведенную копию дословно, а на стороне Rust присутствующее переопределение используется как есть, даже когда это пустая строка. Строка заголовка зеркала — из `AuthCard`, та же, что рендерит [SignInCard](./sign-in-card.md).

## Ошибки, повторная отправка и поток с двумя доказательствами

У карточки **нет собственного свойства ошибки**: на стороне Vue единственная поверхность предупреждения — `passkeyRetryHint`, предупреждающий алерт под действием passkey (неудачная церемония в рамках области подталкивает к другим записям выбора). Отклонённый код должен отрисовать хост — напиши сообщение над карточкой или в собственный баннер хоста, затем вызови экспонируемый карточкой `clearProof()`, чтобы следующая попытка началась с пустого поля. `resending` подменяет подпись повторной отправки (только в ветви SMS) на глагол занятости.

Учётные записи с двумя доказательствами передают `proven`: доказанный вид носит маркер успеха, не может быть выбран повторно, а выведенные заголовок и подзаголовок карточки переключаются на формулировку «одна проверка осталась».

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "380px" };

export default () => (
  <div style={frame}>
    <HkMfaVerifyCard factors={["totp", "sms"]} accountName="ada" passkeyRetryHint="Your authenticator did not respond — try another method" />
    <HkMfaVerifyCard factors={["totp", "sms"]} proven="totp" accountName="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:380px",
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            error_code: Some("invalid_code".to_string()),
        }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            resending: true,
            resend_remaining: Some(30),
        }
    }
}
```

`[D]` Формы различаются тем, где рендерится отказ. Зеркало владеет полосой ошибки: текст хоста через `error` (он побеждает) или серверный код через `error_code`, отображаемый прощающе — `invalid_code`, `invalid-code` и `INVALID_CODE` называют одну и ту же ошибку — на неверный код, истёкший срок, превышение частоты, блокировку, сеть и общий случай, так что отказ никогда не бывает безмолвным. У Vue такой полосы нет; его единственный алерт — предупреждение о passkey выше.

`[D]` Они различаются и тем, что может сказать вторая карточка. Vue закрепляет уже доказанный фактор через `proven`; зеркало моделирует ту же идею как двухшаговый автомат — код восстановления *и есть* запасное доказательство, — поэтому у него нет свойства `proven`, нет формулировок второго шага и нет маркера успеха. Пауза повторной отправки на стороне Rust управляется хостом: в компоненте без состояния нет таймера, поэтому карточка принимает `resend_remaining` как управляемое число и только форматирует его (`Resend in 30s`), а хост его уменьшает.

На стороне Rust карточка **не** держит внутреннего состояния, и это другая половина компромисса. Vue владеет выбранным фактором и обоими полями доказательства и экспонирует `clearProof()` / `focusPassword()` / `selectedFactor()` через ref компонента; зеркало принимает `step`, `code` и `recovery_code` как свойства и сообщает о каждом изменении (`on_step_change`, `on_code_change`, `on_recovery_change`), поэтому очистка отклонённого доказательства — это запись свойства, а не вызов ref, а `autofocus` отброшен из-за отсутствия операции фокуса.

## Голое тело внутри рамки хоста

`bare` рендерит только тело шага повышения — выбор, полосу ошибки, поле доказательства, отправку и возврат — без карточной рамки и без заголовка. [LoginFlow](./login-flow.md) — потребитель, которому это нужно: его переход «учётная запись → проверка» — подмена внутри одной карточки, поэтому копия заголовка приходит от хоста, а рамка остаётся на месте. Тело рендерится фрагментом, чтобы блок `.s-auth-form` хоста продолжил владеть столбцовым ритмом, а `bare` читается один раз при настройке — переключай его перемонтированием.

```hikari tsx
import { HkMfaVerifyCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "380px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Verify account</h2>
    <HkMfaVerifyCard bare factors={["totp", "password"]} accountName="ada" autofocus />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:380px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Verify account" }
        MfaVerifyCard {
            step: MfaStep::Otp,
            account_name: "ada".to_string(),
            code: "123456".to_string(),
            on_back: Some(event_handler(move |_unit: ()| {})),
        }
    }
}
```

`[D]` В зеркале нет переключателя `bare`: оно всегда собирает `AuthCard`, поэтому Rust-карточка в этой паре приносит свой заголовок внутрь рамки хоста, а тело Vue — нет. Обратный вызов Rust выше прикреплён, чтобы показать форму проводки — `on_back` получает unit-событие, — и снимок, который он производит, его никогда не исполняет.

`autofocus` ставит фактор **на сцену**, когда карточка монтируется и всякий раз, когда меняется выбор: поле доказательства для ветвей кода и пароля, действие passkey для ветви, у которой поля нет вовсе. Это существует потому, что карточка, фокусировавшая только текстовые поля, оставляла каретку на `<body>` для учётной записи только с passkey, и хост, подменяющий этой карточкой другое тело, не имел куда передать фокус.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `factors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `proven` | `String` | `undefined` | — |
| `accountName` | `String` | `""` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `resending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `autofocus` | `Boolean` | `false` | — |
| `showFactorPicker` | `Boolean` | `true` | — |
| `bare` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `verify` | `HkMfaFactor, string` |
| `resend` | — |
| `back` | — |

### Rust

**Свойства** — `MfaVerifyCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `step` | `MfaStep` | `MfaStep::Otp` | The proof on stage (Vue: the local `selected` ref, controlled here). |
| `code` | `String` | `""` | The OTP code (Vue: `code`). |
| `recovery_code` | `String` | `""` | The recovery code (Vue owns this in `password` for its non-code arm). |
| `account_name` | `String` | `""` | The account being verified — drives the "verifying {name}" subtitle (Vue: `accountName`). |
| `title` | `Option<String>` | `None` | Title override; unset keeps the bundle's verify wording. |
| `subtitle` | `Option<String>` | `None` | Subtitle override; unset keeps the account-aware derivation. |
| `logo` | `Option<Element>` | `None` | Card header logo (Vue: the `logo` slot — see the `logoSrc` delta). |
| `sms` | `bool` | `false` | The SMS arm of the OTP step: the separated 3+3 cell shape, the SMS hint and the resend row (Vue: `selected === "sms"`). |
| `loading` | `bool` | `false` | External in-flight state; disables the actions and the proof field. |
| `disabled` | `bool` | `false` | Extra guard on top of the in-flight checks. |
| `resending` | `bool` | `false` | In-flight state of the resend action (swaps its label for the busy verb, exactly like Vue). |
| `resend_remaining` | `Option<u32>` | `None` | Seconds left on the resend cooldown (the wave's controlled countdown: `Some(0)` / `None` mean "ready", any `> 0` blocks the press). |
| `error` | `Option<String>` | `None` | Host-localized error text; wins over `MfaVerifyCardProps::error_code`. |
| `error_code` | `Option<String>` | `None` | The server's rejection code, mapped through `mfa_error_from_code`. |
| `on_verify` | `Option<EventHandler<MfaProof>>` | `None` | The user asks to prove the active step (Vue: the `verify` emit). |
| `on_step_change` | `Option<EventHandler<MfaStep>>` | `None` | The picker moved to another step (Vue: `update:modelValue`). |
| `on_code_change` | `Option<EventHandler<String>>` | `None` | The OTP code changed (Vue: `update:modelValue` on the OtpInput). |
| `on_recovery_change` | `Option<EventHandler<String>>` | `None` | The recovery code changed. |
| `on_resend` | `Option<EventHandler<()>>` | `None` | SMS resend requested (only wired on the `sms` arm). |
| `on_back` | `Option<EventHandler<()>>` | `None` | Abandon the step-up (Vue: the `back` emit). |

<!-- api:end -->

## Доступность

- Выбор — это группа значков в режиме слайдера: `role="radiogroup"` с `aria-label`, взятым из заголовка карточки, а каждая запись — кнопка `role="radio"`, несущая `aria-checked`, `data-key` и свой локализованный `aria-label` — глиф — декорация `aria-hidden`, поэтому подпись и есть всё имя.
- Строка кода — `role="group"` с именем «Verification code», чьи ячейки по отдельности подписаны «Digit 1» … «Digit 6», а подсказка под строкой подключена через `aria-describedby` — скринридер слышит строку, позицию и инструкцию именно в этом порядке.
- Полоса ошибки — `role="alert"`, поэтому отклонённое доказательство объявляется без перемещения фокуса; глиф внутри неё декоративен.
- `disabled` и состояние выполнения доходят до поля доказательства и отправки; выбор остаётся живым при загрузке в обеих формах, чтобы пользователь, выбравший не тот фактор, всё равно мог переключиться.
- `autofocus` существует для клавиатурного пути: после подмены шага входящее тело забирает каретку (поле или действие passkey), вместо того чтобы оставлять её на `<body>`.
- Ветвь passkey рендерит действие без текстового поля; его доступное имя приходит из локализованной подписи фактора, а не из глифа.

## Связанные компоненты

- [LoginFlow](./login-flow.md) — панель, телом шага повышения которой служит эта карточка; она выводит копию заголовка и передаёт лестницу вниз.
