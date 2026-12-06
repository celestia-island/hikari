---
title: Граница ошибок
icon: shield-alert
component:
  layer: layer3
  group: status-feedback
  order: 80
  vue: HkErrorBoundary
  rust: ErrorBoundary
---

# ErrorBoundary Граница ошибок

`HkErrorBoundary` — это встроенная защита от падений: она оборачивает поддерево, перехватывает всё, что потомок выбрасывает во время отрисовки или в хуке жизненного цикла, не даёт ошибке распространяться дальше и подменяет поддерево общей страницей ошибки — той же карточкой, что используют полноэкранные перехваты, в её варианте `inline` — с тональным значком, именем ошибки в виде чипа, сообщением, сырыми name / message / stack в панели подробностей фиксированной высоты и кнопкой повтора.

`ErrorBoundary` — Rust-зеркало. Оно **не** является перехватчиком: форма в Rust — это управляемый слот ошибки, потому что в этом фреймворке нет хука перехвата ошибок.

- Обращайся к нему вокруг любого поддерева, которое может отказать независимо — панели настроек, панели данных, стороннего виджета, — чтобы одно падение стоило одного региона, а не страницы.
- Для всей страницы есть страничный собрат — [ErrorLanding](./error-landing.md) в его варианте `page`; для ошибок, которые вообще никто не перехватил, смонтируй `createErrorReporting` и дай завладеть [ErrorReportingOverlay](./error-reporting-overlay.md).
- Граница отрисовывает страницу ошибки, а не собственный резервный вариант: облик семейства — это один дизайн, а хост, который хочет другую карточку, передаёт `fallback`.

## Импорт

```tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
```

```rust
// The mirror lives in the crate's `theme` module, not at its root.
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{BoundaryError, error_boundary_capture};
```

Rust-импорт намеренно длинный. `ErrorBoundary` объявлен в `theme/error_boundary.rs`, а собственный `pub use theme::{ … }` корня крейта переэкспортирует **API** темы (`ThemeProvider`, палитры, реестр), а не этот компонент, поэтому ни `use hikari_components::*`, ни голый `ErrorBoundary { … }` его не привносят. Против гейта испробованы два написания, и оба падают:

- голый `ErrorBoundary { … }` поверх glob'ов обёртки примера — `error[E0425]: cannot find function, tuple struct or tuple variant `ErrorBoundary` in this scope`;
- `rsx! { hikari_components::theme::ErrorBoundary { … } }` — `error: unexpected token` под именем компонента (блок компонента в `rsx!` принимает идентификатор, а не путь).

Работает блочный `use hikari_components::theme::ErrorBoundary;` перед `rsx!` — так и делает каждый фенс на этой странице. Функция принимает свою структуру свойств, поэтому фенс называет и `ErrorBoundaryProps` — она в prelude, и примеры импортируют её рядом с функцией, чтобы фенс читался одинаково независимо от того, что импортируют через glob'ы обёртки.

В отличие от тега компонента, зеркало принимает структуру свойств как аргумент, поэтому каждый Rust-фенс на этой странице отрисовывает его как дочернее выражение — `{ErrorBoundary(ErrorBoundaryProps { … })}` — а не как блок `ErrorBoundary { … }`. Форма с фигурными скобками компилируется и рисует карточку (проверено на гейте; та же форма используется в дереве в `status_bar.rs` и `admin_table_page.rs`).

## Модель перехвата: Vue перехватывает, Rust принимает

В Vue перехват принадлежит границе. `onErrorCaptured` перехватывает ошибку отрисовки потомка, логирует её под `[ErrorBoundary:<name>]`, хранит в локальном ref и возвращает `false`, чтобы остановить распространение. Пока ref не null, компонент отрисовывает резервный вариант (или встроенную страницу ошибки) вместо слота; `retry()` очищает ref, и слот отрисовывается снова.

`[D]` Форма в Rust превращает границу в **управляемый слот ошибки**: хост перехватывает, преобразует в строку и вставляет ошибку через `error`, а `error: None` отрисовывает дочерние элементы дословно — точный эквивалент ветки Vue «ошибка не перехвачена». `on_retry` — глагол повтора: `retry()` в Vue очищал локальный ref, здесь хост сбрасывает `error` обратно в `None` при срабатывании колбэка. Метка в `console.error` тоже хостовая; зеркало отрисовывает, но не логирует.

