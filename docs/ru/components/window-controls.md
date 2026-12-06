---
title: Управление окном
icon: app-window-mac
component:
  layer: layer3
  group: window-desktop
  order: 450
  vue: HkWindowControls
  rust: WindowControls
---

# WindowControls Управление окном

`HkWindowControls` — это группа кнопок "свернуть / развернуть / закрыть" для хоста, который уже владеет оформлением своего окна. Он рендерит три кнопки со значками без рамок внутри одного `.hk-window-controls`, просит оболочку выполнить действие и заново считывает состояние разворота оболочки, чтобы средний глиф следовал за реальным окном, а не за локальным предположением.

Режим **намеренно задаётся явно**: `variant` — обязательное свойство без значения по умолчанию, и у него ровно два значения. `standard` — это три призрачные кнопки в размерном шаге оформления заголовка, для заголовков высотой по содержимому — хост сохраняет канонический отступ от правого края. `flush` — это прижатые к краю квадраты, заполняющие высоту хоста, для действительно тонких полос заголовка, у которых кнопка закрытия должна касаться рамки. Опустите вариант — и ничего не отрендерится.

- **Полоса заголовка** с заголовком, подзаголовком и этими кнопками в одной строке — это [TitleBar](./title-bar.md); они соседи, и ни один не монтирует другой.
- Группа рассчитана на десктопную оболочку. `resolveWindowApi()` находит оконный API Tauri `__TAURI__` или его IPC-поверхность `__TAURI_INTERNALS__`; без оболочки, на платформах Apple или при недопустимом варианте компонент рендерит `null`.
- Форма для Rust, `WindowControls`, сохраняет два из этих трёх условий в виде свойства и явно описывает различие — см. "Отличия".

## Импорт

```tsx
import { HkWindowControls, isApplePlatform, type WindowControlsVariant } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // WindowControls, WindowControlsVariant, WindowControlAction, WindowControlWiring
use hikari_components::prelude::*; // WindowControlsProps, rsx!, VNode
```

`HkWindowControls` — это экспорт по умолчанию своего модуля, и он также экспортируется из барела вместе с `isApplePlatform` (проверкой Apple, по которой рендер ставит условие) и псевдонимом типа `WindowControlsVariant`. Rust-форма — обычная функция, `WindowControls(WindowControlsProps { … })`, а `WindowControlsVariant` / `WindowControlAction` / `WindowControlWiring` — это имена из корня крейта, которых **нет** в прелюдии — импортируйте их из `hikari_components::*`.

## Два режима

`standard` рендерит три `button.hk-window-controls__btn` с 16px глифами Lucide (глиф восстановления меньше — 14px), комфортными промежутками и лёгкой скруглённой красной заливкой при наведении на кнопке закрытия. `flush` добавляет модификатор `hk-window-controls--flush`, убирает радиус, растягивает каждую кнопку до высоты хоста и уменьшает глифы до 14 / 12 / 14px. Только `flush` вообще порождает класс-модификатор — `--standard` не существует.

Корень несёт `data-tauri-drag-region="false"`, и именно это не даёт кликам по самой группе быть проглоченными окружающей полосой заголовка как перетаскивание окна.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "flex", gap: "16px", alignItems: "center" };

