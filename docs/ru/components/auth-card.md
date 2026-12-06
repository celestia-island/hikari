---
title: Карточка авторизации
icon: id-card-lanyard
component:
  layer: layer3
  group: auth-identity
  order: 10
  vue: HkAuthCard
  rust: AuthCard
---

# AuthCard Карточка авторизации

`HkAuthCard` — это оболочка, в которой рисуется каждая поверхность входа Celestia: центрированный заголовок (необязательный логотип, название, необязательный подзаголовок) над телом формы в один столбец, плюс необязательная полоса подвала для строк, которые стоят под формой, — «запомнить меня», согласие с протоколом, ссылка «создать аккаунт». Она владеет рамкой карточки и плавным переходом высоты, но никогда не полем.

`AuthCard` — Rust-зеркало этой оболочки, в `hikari_components::auth` (доступно из корня крейта, в отличие от зеркал `theme::`).

- Обращайся к ней, когда поверхность *и есть* форма: вход, регистрация, первичная настройка. Экран без формы — заставка перенаправления, обмен на колбэке, конечная страница успеха — это [AuthHandoff](./auth-handoff.md), который рисует ту же грамматику `.s-auth-card` внутри [AuthScreen](./auth-screen.md).
- Карточка — это рамка, а не система форм: поля, баннеры валидации и кнопка отправки — разметка хоста, а макет слотов карточки — это весь контракт (заголовок / тело / подвал, описано ниже).
- Карточка **не поставляет собственную таблицу стилей**. Её геометрия — это словарь авторизации `s-*` в `packages/vue/src/styles/admin-tokens.scss`; хост, рендерящий Rust-форму, должен загрузить слой оформления `vue-admin-tokens`, иначе карточка вообще не отрисуется.

## Импорт

```tsx
import { HkAuthCard } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AuthCard
use hikari_components::prelude::*; // AuthCardProps, rsx!, VNode
```

Rust-форма — обычная функция, `AuthCard(AuthCardProps { … })`; внутри `rsx!` элементная форма — `AuthCard { … }`. Четыре слота соответствуют один к одному: слот Vue `logo` — это `logo`, слот по умолчанию — это `children` (у него есть значение по умолчанию, поэтому это голый `Element` — пиши `children: rsx! { … }`, а не `Some(…)`), а `footer` — это `footer`, `Option<Element>`, поэтому он принимает `Some(rsx! { … })`.

## Рамка и что получает каждый слот

Корень — это обёртка `div.s-auth-card-height` вокруг `div.s-auth-card`; обёртка существует ради контракта высоты, описанного в следующем разделе, и больше ни для чего. Внутри карточки строки фиксированы: `div.s-auth-header` (логотип, `h1.s-auth-title` и `p.s-auth-subtitle` только когда подзаголовок непустой), `div.s-auth-form` для тела и `div.s-auth-footer`, когда передан слот подвала.

`footer` — это flex-**столбец**, подобранный под самую широкую строку и центрированный в карточке: каждый дочерний элемент слота — отдельная строка, и строки делят один левый край. Строка, которая должна читаться как одна линия, обязана быть одним дочерним элементом — два дочерних элемента верхнего уровня никогда не делят строку. Отставленный блок `methods` между формой и подвалом удалён (выбор метода живёт в группе сегментов своего потока, а не в строках, сложенных под формой).

Ограничение ширины — одно пользовательское свойство, `--hk-auth-card-max-width` (запасное значение `28rem`): задай его на любом предке, чтобы разом ограничить ширину всех поверхностей авторизации.

```hikari tsx
import { HkAuthCard, HkButton, HkCheckbox, HkInput } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const field: CSSProperties = { display: "grid", gap: "12px" };
const row: CSSProperties = { display: "flex", gap: "8px", alignItems: "center" };

export default () => (
  <HkAuthCard
    title="Sign in"
    subtitle="Continue to your workspace"
    v-slots={{
      logo: () => <span style={{ fontWeight: "700" }}>Celestia</span>,
      default: () => (
        <div style={field}>
          <HkInput label="Email" type="email" placeholder="you@example.com" />
          <HkButton variant="primary" block>Continue</HkButton>
        </div>
      ),
      footer: () => [
        <span style={row}>
          <HkCheckbox modelValue={false} label="Remember me" />
        </span>,
        <a href="#reset">Forgot your password?</a>,
      ],
    }}
  />
);
```

