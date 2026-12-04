---
title: AuthSubmitButton Кнопка отправки авторизации
icon: circle-arrow-right
component:
  layer: layer1
  group: buttons
  order: 70
  vue: HkAuthSubmitButton
  rust: AuthSubmitButton
---

# AuthSubmitButton Кнопка отправки авторизации

`HkAuthSubmitButton` — контроль отправки формы входа или регистрации: блочный [Button](./button.md), который прогоняет для хоста жизненный цикл задачи аутентификации и показывает, насколько далеко он продвинулся. Одно нажатие запрашивает у бэкенда задачу proof-of-work, решает её, получает токен капчи, когда этого требует поток, и наконец передаёт собранный контекст в `doSubmit`. Пока это выполняется, кнопка показывает свой вид загрузки — спиннер рядом с подписью, — а неудача отображается строкой ошибки под кнопкой.

- Обычная отправка формы, которой ничего из этого не нужно, — это [Button](./button.md) с `type="submit"`.
- Перенаправление через одного провайдера имеет свой контроль, [HkAuthSsoButton](./auth-sso-button.md).

## Импорт

```tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthSubmitButton, ButtonSize, ButtonVariant
use hikari_components::prelude::*; // rsx!, VNode
```

## Состояния

`label` обязателен. `loading` — собственный флаг хоста «в процессе»; `disabled` блокирует кнопку поверх встроенной блокировки занятости; `error` рендерит строку под кнопкой. Зеркало для Rust принимает те же три prop; чего оно не принимает — так это жизненного цикла, см. замечания ниже.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", maxWidth: "320px" };
const noop = async () => {};

export default () => (
  <div style={column}>
    <HkAuthSubmitButton label="Sign in" block doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block loading doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block disabled doSubmit={noop} />
    <HkAuthSubmitButton label="Sign in" block error="Invalid credentials" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;flex-direction:column;gap:16px;max-width:320px",
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, loading: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, disabled: true }
        AuthSubmitButton { label: Some("Sign in".to_string()), block: true, error: Some("Invalid credentials".to_string()) }
    }
}
```

## Размер и вариант

Без `block` кнопка сохраняет свою естественную ширину. `size` и `variant` — те же, что у нижележащей кнопки; форма для Rust принимает полный набор вариантов кнопки.

```hikari tsx
import { HkAuthSubmitButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "16px", alignItems: "center", flexWrap: "wrap" };
const noop = async () => {};

