---
title: Карточка входа
icon: user
component:
  layer: layer3
  group: auth-identity
  order: 601
  vue: HkSignInCard
  rust: SignInCard
  parent: login-flow
---

# SignInCard Карточка входа

`HkSignInCard` принадлежит [LoginFlow](./login-flow.md): это тело ввода данных доступа — поле имени пользователя, необязательное поле пароля и блочная отправка, — которое поток монтирует внутри собственной рамки карточки для каждого канала `credentials`. Это ещё и полноценная карточка сама по себе, поэтому диалог настроек или форма приглашения может спросить имя и пароль, не притаскивая за собой машинерию каналов.

- Монтируйте её отдельно, когда поверхность владеет собственной рамкой; передавайте `bare`, когда рамка хоста уже есть и меняться должно только тело — именно так её использует [LoginFlow](./login-flow.md).
- Карточка собирает значения и порождает намерение; она никогда не говорит с бэкендом, поэтому каждое приложение держит свой клиент авторизации, пока визуальный язык остаётся идентичным.
- Второй фактор — [MfaVerifyCard](./mfa-verify-card.md); список по строке на провайдера — [AuthChannelList](./auth-channel-list.md).

## Импорт

```tsx
import { HkSignInCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SignInCard
use hikari_components::prelude::*; // SignInCardProps, SignInSubmit, rsx!, VNode
```
Rust-форма — обычная функция, `SignInCard(SignInCardProps { … })`. Оба поля безусловно присутствуют в структуре свойств (`title` и `username_type` несут значения по умолчанию), поэтому опущенное поле — это значение по умолчанию, а не ошибка. Единственное структурное различие изложено во втором разделе: Vue держит две строки в ref-ах, зеркало полностью контролируемо.

## Карточка с двумя полями и карточка «сначала учётная запись»

`passwordField` (по умолчанию `true`) решает, существует ли поле пароля вообще. Потоки «сначала учётная запись» передают `false`: поле **опускается**, а не прячется, поэтому ни один менеджер учётных данных не предложит сохранить пароль, который карточка вовсе не собирает. Тогда `submit` срабатывает с пустым паролем, а настоящее доказательство происходит на следующем шаге хоста.