```hikari rust
rsx! {
    AuthCard {
        title: "Sign in".to_string(),
        subtitle: Some("Continue to your workspace".to_string()),
        logo: Some(rsx! { span { style: "font-weight:700", "Celestia" } }),
        children: rsx! {
            div { style: "display:grid;gap:12px",
                Input {
                    label: Some("Email".to_string()),
                    input_type: Some("email".to_string()),
                    placeholder: Some("you@example.com".to_string()),
                }
                Button { variant: ButtonVariant::Primary, block: true, "Continue" }
            }
        },
        footer: Some(rsx! {
            span { style: "display:flex;gap:8px;align-items:center",
                Checkbox { checked: false, label: Some("Remember me".to_string()) }
            }
            a { href: "#reset", "Forgot your password?" }
        }),
    }
}
```

## Контракт плавной высоты

Содержимое карточки определяется потребителем — вкладки каналов подменяют тела, появляются баннеры валидации, переключение языка перекраивает подписи, — и иначе её высота скакала бы между двумя макетами. Обёртка владеет явной `height` и анимируется к естественной высоте карточки:

- **монтирование**: обёртка задаёт свою высоту из `offsetHeight`, пока анимируемое состояние невозможно, поэтому первая отрисовка никогда не анимируется;
- `ResizeObserver` на карточке (не на обёртке) срабатывает при изменении, вызванном содержимым; изменения меньше 1px игнорируются, чтобы шум округления не мог запустить цикл;
- реальное изменение добавляет `s-auth-card--measuring` — единственное место, где применяется `overflow: hidden`, — затем перезаписывает высоту, и CSS-переход анимирует обёртку;
- обрезка снимается по собственному `transitionend` обёртки (`propertyName === "height"`), а если он так и не придёт — по страховочному таймеру на 450 ms. Между анимациями карточка не несёт обрезки, поэтому её тень, кольца фокуса и поповеры никогда не обрезаются в состоянии покоя;
- `prefers-reduced-motion: reduce` отключает переход, поэтому наблюдатель записывает высоту напрямую, **не** открывая окно измерения (обрезка, удерживаемая ради страховки, обрезала бы тень, и ничто анимированное её не маскировало бы).

`smoothHeight: false` полностью отключает это: обёртка всё равно рендерится (форма DOM остаётся стабильной), но ни стиль высоты, ни наблюдатель, ни слушатели не устанавливаются. Свойство читается **один раз при монтировании** — переключения в рантайме игнорируются, поэтому для применения нового значения нужно перемонтировать с изменённым `:key`. Без `ResizeObserver` компонент деградирует так же.

`[D]` Rust-компонент `AuthCard` принимает `smooth_height`, и он **не действует**: в зеркале нет покомпонентно связанной пары «ref плюс наблюдатель», поэтому высота не задаётся, а её изменения скачут. Обёртка `.s-auth-card-height` всё равно рендерится, поэтому селекторы хоста, которые адресуют `.s-auth-card` как прямого потомка, продолжают работать, а переход и отказ от анимации при reduced-motion в таблице стилей остаются безвредными и без него.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";