export default () => (
  <div style={row}>
    <HkAuthSubmitButton label="Continue" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" size="lg" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="secondary" doSubmit={noop} />
    <HkAuthSubmitButton label="Continue" variant="ghost" size="sm" doSubmit={noop} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center;flex-wrap:wrap",
        AuthSubmitButton { label: Some("Continue".to_string()) }
        AuthSubmitButton { label: Some("Continue".to_string()), size: ButtonSize::Lg }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Secondary }
        AuthSubmitButton { label: Some("Continue".to_string()), variant: ButtonVariant::Ghost, size: ButtonSize::Sm }
    }
}
```

## Взаимодействие

`doSubmit` обязателен и завершает жизненный цикл. `onGetChallenge` возвращает задачу proof-of-work или `null`, чтобы её пропустить; `solver` заменяет встроенный решатель; `onCaptcha` возвращает токен или `null`. `solvingLabel` заменяет подпись, пока решается задача, — по умолчанию подпись остаётся, а рядом появляется спиннер. Всё, что выбрасывает исключение, сообщается через событие `error`. Пример прогоняет весь цикл с небольшой задачей; снимок для Rust участвовать не может, потому что снимок никогда не исполняет обработчик.

```hikari tsx
import { ref } from "vue";
import { HkAuthSubmitButton } from "@celestia-island/hikari";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default () => {
  const error = ref<string>();
  const signedIn = ref(false);
  return (
    <div style={{ maxWidth: "320px" }}>
      <HkAuthSubmitButton
        label="Sign in"
        block
        solvingLabel="Solving the challenge…"
        error={error.value}
        onGetChallenge={async () => ({ seed: "docs-demo", bits: 8 })}
        doSubmit={async () => {
          await wait(400);
          signedIn.value = true;
        }}
        onError={(message) => {
          error.value = message;
        }}
      />
      <p>{signedIn.value ? "Signed in." : "Not signed in yet."}</p>
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `solvingLabel` | `String` | `undefined` | — |
| `loading` | `Boolean` | `false` | — |
| `disabled` | `Boolean` | `false` | — |
| `error` | `String` | `undefined` | — |
| `block` | `Boolean` | `false` | — |
| `size` | <code>String as () =&gt; "sm" &#124; "md" &#124; "lg"</code> | `"md"` | — |
| `variant` | <code>String as () =&gt; "primary" &#124; "secondary" &#124; "ghost"</code> | `"primary"` | — |
| `onGetChallenge` | <code>Function as PropType&lt;() =&gt; Promise&lt;PowChallenge &#124; null&gt;&gt;</code> | `undefined` | — |
| `solver` | `Function as PropType<(c: PowChallenge) => Promise<number>>` | `undefined` | — |
| `onCaptcha` | <code>Function as PropType&lt;() =&gt; Promise&lt;string &#124; null&gt;&gt;</code> | `undefined` | — |
| `doSubmit` | `Function as PropType<(ctx: AuthSubmitContext) => Promise<void>>` | — | ✓ |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `error` | `string` |

### Rust

**Свойства** — `AuthSubmitButton`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Submit caption (Vue: `label`, required); `None` uses the locale string. |
| `solving_label` | `Option<String>` | `None` | Caption shown while the challenge is being solved (Vue: `solvingLabel`). |
| `loading` | `bool` | `false` | External in-flight state (the consumer's request/in-flight flag). |
| `solving` | `bool` | `false` | In-component challenge state — Vue's local `solving` ref, promoted to a controlled prop (see the file header delta). |
| `disabled` | `bool` | `false` | Extra guard on top of the built-in busy lock. |
| `error` | `Option<String>` | `None` | Failure message rendered under the button (Vue: `error`). |
| `block` | `bool` | `false` | Full-width presentation (Vue: `block`). |
| `size` | `ButtonSize` | `ButtonSize::Md` | Button size step (Vue: <code>"sm" &#124; "md" &#124; "lg"</code>, default `md`). |
| `variant` | `ButtonVariant` | `ButtonVariant::Primary` | Button voice (Vue: <code>"primary" &#124; "secondary" &#124; "ghost"</code>, default `primary`). |
| `on_submit` | `Option<EventHandler<()>>` | `None` | The click intent — Vue's `doSubmit` entry point (the challenge lifecycle itself is host-owned; see the file header delta). |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-submit` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Замечания

- Зеркало для Rust не хранит состояния (контракт состояния из реестра): `solving` — это prop, который хост переключает, пока идёт его собственная работа над задачей, а четыре колбэка сводятся в одно намерение клика, `on_submit`. Вид занятости идентичен — `loading || solving`.
- В форме для Rust `label` необязателен и откатывается к строке из локали; в Vue он обязателен.
- Второе нажатие, пока кнопка занята, отбрасывается; оно не ставит в очередь ещё один раунд.

## Доступность

- Кнопка наследует поведение кнопки: настоящий `<button>`, `aria-busy` и нативный атрибут `disabled`, пока она занята.
- Строка ошибки — обычный абзац под кнопкой. Озвучивай её живым регионом или явно свяжи с ней (`aria-describedby`) в окружающей форме, когда этого требует поток.

## Связанные компоненты

- [Button](./button.md) — кнопка, лежащая в основе.
- [HkAuthSsoButton](./auth-sso-button.md) — триггер перенаправления через одного провайдера.
