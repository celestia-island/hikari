---
title: Модальное окно капчи
icon: shield-check
component:
  layer: layer3
  group: auth-identity
  order: 60
  vue: HkCaptchaModal
  rust: CaptchaModal
---

# CaptchaModal Модальное окно капчи

`HkCaptchaModal` — модальный хост для [CaptchaWidget](./captcha-widget.md): рамка [Modal](./modal.md), которая открывается по требованию — обычно в момент отправки — рендерит виджет провайдера со строкой-приглашением, пробрасывает токен проверки и закрывается сама, когда провайдер сообщает об ошибке, чтобы вызывающая сторона могла показать своё сообщение.

`CaptchaModal` — Rust-зеркало: та же рамка и то же приглашение, но испытание предоставляет хост.

- Используй модальное окно, когда проверка должна прервать поток в определённый момент (отправка, «продолжить» в уже заполненной форме), а не занимать место в форме.
- Используй встроенный виджет, когда капча — часть собственного макета формы и посетитель должен увидеть её раньше.
- Ширина по умолчанию — `30rem`, на одну ступень уже значения рамки по умолчанию `32rem`, чтобы испытание помещалось в более компактную карточку.

## Импорт

```tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CaptchaModal, CaptchaChallenge, CaptchaProvider, CaptchaState
use hikari_components::prelude::*; // CaptchaModalProps, rsx!, VNode
```

`CaptchaModal` — обычная функция, `CaptchaModal(CaptchaModalProps { … })`; внутри `rsx!` элементная форма выглядит как `CaptchaModal { … }`. Рамка, которую он рисует, — уже зеркаленное `feedback::Modal`, поэтому его разметка и разметка Vue-рамки делят классы `hk-modal*`.

## Открытие, закрытие и приглашение

`modelValue` (Vue) / `open` (Rust) — единственное состояние, и оно управляемое: модальное окно никогда не открывается само. Vue рендерит внутренний виджет только пока `modelValue` истинно; Rust-рамка при `open` равном false возвращает пустой vnode целиком. Закрытие запрашивается единственным способом — ✕, нажатие на оверлей или Escape — и на этом компонент останавливается.

Vue пересылает этот запрос как `update:modelValue(false)` и закрывается **сама**, когда виджет сообщает об ошибке, так что неудачное испытание не оставляет на экране модальное окно с мёртвым виджетом. `[D]` Rust-форма сообщает о каждом запросе закрытия через `on_open_change(false)` и никогда не закрывается сама: без провайдера внутри виджета нет канала ошибок, на который можно реагировать, поэтому хост сам решает, когда попытка провалилась, и закрывает рамку.

Строка-приглашение — фиксированный текст — "Complete the verification below to continue" — и это не свойство. Заголовок — свойство, но неустановленный заголовок не равен пустой строке: он откатывается к "Security check", а подстановка в Vue идёт по nullish, так что явно пустой заголовок остаётся пустым.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";

export default () => (
  <HkCaptchaModal
    modelValue
    siteKey=""
    title="Security check"
    onUpdate:modelValue={() => {}}
  />
);
```

```hikari rust
rsx! {
    CaptchaModal {
        open: true,
        site_key: String::new(),
    }
}
```

С пустым ключом сайта обе карточки рисуют внутри рамки заглушку-уведомление виджета: модальное окно — это рамка, виджет — то, что рамка в себе размещает, и собственный режим виджета без конфигурации просвечивает без изменений. Короткий, выглядящий неправильным снимок в Rust-карточке — это **дефект зеркала, а не контракт**: `connect(props, (…).map(…))` внутри блока `Modal` отбрасывает пробрасывающую функцию из свойств и заменяет её её возвращаемым значением, поэтому дочерний слот приходит как `Option<Void>` и рендерится как текст `undefined` там, где должно быть содержимое рамки.

## Что пробрасывает рамка

Vue пробрасывает в виджет четыре свойства — `siteKey`, `provider`, `scriptUrl` и `attempt` — и дословно пересылает его событие `verify`. Проброса `disabled` нет: модальное окно не может отключить виджет, поэтому развёртывание без ключа идёт через режим-заглушку.

Rust-форма вместо этого пробрасывает хост-ориентированный словарь испытаний: `challenges`, `attempt`, `state` и `challenge_content` доходят до виджета, а `site_key` / `provider` идут попутно как данные. `[D]` `scriptUrl` не входит в поверхность Rust, а `verify` / `error` здесь не события — путь для ответа определяет хост.

`[D]` Rust-форма добавляет **слот дочерних элементов**, которого нет у Vue: контент, отрисовываемый внутри `.s-captcha-modal` после приглашения и виджета. Именно сюда помещаются поле ответа и кнопка отправки, потому что интерфейс ответа в Vue живёт внутри iframe провайдера и канала ему не требуется. Рамка также публикует визуальное состояние виджета как `data-state` на `.s-captcha-modal`, чего Vue не делает.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const attempt = ref(0);
const last = ref("no token yet");

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { attempt.value += 1; last.value = `attempt ${attempt.value}`; }}>
      Force a fresh challenge
    </button>
    <span>{last.value}</span>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      attempt={attempt.value}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onVerify={(token: string) => { last.value = `token ${token}`; }}
      onError={(message: string) => { last.value = `error ${message}`; }}
    />
  </div>
);
```

```hikari rust
let close = use_signal(|| true);
rsx! {
    CaptchaModal {
        open: true,
        site_key: "host-issued".to_string(),
        challenges: vec![CaptchaChallenge::new("H7Q2", 21)],
        attempt: 0,
        state: CaptchaState::Idle,
        width: "30rem".to_string(),
        on_open_change: Some(event_handler(move |_value: bool| close.set(false))),
    }
}
```