Карточка отказывается отправлять, пока занята (`loading` или `disabled`), при пустом имени пользователя или — только пока включён `passwordField` — при пустом пароле. Имя пользователя обрезается перед порождением события; пароль идёт сырым. Кнопка отправки несёт ту же защиту, что и её выражение `disabled`, плюс состояние «в полёте» через собственное свойство `loading`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      subtitle="Continue with your account"
      initialUsername="ada"
      submitLabel="Sign in"
    />
    <HkSignInCard
      title="Continue"
      subtitle="We will ask for your password on the next step"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            subtitle: Some("Continue with your account".to_string()),
            username: "ada".to_string(),
            submit_label: Some("Sign in".to_string()),
        }
        SignInCard {
            title: "Continue".to_string(),
            subtitle: Some("We will ask for your password on the next step".to_string()),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```
`[D]` Две формы различаются тем, где живут строки. Vue держит `username` и `password` в локальных ref-ах, засевает первый из `initialUsername` и порождает `submit(username, password)`. Зеркало **полностью контролируемо**: хост владеет обеими строками и получает каждое нажатие клавиши через `on_username_change` / `on_password_change`, а намерение приходит как `SignInSubmit { username, password }` в `on_submit`. Поэтому у `initialUsername` нет аналога в Rust — передать значение *и есть* засевание. Карточка, в которую никогда не набирали, поэтому рендерит пустое поле пароля в обеих формах, что и показывает пара выше.

## Автозаполнение, плейсхолдеры и шапка

`usernameAutocomplete` и `passwordAutocomplete` разрешаются по nullish: явный токен побеждает, а незаданный идёт через рантайм-политику учётных данных hikari — стандартные токены браузера (`username` / `current-password`) в браузере, токены подавления в нативной оболочке. Хост, который знает лучше, передаёт токены сам.

`usernamePlaceholder`, `submitLabel` и плейсхолдер пароля откатываются к локалям `hikari::signIn.*`, поэтому карточка без текста всё равно читается на текущем языке. `usernameType` переключает поле на `"email"` для входов по идентификатору. `title`, `subtitle` и `logoSrc` строят шапку оболочки; `logo` — слот, побеждающий `logoSrc`.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px", width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      usernameType="email"
      usernamePlaceholder="name@example.com"
      usernameAutocomplete="email"
      passwordAutocomplete="current-password"
      initialUsername="ada@example.com"
    />
    <HkSignInCard title="Sign in" loading initialUsername="ada" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username_type: "email".to_string(),
            username_placeholder: Some("name@example.com".to_string()),
            username_autocomplete: Some("email".to_string()),
            password_autocomplete: Some("current-password".to_string()),
            username: "ada@example.com".to_string(),
        }
        SignInCard {
            title: "Sign in".to_string(),
            loading: true,
            username: "ada".to_string(),
            password: "correct horse battery".to_string(),
        }
    }
}
```
`loading` — флаг хоста «в полёте»: он отключает **оба** поля (а не только кнопку) и включает занятый вид кнопки отправки. Вторая карточка выше и есть это состояние. `[D]` Поле пароля во Vue — `HkInput variant="password"` — точечная поверхность hikari с глазком «удерживай, чтобы показать», — тогда как зеркало рендерит простой `Input` с нативным `type="password"`, потому что у этой поверхности нет зеркала Rust; контракт `name` / `autocomplete` / `placeholder` идентичен.

## Голое тело внутри рамки хоста

`bare` рендерит только фрагмент данных доступа — `<form>` плюс блок подвала, с теми же классами обёртки — без оболочки карточки, без шапки и без слота `top`. Это та форма, которую [LoginFlow](./login-flow.md) монтирует внутри своей стабильной рамки: переключение канала должно перетекать кроссфейдом по телу и никогда не растворять оболочку вокруг него. `bare` читается один раз при настройке, как статическая форма: переключайте его перемонтированием, а не переворотом ref.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const shell: CSSProperties = {
  width: "360px",
  padding: "24px",
  borderRadius: "16px",
  border: "1px solid rgba(127,127,127,0.25)",
  display: "grid",
  gap: "16px",
};

export default () => (
  <div style={shell}>
    <h2 style={{ margin: 0, fontSize: "18px" }}>Sign in</h2>
    <HkSignInCard
      bare
      initialUsername="ada"
      usernameType="email"
      passwordField={false}
      submitLabel="Continue"
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px;padding:24px;border-radius:16px;border:1px solid rgba(127,127,127,0.25);display:grid;gap:16px",
        h2 { style: "margin:0;font-size:18px", "Sign in" }
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            username_type: "email".to_string(),
            password_field: false,
            submit_label: Some("Continue".to_string()),
        }
    }
}
```
`[D]` У зеркала нет переключателя `bare`, потому что оно всегда складывает полную карточку: Rust-хост, владеющий собственной рамкой, монтирует шапку сам и позволяет `SignInCard` нарисовать карточку внутри неё или рисует форму напрямую. Пара выше показывает честное сравнение — тело Vue сидит внутри шапки хоста, карточка Rust несёт свою, — а не притворяется, что две формы DOM совпадают.

Слот `top` рендерится между шапкой карточки и формой, **вне** `<form>`, поэтому нажатие вкладки или SSO внутри него никогда не отправит форму; `usernameIcon` переопределяет глиф пользователя в поле имени пользователя, а `footer` рендерится под кнопкой отправки. Оба пересылаются оболочке, только когда хост их передаёт, поэтому пустая полоса с отступом никогда не появляется.

```hikari tsx
import { HkSignInCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "360px" };

