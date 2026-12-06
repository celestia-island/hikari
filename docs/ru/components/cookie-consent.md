---
title: Уведомление о cookie
icon: cookie
component:
  layer: layer3
  group: onboarding-system
  order: 70
  vue: HkCookieConsent
  rust: CookieConsent
---

# CookieConsent Уведомление о cookie

`HkCookieConsent` — минимальное уведомление о cookie по GDPR: небольшая строка текста с глаголом принятия, показываемая один раз, пока посетитель не примет, после чего остаётся лишь крошечный глиф cookie как отметка о подтверждении. Это весь баннер — здесь нет ни диалога настроек, ни списка категорий, ни редактора политики.

`CookieConsent` — Rust-зеркало этого уведомления, но **управляемое**: там, где Vue читает `localStorage` и угадывает часовой пояс, Rust-форма принимает `visible` / `accepted` как свойства и сообщает о каждом выборе через колбэк.

- Бери его, когда развёртыванию нужна строка согласия и ничего больше. Настоящая поверхность управления согласием — категории, переключатели, сохранённый документ политики — это собственный диалог хоста; Rust-форма даже резервирует для него глагол `customize`.
- Уведомление — не тост, не диалог и не регион-баннер в макете страницы: это строчный `span`, а где он стоит, решает хост.
- На стороне Vue видимость уведомления действительно зависит от времени — она определяется при монтировании, по хранилищу и часовому поясу — поэтому, прежде чем встраивать его в подвал страницы, прочитай раздел «Европейское условие» ниже.

## Импорт

```tsx
import { HkCookieConsent } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CookieConsent
use hikari_components::prelude::*; // CookieConsentProps, rsx!, VNode
```

`HkCookieConsent` **вообще не принимает свойств** и рендерится из собственного состояния. Rust-форма принимает то же состояние как свойства — `visible`, `accepted`, `text` и три переопределения подписей — плюс три колбэка: `on_accept`, `on_reject` и `on_customize`.

## Европейское условие и ключ хранилища

Vue решает всё при монтировании:

1. он читает `localStorage["hikari-cookies-accepted"]` и считает точную строку `"1"` уже принятой;
2. если не принято, он читает `Intl.DateTimeFormat().resolvedOptions().timeZone` и показывает уведомление, только когда имя зоны начинается с `"Europe/"`;
3. при принятии он записывает `"1"` обратно в тот же ключ, переключает локальный флаг принятия и скрывает уведомление.

Вне `Europe/*` ничего не рендерится вовсе и ничего не записывается. Ключ принадлежит пространству имён самого hikari (`hikari-cookies-accepted`); исходная версия в upstream plana-legacy использовала `plana-cookies-accepted`, поэтому хост, мигрирующий со старого слоя, один раз начнёт с невыполненного принятия.

