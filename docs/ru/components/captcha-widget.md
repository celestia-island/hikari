---
title: Виджет капчи
icon: shield-question-mark
component:
  layer: layer3
  group: auth-identity
  order: 50
  vue: HkCaptchaWidget
  rust: CaptchaWidget
---

# CaptchaWidget Виджет капчи

`HkCaptchaWidget` — независимый от провайдера безмолвный блок капчи: `provider` выбирает протокол (Cloudflare Turnstile или Google reCAPTCHA), `siteKey` — ключ сайта, а компонент лениво загружает CDN-скрипт провайдера — по одному разу на URL — рендерит испытание в свой собственный элемент-хост и испускает токен проверки, когда испытание пройдено успешно.

`CaptchaWidget` — Rust-зеркало того же блока, но это **чистый рендерер**: ни скрипта, ни iframe, ни провайдера. Испытание предоставляет хост.

- Обращайся к нему всякий раз, когда форму нужно закрыть капчей, а когда проверка должна появляться в момент отправки, а не встроенной в форму, предпочитай модальный хост [CaptchaModal](./captcha-modal.md).
- Режим пустого `siteKey` (или `disabled`) — настоящая форма развёртывания, а не вырожденный случай: без ключа виджет рендерит штриховую заглушку с текстом о том, что проверка не настроена, и ничего не испускает. Поэтому развёртывание может уезжать без провайдера капчи и включить его позже.
- Rust-форма — то, что стоит выбрать, когда проверка должна работать без CDN провайдера: встроенный хост, офлайн-консоль или waku без DOM.

## Импорт

```tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaWidget, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaWidgetProps, rsx!, VNode
```

`CaptchaWidget` — обычная функция, `CaptchaWidget(CaptchaWidgetProps { … })`; внутри `rsx!` элементная форма выглядит как `CaptchaWidget { … }`, и любое свойство можно опустить. Значение `site_key` по умолчанию в Rust — `""`, что для Vue значит режим-заглушку: поэтому пустой `CaptchaWidget {  }` рендерит уведомление ровно так же, как `<HkCaptchaWidget siteKey="" />`.

## Режим-заглушка и два протокола провайдеров

В Vue `siteKey: ""` **или** `disabled: true` переводят виджет в режим-заглушку без действий: `div.s-captcha-widget.s-captcha-widget-placeholder` с глифом щита с предупреждением и уведомлением "Verification is not configured for this deployment (no site key provided)". Ничего не загружается и ничего не испускается.

В режиме провайдера компонент:

1. определяет URL скрипта — `scriptUrl`, если он задан, иначе официальный CDN-URL провайдера (`turnstile` → `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, `recaptcha` → `https://www.google.com/recaptcha/api.js?render=explicit`);
2. добавляет для него `<script async defer>`, разделяя один promise на URL между всеми экземплярами на странице;
3. рендерит виджет в `div.s-captcha-widget-host` и направляет колбэк токена провайдера в `verify`;
4. при размонтировании удаляет отрисованный им виджет провайдера.

Неизвестное значение `provider` — опечатка в конфигурации — бросает исключение ещё до обращения к скрипту, и сообщение доходит до `error` ("no script URL for captcha provider \"…\""). Это сделано намеренно: назначение URL равным `undefined` заставило бы браузер запросить `<origin>/undefined` и сообщить о ложной ошибке загрузки.

Rust-форма несёт `provider` **только как данные**: он попадает в `data-provider` и ничего не выбирает, потому что скрипт вообще не загружается.

```hikari tsx
import { HkCaptchaWidget, type HkCaptchaProvider } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const provider = ref<HkCaptchaProvider>("turnstile");
const token = ref("");
const failure = ref("");
const stack: CSSProperties = { display: "grid", gap: "12px" };

export default () => (
  <div style={stack}>
    <HkCaptchaWidget
      siteKey=""
      provider={provider.value}
      onVerify={(value: string) => { token.value = value; }}
      onError={(message: string) => { failure.value = message; }}
    />
    <HkCaptchaWidget siteKey="1x00000000000000000000AA" disabled provider="turnstile" />
    <span>{token.value ? `token: ${token.value}` : failure.value || "no token yet"}</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget { site_key: String::new() }
        CaptchaWidget { site_key: "1x00000000000000000000AA".to_string(), disabled: true }
    }
}
```

Обе карточки рисуют одно и то же штриховое уведомление — первый Vue-экземпляр потому, что у него нет ключа сайта, второй потому, что он отключён, — а пара Rust потому, что `disabled: true` переопределяет ключ и там.

## Rust-форма: испытание, предоставленное хостом

Там, где Vue монтирует iframe провайдера, Rust-зеркало рисует испытание, которое предоставляет хост:

- `challenges` — список `CaptchaChallenge { glyphs, seed, width, height }`. Запись, выбранная по `attempt` (индекс `attempt % len`), рендерится как **самодостаточный SVG**: тонированная подложка, четыре шумовых штриха из сида, двадцать четыре крупинки из сида и по одному `<text>` на глиф с позицией, размером и поворотом из сида. Один и тот же сид всегда рисует один и тот же кадр, поэтому виджет можно тестировать без DOM.
- `challenge_content` — слот, который имеет приоритет над `challenges`, когда хост хочет собственную разметку в боксе хоста.
- `attempt` **переключает** испытание, а не вызывает сброс провайдера. Увеличение продвигает индекс — тот же смысл «принудительно получить новое испытание после неудачной отправки», выраженный данными.
- `state` — управляемое визуальное состояние — `idle` / `loading` / `verified` / `error` — публикуемое как `data-state` на корне. `loading` дополнительно рисует `p.s-captcha-widget-loading`.

Бокс ограничен с каждой стороны диапазоном от 32 до 4096 CSS-пикселей, так что случайный `0` ничего не схлопывает, а огромное значение не разносит макет. Значения по умолчанию — 200×60.

```hikari rust
let current = vec![
    CaptchaChallenge::new("7K2M", 11),
    CaptchaChallenge::new("Q4XR", 12),
];
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current.clone(),
            attempt: 0,
            state: CaptchaState::Idle,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: current,
            attempt: 1,
            state: CaptchaState::Loading,
        }
    }
}
```

Второй экземпляр показывает другое переключение и строку загрузки; его `attempt: 1` выбирает второе испытание.

## Токены, сбросы и что обе стороны оставляют хосту

Токены Vue одноразовые: после неудачной отправки хост увеличивает `attempt`, что вызывает `reset()` провайдера с тем id виджета, который он отрисовал. Изменение `attempt`, когда виджета нет, ничего не делает — сбрасывать нечего.

Форма всё равно начинает в режиме-заглушке, потому что пустой `site_key` — это тест на заглушку на обеих сторонах; Rust-хост внедряет испытание только вместе с непустым ключом (любая стабильная строка; зеркало никогда её никуда не отправляет).

У Rust-формы токена нет вовсе. `[D]` События `verify` и `error` в Rust не имеют источника внутри виджета, потому что ничто внутри виджета не может выполнить испытание; это собственный путь отправки хоста. На практике Rust-хост спрашивает оператора об ответе в своём поле, сверяет его с `challenges[attempt % len]` и публикует результат обратно через `state` (и собственные сообщения), увеличивая `attempt` для повторной попытки. `scriptUrl` не входит в поверхность Rust, а `disabled` на стороне Rust означает только «отрисовать заглушку» — `disabled` в Vue ещё и не даёт провайдеру рендериться, когда ключ присутствует.

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;max-width:22rem",
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Verified,
        }
        CaptchaWidget {
            site_key: "host-issued".to_string(),
            challenges: vec![CaptchaChallenge::new("AB34", 7)],
            state: CaptchaState::Error,
        }
        CaptchaWidget { site_key: String::new(), class: "host-slot".to_string() }
    }
}
```

Замыкающий экземпляр показывает, как класс хоста попадает на сам бокс-заглушку, после модификатора.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Свойства** — `CaptchaWidget`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `site_key` | `String` | `""` | Vue: `siteKey` (required there; the Rust default `""` is Vue's no-op placeholder mode). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | The provider protocol this deployment targets (data only, &#91;D1&#93;). |
| `attempt` | `u32` | `0` | Bump to force a fresh challenge (Vue: the provider `reset`, &#91;D3&#93;). |
| `disabled` | `bool` | `false` | Enter the no-op placeholder mode regardless of the site key. |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | The host's challenge list; `attempt` selects the current entry (&#91;D2&#93;). |
| `state` | `CaptchaState` | `CaptchaState::Idle` | The controlled visual state (Vue: `loading` + the provider callbacks). |
| `challenge_content` | `Option<Element>` | `None` | A host-painted challenge that wins over `challenges` (&#91;D2&#93;). |
| `class` | `String` | `""` | Host class, appended to the root. |

<!-- api:end -->

## Доступность

- Бокс-заглушка — это обычный текст рядом с декоративным глифом: уведомление сообщает, почему проверки нет, так что пользователь скринридера не остаётся в недоумении, заполнена ли форма.
- SVG испытания в Rust — это `role="img"` с общим доступным именем ("Verification challenge"). Ответ никогда не записывается в атрибут — нарисованные глифы и есть испытание, — поэтому вспомогательные технологии не могут прочитать решение из разметки.
- Строка загрузки — статический текст внутри виджета, а не live-регион: медленная загрузка скрипта ничего не объявляет, если только хост не рендерит свой собственный статус.
- Виджет провайдера рендерится внутри своего iframe, поэтому его внутренний путь с клавиатуры и его доступное имя принадлежат провайдеру. Библиотека не удерживает внутри него фокус и не подписывает его.
- Rust-виджет не добавляет собственных фокусируемых элементов: поле ответа принадлежит хосту, как и элемент управления отправкой и порядок их фокуса.
- `state` управляет только `data-state` — визуальным тоном — и не добавляет ARIA-состояний. Хост, которому нужно объявить "verified" / "failed", делает это в своём собственном live-регионе.

## Связанные компоненты

- [CaptchaModal](./captcha-modal.md) — модальный хост для этого виджета, открываемый в момент отправки.
- [AuthSubmitButton](./auth-submit-button.md) — элемент управления отправкой, который получает токен капчи в рамках жизненного цикла испытания аутентификации.