export default () => (
  <div style={frame}>
    <HkSignInCard
      title="Sign in"
      initialUsername="ada"
      v-slots={{
        top: () => <p style={{ margin: 0, fontSize: "13px" }}>Use the account your administrator gave you.</p>,
        footer: () => <p style={{ margin: 0, fontSize: "12px" }}>By continuing you accept the terms of use.</p>,
      }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:360px",
        SignInCard {
            title: "Sign in".to_string(),
            username: "ada".to_string(),
            top: Some(rsx! { p { style: "margin:0;font-size:13px", "Use the account your administrator gave you." } }),
            footer: Some(rsx! { p { style: "margin:0;font-size:12px", "By continuing you accept the terms of use." } }),
        }
    }
}
```
Оба слота на стороне Rust — `Option<Element>`, отсюда обёртка `Some(rsx! { … })`; зеркало пересылает каждый, только когда хост его передал, поэтому пустая полоса с отступом никогда не рендерится.

**Особенность исходников.** Свойство Vue документирует `title` как обязательное («Card title (shell mode). Unused in `bare` mode»), но объявляет его как `default: ""`, и самостоятельная карточка всегда передаёт его в `HkAuthCard`, — поэтому карточка без заголовка рендерит пустой `<h1 class="s-auth-title"></h1>` вместо падения. Это дефект, а не поддерживаемое поведение: в режиме оболочки всегда передавайте `title`.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | `""` | — |
| `subtitle` | `String` | `""` | — |
| `logoSrc` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `usernameAutocomplete` | `String` | `undefined` | — |
| `passwordAutocomplete` | `String` | `undefined` | — |
| `submitLabel` | `String` | `undefined` | — |
| `usernameType` | `String` | `"text"` | — |
| `usernamePlaceholder` | `String` | `undefined` | — |
| `passwordField` | `Boolean` | `true` | — |
| `initialUsername` | `String` | `""` | — |
| `bare` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `submit` | `string, string` |

### Rust

**Свойства** — `SignInCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Card title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Card subtitle; empty/absent renders no line. |
| `logo_src` | `Option<String>` | `None` | Logo image URL (Vue: `logoSrc`); ignored when `logo` is set. |
| `logo` | `Option<Element>` | `None` | Logo slot (Vue: the `logo` slot) — wins over `logo_src`, like Vue. |
| `loading` | `bool` | `false` | External in-flight state; disables both fields and drives the submit button's loading look. |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in empty-field gate (Vue: `disabled`). |
| `top` | `Option<Element>` | `None` | Content between the card header and the credential form (Vue: the `top` slot). |
| `username` | `String` | `""` | Controlled username value (Vue: the local `username` ref, seeded by `initialUsername`). |
| `password` | `String` | `""` | Controlled password value (Vue: the local `password` ref, always ""). |
| `username_placeholder` | `Option<String>` | `None` | Username placeholder; `None` falls back to the locale string. |
| `username_type` | `String` | `"text".to_string()` | Native username field type (Vue: `usernameType`, default `"text"`); switch to `"email"` for identifier logins. |
| `username_autocomplete` | `Option<String>` | `None` | Username autocomplete token; `None` uses the browser default (`username`). |
| `password_autocomplete` | `Option<String>` | `None` | Password autocomplete token; `None` uses the browser default (`current-password`). |
| `submit_label` | `Option<String>` | `None` | Submit caption; `None` falls back to the locale string. |
| `password_field` | `bool` | `true` | Render the password field at all (Vue: `passwordField`, default true). |
| `footer` | `Option<Element>` | `None` | Footer slot (remember-me, protocol links, …), forwarded to the card. |
| `on_username_change` | `Option<EventHandler<String>>` | `None` | Field updates (Vue: `update:modelValue` on each `HkInput`) — the host owns the values. |
| `on_password_change` | `Option<EventHandler<String>>` | `None` | Password field updates (Vue: `update:modelValue`). |
| `on_submit` | `Option<EventHandler<SignInSubmit>>` | `None` | The credential intent (Vue: the `submit` emit). |
| `class` | `String` | `""` | Host class, appended to the card's `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root). |

<!-- api:end -->
## Доступность

- Поля данных доступа живут внутри настоящей `<form class="s-auth-credentials">`, чей обработчик отправки отменяет поведение по умолчанию и вызывает собственную защиту карточки, — нажатие Enter в любом поле и нажатие кнопки проходят ту же проверку, поэтому два пути не могут разойтись.
- Оба поля несут атрибуты `name` (`signin-username` / `signin-password`) и явные токены `autocomplete`, что и позволяет менеджеру паролей заполнить их правильно; в режиме «сначала учётная запись» поля пароля нет вовсе, поэтому менеджеру никогда не предлагается поле, которое карточка не отправит.
- Кнопка отправки — нативная `<button>`, чьё доступное имя — её видимая подпись; отдельного `aria-label`, который мог бы разойтись с текстом, нет. `disabled` — нативный атрибут, поэтому состояние занятости убирает кнопку из порядка Tab — состояние «в полёте» ещё и приходит через собственную подачу загрузки кнопки.
- Шапка — `h1` (заголовок карточки), за которым следует необязательный абзац; у полей есть плейсхолдеры, но шапка оболочки не несёт связи `aria-labelledby` с ними, поэтому хост, рендерящий несколько карточек авторизации на одной странице, должен дать каждой различимый `title`.
- В режиме `bare` фрагмент рендерится без шапки вовсе; доступное имя формы тогда целиком зависит от собственной разметки хоста, поэтому [LoginFlow](./login-flow.md) рендерит шапку над голым телом.

## Связанные компоненты

- [LoginFlow](./login-flow.md) — панель, телом данных доступа которой является эта карточка; она монтирует эту карточку в режиме `bare` и владеет переключением каналов и обменом повышения вокруг неё.