`BoundaryError { name, message, stack }` — это перехваченная форма, а `error_boundary_capture(name, message, stack)` — нормализация Vue: пустой `name` становится `"Error"`, и именно так приходит бросок, не являющийся `Error`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new Error("The settings pane could not load its schema.");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary name="settings" errorTitle="Settings unavailable">
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let err = error_boundary_capture("Error", "The settings pane could not load its schema.", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "settings".to_string(),
            error: Some(err),
            error_title: "Settings unavailable".to_string(),
            ..Default::default()
        })}
    }
}
```

Карточка в TSX выбрасывает ошибку во время отрисовки, её перехватывает граница, и показывается встроенная страница ошибки; карточка в Rust показывает ту же карточку по ошибке, которую передал хост. В этом вся разница между сторонами на одной картинке.

## Что содержит резервный вариант

Без свойства `fallback` встроенная страница ошибки — это [ErrorLanding](./error-landing.md) в режиме `inline`, получающая следующее:

- `title` — `errorTitle`, или переведённое значение по умолчанию "Something went wrong";
- `description` — `message` ошибки;
- `code` — `name` ошибки, отрисованное как чип, совпадающий по тону;
- `copyText` — отформатированная ошибка, `Name: message` плюс пустая строка и стек, когда он есть, передаваемая встроенному действию копирования страницы ошибки (его подпись может переопределить `copyErrorLabel`);
- слот подробностей — [JsonTree](./json-tree.md) от `{ name, message, stack?, boundary? }`, где `boundary` появляется только когда у границы есть имя, отличное от `"unknown"`;
- ряд действий — одна кнопка `Retry`, чью подпись может переопределить `retryLabel`.

`[D]` Глиф кнопки повтора — `MdiIcon::Loading`, упакованный круговой-стрелочный знак MDI: в наборе значков нет lucide-овского `RefreshCw`. А у действия копирования страницы ошибки в этой среде выполнения нет буфера обмена: оно вызывает `on_copy`, а запись выполняет Rust-хост, который и владеет обратной связью.

`fallback` заменяет всю карточку. В Vue это функция от `(formattedError, retry)` — замыкание повтора передаётся внутрь, так что карточка хоста может повторить, не трогая границу. `[D]` В Rust он принимает только отформатированную ошибку: `Option<Rc<dyn Fn(&str) -> Element>>`, а глагол повтора принадлежит хосту, как и сам перехват.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";

const Boom = () => {
  throw new TypeError("rows.filter is not a function");
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkErrorBoundary
      name="member-list"
      retryLabel="Reload the list"
      copyErrorLabel="Copy the report"
      fallback={(formatted: string, retry: () => void) => (
        <div style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #ccc", borderRadius: "8px" }}>
          <strong>The member list crashed.</strong>
          <code style={{ whiteSpace: "pre-wrap" }}>{formatted}</code>
          <button type="button" onClick={retry}>Try the list again</button>
        </div>
      )}
    >
      <Boom />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use std::rc::Rc;
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{
    error_boundary_capture, ErrorBoundaryProps, ErrorLanding, ErrorLandingProps, ErrorLandingVariant,
};
let err = error_boundary_capture("TypeError", "rows.filter is not a function", "");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "member-list".to_string(),
            error: Some(err),
            fallback: Some(Rc::new(|_formatted: &str| {
                ErrorLanding(ErrorLandingProps {
                    variant: ErrorLandingVariant::Inline,
                    title: "The member list crashed.".to_string(),
                    ..Default::default()
                })
            })),
            ..Default::default()
        })}
    }
}
```

Два резервных варианта намеренно разной формы: вариант для Vue получает отформатированный текст и замыкание повтора, вариант для Rust получает текст и строит карточку сам. Ни один из них не является дефектом зеркала — тип замыкания отличается намеренно.

## Здоровье, восстановление и запись подробностей

Пока граница здорова, она отрисовывает слот по умолчанию дословно — без обёртки, без заглушки, без лишнего `div`. Это важно для CSS: граница, вставленная между flex-родителем и его дочерними элементами, ничего не меняет в макете, пока не упадёт.

Восстановление в обоих языках принадлежит вызывающему коду, но механизм различается. В Vue `retry()` внутренний, и встроенная кнопка вызывает его напрямую; хост-`fallback` получает его вторым аргументом. В Rust ничто внутри компонента не знает об ошибке, поэтому встроенная кнопка Retry лишь вызывает `on_retry`, а хост должен сбросить собственный сигнал. Реактивность принадлежит хосту: граница, продолжающая отрисовывать `error: Some(…)`, продолжает отрисовывать карточку.

Запись подробностей чистая и тестируемая — `name` и `message` всегда, `stack` только когда присутствует, `boundary` только когда имя не `"unknown"`. Именно из-за последнего правила имя по умолчанию вовсе опускает ключ, вместо того чтобы писать `"boundary": "unknown"`.