export default () => (
  <div style={{ display: "grid", gap: "16px" }}>
    <HkAuthCard title="Animated" subtitle="The wrapper tracks the natural height">
      <p>Short body.</p>
    </HkAuthCard>
    <HkAuthCard smoothHeight={false} title="Static" subtitle="Height changes snap">
      <p>Short body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px",
        AuthCard {
            title: "Animated".to_string(),
            subtitle: Some("The wrapper tracks the natural height".to_string()),
            children: rsx! { p { "Short body." } },
        }
        AuthCard {
            title: "Static".to_string(),
            subtitle: Some("Height changes snap".to_string()),
            smooth_height: false,
            children: rsx! { p { "Short body." } },
        }
    }
}
```

## Ограничения ширины: одно свойство, три пресета

Vue публикует ограничение **только** как пользовательское свойство. Rust-форма добавляет `max_width`, который принимает `sm` (22rem), `md` (каноническое `28rem`) или `lg` (36rem) либо любое значение CSS `max-width`, переданное дословно; зеркало разрешает пресет и публикует ровно тот же `--hk-auth-card-max-width` инлайн на обёртке, поэтому обёртка и карточка по построению остаются на одном числе. Пустой `max_width` или состоящий только из пробелов считается незаданным: атрибут `style` вообще не выводится, и действует запасное значение `28rem` из таблицы стилей — та же форма, что у Vue, задающего свойство пустым.

`class` — явное свойство Rust, добавляемое к обёртке (Vue пробрасывает `attrs.class` в то же место); отставленный прямой проброс `style` заменён на `max_width`.

```hikari tsx
import { HkAuthCard } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const three: CSSProperties = { display: "grid", gap: "16px", gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default () => (
  <div style={three}>
    <HkAuthCard title="Default" subtitle="28rem">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Capped" subtitle="The sheet's own cap">
      <p>Body.</p>
    </HkAuthCard>
    <HkAuthCard title="Footer" subtitle="Rows share one left edge" v-slots={{ footer: () => <span>Terms</span> }}>
      <p>Body.</p>
    </HkAuthCard>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))",
        AuthCard {
            title: "Default".to_string(),
            subtitle: Some("28rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Capped".to_string(),
            subtitle: Some("18rem via the property".to_string()),
            max_width: Some("18rem".to_string()),
            children: rsx! { p { "Body." } },
        }
        AuthCard {
            title: "Footer".to_string(),
            subtitle: Some("Rows share one left edge".to_string()),
            children: rsx! { p { "Body." } },
            footer: Some(rsx! { span { "Terms" } }),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `subtitle` | `String` | `""` | — |
| `smoothHeight` | `Boolean` | `true` | — |

### Rust

**Свойства** — `AuthCard`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `title` | `String` | `""` | Header title (Vue: `title`, required). |
| `subtitle` | `Option<String>` | `None` | Header subtitle; empty/absent renders no line. |
| `logo` | `Option<Element>` | `None` | Header logo slot (Vue: the `logo` slot), rendered before the title inside `.s-auth-header`. |
| `children` | `Element` | `(empty)` | Card body — Vue's default slot, rendered inside `.s-auth-form`. |
| `footer` | `Option<Element>` | `None` | The `footer` slot: one centered row per child under the card body. |
| `smooth_height` | `bool` | `true` | Vue: `smoothHeight` (default true). |
| `max_width` | `Option<String>` | `None` | Card cap: a preset name (`sm` / `md` / `lg`) or any CSS `max-width` value; unset keeps the sheet's own `28rem` fallback. |
| `class` | `String` | `""` | Host class, appended to the `.s-auth-card-height` wrapper (Vue falls `attrs.class` through to the root element). |

<!-- api:end -->

## Доступность

- Заголовок — это заголовок карточки: `title` становится `h1`, поэтому страница с одной карточкой авторизации имеет ровно один заголовок верхнего уровня. Поверхность, у которой уже есть свой `h1` (оболочка со своим заголовком страницы), получит второй — у карточки нет ручки уровня заголовка.
- `subtitle` — это `<p>`, а не заголовок, и при пустом значении он пропускается целиком, поэтому пустая строка никогда не оставляет пустой абзац в дереве доступности.
- Карточка не добавляет ни своего ориентира (landmark), ни своей роли ARIA: именование и группировка идут от того, что хост кладёт внутрь. Оберни тело в настоящий `<form>`, чтобы получить семантику формы; подвал — это обычный `div`, строками которого служит то, что написал хост.
- Слот логотипа рендерится **до** `h1` в том же заголовке, поэтому текстовый логотип читается раньше названия. Логотипу `<img>` нужен собственный `alt`; декоративная метка должна получить `alt=""`, чтобы её пропустили.
- `--hk-auth-card-max-width` меняет только отрисованную ширину; он не добавляет контракта перекомпоновки, и карточка никогда не прокручивается изнутри — длинный подвал делает карточку выше, а не прокручиваемой.
- Обёртка плавной высоты — обычный `div` с переходом. Её измерительная обрезка длится не дольше одного перехода (или 450 ms) и никогда не применяется в состоянии покоя, поэтому она не может скрыть сфокусированный элемент от дерева доступности или от указателя дольше, чем длится анимация.

## Связанные компоненты

- [AuthScreen](./auth-screen.md) — полноэкранная оболочка, которая центрирует эту карточку между полосой заголовка и подвалом соответствия.
- [AuthHandoff](./auth-handoff.md) — экраны входа без формы (перенаправление, завершение, успех, ошибка, истечение).
- [AuthSubmitButton](./auth-submit-button.md) — элемент отправки, который принадлежит телу карточки.