`[D]` Rust-форма ничего из этого не делает: `visible` и `accepted` приходят как свойства, а хранилище, проверка на Европу и решение о политике принадлежат хосту. Именно это делает уведомление рендерящимся без браузера. У условия допуска к рендеру есть одно правило порядка, которое стоит усвоить — **принятие важнее видимости**: хост, оставивший `visible: true` после принятия, всё равно сворачивается до маркера.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <HkCookieConsent />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px",
        CookieConsent { visible: true }
        CookieConsent {
            visible: false,
            accepted: true,
        }
    }
}
```

Карточка TSX честна насчёт условия допуска: на машине, чей часовой пояс не относится к зоне `Europe/*`, и при незаданном ключе хранилища смонтированный компонент ничего не рисует. Карточка Rust рисует всегда — сначала уведомление, затем глиф подтверждения — потому что оба состояния были переданы.

## Три режима рендеринга

У компонента ровно три вывода, выбираемых из двух флагов:

| Режим | Флаги | Вывод |
| --- | --- | --- |
| Скрыт | `visible: false`, `accepted: false` | вообще ничего |
| Уведомление | `visible: true`, `accepted: false` | `span.s-cookie-consent` с текстом и глаголами |
| Принято | `accepted: true` | только глиф cookie, 12px, приглушённый |

Режим уведомления в Vue — это один текстовый дочерний элемент плюс одна кнопка: текст из бандла «This site uses cookies» и кнопка принятия с подписью «OK». Оба внутри одного `<span>`, так что уведомление может стоять в строке подвала или в строке состояния, не ломая поток: это не позиционированный баннер.

Маркер принятия — `svg.s-cookie-consent-icon`, отрисованный с `opacity: 0.5` в цвете успеха с `cursor: default`. Он обозначает подтверждение и ничего не делает при клике.

```hikari tsx
import { HkCookieConsent } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <p>Footer line above the notice:</p>
    <HkCookieConsent />
    <p>Footer line below the notice.</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        p { "Footer line above the notice:" }
        CookieConsent { visible: true, text: Some("This site uses cookies".to_string()) }
        p { "Footer line below the notice." }
    }
}
```

## Принять, отклонить и настроить

Vue поставляет **один глагол**: принять. Rust-форма поставляет три, потому что баннер согласия без пути отказа, пожалуй, не баннер согласия:

- `accept` рендерится всегда;
- `reject` рендерится всегда;
- `customize` рендерится **только** когда подключён `on_customize` — неподключённая кнопка была бы мёртвой.

Все три носят один и тот же класс `.s-cookie-consent-ok` (в таблице стилей ровно один голос текстового действия: прозрачный фон, основной цвет «чернил», полужирный) и различаются по своему токену `data-action` (`accept` / `reject` / `customize`). Новый класс для дополнительных глаголов не изобретается — кнопка отклонения без стилей была бы невидимым элементом управления. Порядок рендеринга: reject, accept, затем customize.

Каждая подпись и текст уведомления по умолчанию берутся из бандла крейта и могут переопределяться через свойство. Rust-хост, которому нужен поток *настроек*, подключает `on_customize`, открывает свой диалог и — поскольку зеркало не хранит состояния — сам записывает результат в `accepted` / `visible`.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:32rem",
        CookieConsent {
            visible: true,
            accept_label: Some("Accept all".to_string()),
            reject_label: Some("Reject all".to_string()),
        }
        CookieConsent {
            visible: true,
            customize_label: Some("Preferences".to_string()),
            on_customize: Some(event_handler(move |()| {})),
        }
        CookieConsent {
            visible: true,
            accepted: true,
        }
    }
}
```

Первые два уведомления отличаются только глаголом настройки; третье — та же карточка в режиме «Принято», и именно так выглядит путь «падение, затем возврат» (принятие перебивает устаревшее `visible: true`).

<!-- api:start -->
## API

### Vue

### Rust

**Свойства** — `CookieConsent`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `visible` | `bool` | `false` | The notice is on stage (Vue: the local `show` ref, promoted to a prop). |
| `accepted` | `bool` | `false` | The visitor already chose (Vue: the local `accepted` ref; the host persists it). |
| `text` | `Option<String>` | `None` | Notice copy override; unset keeps the bundle's text. |
| `accept_label` | `Option<String>` | `None` | Accept verb label override (Vue's default is "OK"). |
| `reject_label` | `Option<String>` | `None` | Reject verb label override (wave addition, see the header). |
| `customize_label` | `Option<String>` | `None` | Customize verb label override (rendered only when `on_customize` is wired). |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The visitor consented. |
| `on_reject` | `Option<EventHandler<()>>` | `None` | The visitor refused the optional categories. |
| `on_customize` | `Option<EventHandler<()>>` | `None` | The visitor asked for the preferences surface (host-side dialog). |

<!-- api:end -->

## Доступность

- Режим уведомления — это текст, за которым идут настоящие элементы `<button type="button">`: глаголы достижимы с клавиатуры в порядке чтения и несут в качестве доступного имени свою видимую подпись. Кнопки Rust явно выставляют `type="button"`, поэтому уведомление, смонтированное внутри `<form>`, никогда не становится случайным отправителем.
- Здесь **нет ни live-региона, ни роли banner**. Уведомление появляется, когда хост его монтирует, и скринридер добирается до него, только перейдя к нему. Хост, который обязан его объявлять, должен смонтировать его внутри своего вежливого live-региона.
- Маркер принятия — SVG-глиф с `aria-hidden="true"`, поэтому пользователь скринридера полностью теряет уведомление после принятия — текста «cookies accepted» нет нигде.
- Цвет уведомления — `rgb(var(--color-muted))` при `--text-2xs` (0.625rem): самая мелкая ступень шкалы типографики, приглушёнными «чернилами». Это юридическая сноска, а не то, что посетитель должен прочитать с первого взгляда.
- Кольцо фокуса кнопки принятия задано явно (`outline: 2px solid`, смещение 2px); глаголы отклонения и настройки делят класс и, следовательно, кольцо.
- Ничто не запирает фокус и ничего модального не создаётся, поэтому уведомление никогда не блокирует страницу — посетитель может его игнорировать и продолжать работу.

## Связанные компоненты

- [AuthScreen](./auth-screen.md) — оболочка страницы аутентификации, в подвале которой так же размещаются строки соответствия развёртывания.
- [Alert](./alert.md) — компонент строчного сообщения, когда уведомлению нужны значок и тон.