```hikari tsx
import { HkErrorBoundary } from "@celestia-island/hikari";
import { ref } from "vue";

const failing = ref(true);

const Flaky = () => {
  if (failing.value) throw new Error("Transient failure");
  return <p>The pane rendered after a retry.</p>;
};

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button type="button" onClick={() => { failing.value = !failing.value; }}>
      {failing.value ? "Break it again" : "Retry state"}
    </button>
    <HkErrorBoundary name="flaky-pane">
      <Flaky />
    </HkErrorBoundary>
  </div>
);
```

```hikari rust
use hikari_components::theme::ErrorBoundary;
use hikari_components::theme::{error_boundary_capture, ErrorBoundaryProps};
let healthy = use_signal(|| false);
let retry = healthy.clone();
let err = error_boundary_capture("Error", "Transient failure", "at Flaky (pane.tsx:12:9)");
rsx! {
    div { style: "display:grid;gap:12px",
        {ErrorBoundary(ErrorBoundaryProps {
            name: "flaky-pane".to_string(),
            error: if healthy.read() { None } else { Some(err) },
            on_retry: Some(event_handler(move |()| retry.set(true))),
            children: rsx! { p { "The pane rendered after a retry." } },
            ..Default::default()
        })}
    }
}
```

Карточка в Rust отрисовывает здоровую ветку (снимок сгенерирован с `healthy` равным false), и это та же ветка «слот дословно», в которую Vue попадает после того, как `retry()` очистил его ref.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown"` | — |
| `fallback` | `Function as PropType<(err: string, retry: () => void) => VNode>` | `undefined` | — |
| `errorTitle` | `String` | `""` | — |
| `copyErrorLabel` | `String` | `""` | — |
| `retryLabel` | `String` | `""` | — |

### Rust

**Свойства** — `ErrorBoundary`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `name` | `String` | `"unknown".to_string()` | Boundary identity, reported as `boundary` in the details record (Vue default `"unknown"`, which omits the key). |
| `error` | `Option<BoundaryError>` | `None` | The host-captured error (see the header). |
| `error_title` | `String` | `String::new()` | Headline override for the built-in landing (Vue: `errorTitle`; empty falls back to the landing's own default title). |
| `copy_error_label` | `String` | `String::new()` | Wording override for the landing's built-in copy action (Vue: `copyErrorLabel`). |
| `retry_label` | `String` | `String::new()` | Retry button label override (Vue: `retryLabel`). |
| `fallback` | `Option<Rc<dyn Fn(&str) -> Element>>` | `None` | Host fallback renderer, fed the formatted error (Vue: `fallback(err, retry)` — the retry closure is host-owned here, see the header). |
| `children` | `Element` | `VNode::default()` | The guarded subtree (Vue: the default slot). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | The retry verb — the host clears `error` when it fires. |

<!-- api:end -->

## Доступность

- Резервный вариант — это содержимое, а не диалог: у варианта `inline` страницы ошибки нет оверлея, нет ловушки фокуса и нет `role="alert"`. Ничто не объявляет падение — пользователь скринридера обнаруживает его, перечитав регион. Хост, который должен объявить его, следует обернуть границу в вежливый live-регион.
- Тональный значок декоративен (`aria-hidden`), а чип имени ошибки отрисовывается как текст, поэтому техническое имя читается один раз.
- Подпись панели подробностей ("Raw error details") сама является `aria-hidden`; структуру даёт дерево внутри неё. Панель фиксированной высоты и прокручивается, поэтому длинный стек достижим, но требует прокрутки внутри карточки, а не внутри страницы.
- Кнопка Retry — обычная кнопка с настоящей подписью, достижимая в порядке чтения после сообщения. При ошибке ничто не получает фокус — падение никуда не перемещает фокус, поэтому пользователь клавиатуры остаётся там, где был, а это может быть элемент управления, которого больше не существует.
- В Rust всё поддерево просто отсутствует, пока `error` равен `Some`: дочерние элементы не отрисовываются и не скрываются, поэтому от упавшего дерева в дереве доступности ничего не остаётся.
- Ключ `boundary` в записи подробностей — единственный способ для отчёта сказать, где произошло падение; граница, оставленная с именем по умолчанию, даёт запись вообще без местоположения.

## Связанные компоненты

- [ErrorLanding](./error-landing.md) — карточка, которую отрисовывает граница, в её встроенном варианте.
- [ErrorReportingOverlay](./error-reporting-overlay.md) — та же страница ошибки как перехват на весь вьюпорт для ошибок, которые никто не перехватил.
- [JsonTree](./json-tree.md) — средство просмотра внутри панели сырых подробностей.