## Ширина, заголовок и рамка под ним

`width` принимает собственные пресеты рамки (`xs` 20rem, `sm` 32rem, `md` 40rem, `lg` 56rem, `xl` 72rem) или любое CSS-значение `max-width`; по умолчанию — `30rem`, поэтому карточка капчи чуть уже обычного модального окна. Рамка ограничивает значение по формуле `min(<value>, calc(100% - 2 * var(--viewport-gutter, 16px)))`, а на телефонах рамка пристыковывается как нижний лист.

`[D]` Всё, что рамка оставляет хосту в Rust, модальное окно наследует: нет `<Teleport>`, поэтому поверхность рендерится на месте с `position: fixed` и не должна находиться внутри предка с transform или `contain`; нет z-полосы помимо контекста наложения хоста; нет ловушки фокуса; нет перехода на выход, поэтому нет и `afterLeave`.

```hikari tsx
import { HkCaptchaModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(false);
const trail: string[] = [];

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { open.value = true; }}>Verify to continue</button>
    <HkCaptchaModal
      modelValue={open.value}
      siteKey=""
      title="One more check"
      width="sm"
      onUpdate:modelValue={(value: boolean) => { open.value = value; trail.push(String(value)); }}
      onError={(message: string) => { trail.push(message); }}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px",
        CaptchaModal {
            open: true,
            title: Some("One more check".to_string()),
            site_key: String::new(),
            width: "sm".to_string(),
        }
        CaptchaModal { open: false, site_key: String::new() }
    }
}
```

Второй Rust-экземпляр закрыт и потому не рисует вообще ничего — это собственная ветка пустого vnode рамки, а не стилизованная дыра. Ничто в карточке выше не закрывается в снимке: снимок никогда не выполняет обработчик, поэтому ✕ и оверлей рисуют путь запроса, на который отвечает живой хост.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | `false` | — |
| `siteKey` | `String` | — | ✓ |
| `provider` | `String as PropType<HkCaptchaProvider>` | `"turnstile"` | — |
| `scriptUrl` | `String` | `undefined` | — |
| `attempt` | `Number` | `0` | — |
| `title` | `String` | `undefined` | — |
| `width` | `String as PropType<ModalWidth>` | `"30rem"` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `boolean` |
| `verify` | `string` |
| `error` | `string` |

### Rust

**Свойства** — `CaptchaModal`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`). |
| `title` | `Option<String>` | `None` | Header title; unset falls back to the catalog's "Security check" (Vue: `title ?? t(...)`). |
| `width` | `String` | `"30rem".to_string()` | Named preset (`xs`…`xl`) or any CSS max-width (Vue's `HkCaptchaModal` default is `30rem`). |
| `site_key` | `String` | `""` | Forwarded to the widget (Vue: `siteKey`). |
| `provider` | `CaptchaProvider` | `CaptchaProvider::Turnstile` | Forwarded to the widget (Vue: `provider`). |
| `attempt` | `u32` | `0` | Forwarded to the widget: bumping it rotates the challenge (&#91;D3&#93; of the widget mirror). |
| `challenges` | `Vec<CaptchaChallenge>` | `[]` | Forwarded to the widget: the host's challenge list. |
| `state` | `CaptchaState` | `CaptchaState::Idle` | Forwarded to the widget: the controlled visual state. |
| `challenge_content` | `Option<Element>` | `None` | Forwarded to the widget: a host-painted challenge that wins over `challenges`. |
| `children` | `Element` | `(empty)` | Host content rendered inside `.s-captcha-modal` after the widget (&#91;D4&#93;): the answer field / submit button the provider iframe used to own. |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the modal only ever requests `false` (✕, overlay click or Esc), and the host owns `open`. |

<!-- api:end -->

## Доступность

- Рамка — это `role="dialog"` с `aria-modal="true"`, и доступное имя она берёт из заголовка. Модальное окно капчи с пустым заголовком и без запасного варианта было бы безымянным — именно nullish-подстановка к "Security check" не даёт этому случиться случайно.
- Vue включает ловушку фокуса модального окна: Tab остаётся внутри рамки, фокус переходит внутрь при открытии и возвращается к элементу-открывателю при закрытии. Rust-рамка поставляет ARIA-атрибуты и `tabindex="-1"`, но не ловушку и не управление фокусом, поэтому Rust-хост сам размещает и восстанавливает фокус.
- Escape доходит до рамки, только пока `closable` (значение по умолчанию) истинно. В Vue клавиша читается на корне и уступает вложенному элементу управления, который уже вызвал `preventDefault`; в Rust, без ловушки, она видна только пока фокус внутри диалога.
- Поскольку провайдеры рендерятся в своём iframe, внутренний путь с клавиатуры у испытания принадлежит Cloudflare или Google. Ни модальное окно, ни виджет не добавляют вокруг него ориентир (landmark) или подпись.
- Автоматическое закрытие при ошибке молчит: ничто не объявляет, что модальное окно исчезло. Хост, которому нужно озвучиваемое сообщение об ошибке, рендерит после закрытия собственный live-регион.
- Слот дочерних элементов в Rust — это место, где живёт поле ответа, и это поле — единственный ввод капчи в Rust-форме, доступный с клавиатуры, — дай ему настоящий `<label>`, а не placeholder.

## Связанные компоненты

- [CaptchaWidget](./captcha-widget.md) — виджет, который размещает это модальное окно, и встроенная альтернатива.
- [Modal](./modal.md) — рамка под ним со своим контрактом ширины, внутренних отступов и закрытия.
- [AuthSubmitButton](./auth-submit-button.md) — элемент управления отправкой, который открывает это модальное окно в момент отправки.