export default () => (
  <div style={frame}>
    <span>Rendered only inside a desktop shell.</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls { variant: Some(WindowControlsVariant::Standard) }
        WindowControls { variant: Some(WindowControlsVariant::Flush), maximized: true }
        WindowControls { variant: None }
    }
}
```

Это единственная карточка на странице без видимого двойника в Rust, и причина в факте, а не в упущении: **Vue-компонент не может отрендериться во вкладке браузера.** Его условие рендера — `isApplePlatform()` → `resolveWindowApi()` → проверка варианта, а на обычной странице `resolveWindowApi()` ничего не возвращает, поэтому TSX-пример смонтировал бы `null`. У зеркала на Rust такого зонда нет — оно рендерит то, что описывает хост, — поэтому его карточка показывает все три случая: standard, развёрнутую группу flush и явный `variant: None`, который не рисует ничего (пустой третий слот в рамке).

Эта асимметрия — самое важное на этой странице: **Vue-компонент — это интеграция с оболочкой, а Rust-компонент — это отрисовка состояния оболочки.** Хост, который просматривает страницы в браузере, от Vue не получает элементов управления, а от Rust — полную группу.

## Состояние разворота и проводка

`maximized` — это место, где две реализации идут противоположными путями. Vue владеет им: локальный `ref` питается `watchMaximizedState(win, …)` — общим помощником среды выполнения, который считывает оболочку один раз, перечитывает её при каждом событии изменения размера и откатывается к ограниченному опросу, только когда оболочка никогда не публикует события. Этот наблюдатель — единственный путь чтения, и `toggleMaximize` перечитывает `isMaximized()` после вызова, чтобы глиф никогда не лгал, даже если оболочка присылает устаревшее изменение размера. Зеркало принимает `maximized` как свойство и сообщает три намерения через `on_minimize` / `on_toggle_maximize` / `on_close`, потому что у tairitsu нет ни оконного API, ни состояния сигналов.

```hikari tsx
import { HkWindowControls } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkWindowControls variant="flush" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;gap:16px;align-items:center",
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_minimize: Some(event_handler(|_event: MouseEvent| {})),
            on_toggle_maximize: Some(event_handler(|_event: MouseEvent| {})),
        }
        WindowControls {
            variant: Some(WindowControlsVariant::Standard),
            on_close: Some(event_handler(|_event: MouseEvent| {})),
        }
    }
}
```

Читайте две группы в Rust как правило вывода отключённого состояния, ставшее видимым (проверено их рендерингом: в снятой разметке `disabled="disabled"` стоит ровно на кнопке закрытия первой группы и на кнопках "свернуть" и "развернуть" второй). **[D]** зеркало отключает кнопку, обратный вызов которой равен `None`, — в первой группе живы "свернуть" и "развернуть", а кнопка закрытия **`disabled`**; во второй жива кнопка закрытия, а "свернуть" и "развернуть" отключены. Это единственное поведенческое дополнение зеркала, и оно существует потому, что исходник Vue сам говорит, что отклонённый вызов оболочки "не должен никогда выглядеть как работающая кнопка": глиф без проводки сохраняет форму, но не должен читаться как живой. Vue, напротив, всегда объявляет три живых обработчика и проглатывает отказ в `ignore(pending)` — отклонённый вызов оболочки оставляет кнопку включённой и её глиф прежним.

Полностью подключённая группа побайтово идентична у обоих: при наличии всех трёх обратных вызовов зеркало не испускает атрибут `disabled` вообще, а размеры глифов, `aria-label` и пары классов — это та же разметка Lucide.

TSX-карточка выше — это самая короткая честная форма — одна группа flush в оболочке, в которую она отрендерится.

## Отличия

- **[D] вывод отключённого состояния** (выше) — единственное поведенческое различие.
- **[D] подписи читаются из i18n.** Vue жёстко зашивает английские литералы `Minimize` / `Maximize` / `Restore` / `Close`; зеркало разрешает `components.hk.windowControls.{minimize,maximize,restore,close}` с теми же английскими словами в качестве запасных значений, поэтому английский DOM идентичен, а сборка, несущая эти четыре ключа, локализует группу.
- **[D] `class`** добавляется зеркалом последним; Vue сам объединяет класс из fallthrough.
- Три факта о хосте — платформа Apple, недопустимый вариант, отсутствие оболочки — в зеркале сводятся в одно свойство: `variant: Option<WindowControlsVariant>`, где `None` возвращает пустой узел. Передавайте `None` на macOS (система владеет "светофором") и в любом превью без оболочки.
- Зеркало предоставляет чистые функции решений, которые хост, возможно, захочет повторить: `window_controls_button_disabled`, `window_controls_label`, `window_controls_buttons` и `window_controls_root_classes`. Сторона Vue держит то же знание внутри функции рендера, кроме `isApplePlatform()`, которая экспортируется.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `variant` | `String as PropType<WindowControlsVariant>` | — | ✓ |

### Rust

**Свойства** — `WindowControls`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `variant` | `Option<WindowControlsVariant>` | `None` | REQUIRED — no default. |
| `maximized` | `bool` | `false` | Controlled maximized state (Vue: the local ref fed by `isMaximized` / `onResized`). |
| `class` | `String` | `""` | Extra class appended to the root. |
| `on_minimize` | `Option<EventHandler<MouseEvent>>` | `None` | Minimize intent (Vue: `win.minimize()`). |
| `on_toggle_maximize` | `Option<EventHandler<MouseEvent>>` | `None` | Maximize/restore intent (Vue: `win.toggleMaximize()` + an `isMaximized` re-read, which the host performs to keep `maximized` truthful). |
| `on_close` | `Option<EventHandler<MouseEvent>>` | `None` | Close intent (Vue: `win.close()`). |

<!-- api:end -->

## Доступность

- Каждый элемент управления — это `<button type="button">` с `aria-label` — "Minimize", "Maximize" / "Restore", "Close" — а глиф внутри имеет `aria-hidden="true"`, поэтому имя — это подпись и только она. В среде выполнения с языковым набором имена зеркала — это переводы этого набора, а не английский.
- Имя средней кнопки меняется вместе с управляемым состоянием: развёрнутое окно объявляет "Restore", а не "Maximize". Обе реализации привязывают это к одному и тому же свойству, поэтому хост, который забыл переключить `maximized`, оставляет и подпись неверной — подпись честно сообщает то, что говорит свойство.
- Отключённый (`disabled`) элемент управления (выведенное состояние зеркала) пропускается в порядке табуляции и объявляется как недоступная `button`; он сохраняет своё имя, поэтому пользователь экранного диктора слышит, что закрытие существует, но недоступно, а не находит ничего.
- Глиф не раскрывается: группа добавляет в дерево доступности три имени и ничего больше. У корня нет ни роли группы, ни `aria-label`, поэтому три кнопки не объявляются как набор — их читают как оформление окна именно благодаря контексту окружающей полосы заголовка.
- Порядок фокуса — слева направо в порядке рендера (свернуть, развернуть/восстановить, закрыть), что ставит закрытие последним — соглашение ОС. Компонент не добавляет ни скользящего tabindex, ни ловушки клавиатуры.
- Корень несёт `data-tauri-drag-region="false"`, поэтому нажатие в любом месте кнопки — это нажатие, а не перетаскивание окна; это важно для касаний и для пользователей, которые кликают у самого края рамки.

## Связанные компоненты

- [TitleBar](./title-bar.md) — полоса заголовка, которая сама рисует три своих кнопки и заголовок, когда у хоста ещё нет строки заголовка.
