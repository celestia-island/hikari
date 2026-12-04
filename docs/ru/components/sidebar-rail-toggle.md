---
title: SidebarRailToggle Переключатель рейки боковой панели
icon: panel-left-close
component:
  layer: layer2
  group: navigation
  order: 50
  vue: HkSidebarRailToggle
  rust: SidebarRailToggle
---

# SidebarRailToggle Переключатель рейки боковой панели

`HkSidebarRailToggle` — небольшая круглая кнопка, сворачивающая боковую панель до её рейки значков и выпускающая её обратно. Она перекинута через границу панели, обращённую к содержимому, — центр круга лежит на линии границы, так что половина свешивается над содержимым, — и она невидима и не нажимаема, пока регион боковой панели не наведён или не сфокусирован. Геометрия, раскрытие и затухание живут в таблице стилей рейки, а не в разметке этого компонента.

- Элемент управления принадлежит панели, умеющей рейку. Во Vue свойство `collapsible` у [Sidebar](./sidebar.md) монтирует его за вас и подключает щелчок к автомату состояний рейки; эта страница документирует кнопку, которую вы получаете, когда хост размещает её сам.
- Передачу содержимого между рейкой и полной шириной выполняет `SidebarRailSwap`; этот компонент лишь просит переворот. Панель и автомат состояний — [Sidebar](./sidebar.md).
- Это элемент хрома, а не навигационная строка: для строк внутри панели используйте [NavItem](./nav-item.md) или [NavSidebar](./nav-sidebar.md).

## Импорт

```tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // SidebarRailToggle, RailToggleAction, is_pointer_over_rail_toggle
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```
Rust-форма — обычная функция, `SidebarRailToggle(SidebarRailToggleProps { … })`. Внутри `rsx!` любое свойство можно опустить, а опущенный `expanded` равен `true` — то же значение по умолчанию, что во Vue.

## Состояние и направление глифа

`expanded` описывает *боковую панель*, а не кнопку: `true` (по умолчанию) означает, что панель на полную ширину и нажатие её свернёт, `false` — что это рейка значков и нажатие её развернёт. Нажатие порождает `toggle` без полезной нагрузки; компонент сам ничего не переворачивает, поэтому состоянием владеет хост и передаёт новое значение обратно.

Глиф следует этому направлению — и это направление *действия*, а не панели. На полной ширине кнопка показывает два сходящихся шеврона (›‹, «сожми боковую панель внутрь»); на рейке они расходятся (‹›, «выпусти обратно»). Пара зеркально симметрична, поэтому вёрстке справа налево не нужен переворот глифа, а шевроны нарисованы без стержня, чтобы читаться как сжатие, а не как стрелки к цели.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "16px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(true);
  return (
    <div style={host}>
      <span>{expanded.value ? "Full width" : "Icon rail"}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;justify-content:space-between;gap:16px;height:96px;padding:0 24px;border-radius:12px;background:#eef2f7",
        span { "Collapse →" }
        SidebarRailToggle { expanded: true }
        span { "Expand →" }
        SidebarRailToggle { expanded: false }
    }
}
```
Образец Vue живой: нажатие порождает `toggle`, и хост переворачивает свой флаг, что меняет глиф и подпись. Снимок Rust — застывший кадр, он не выполняет обработчиков, — поэтому показывает оба состояния рядом; живой хост хранит `expanded` так же и получает переворот через `on_toggle`.

Оба образца нарисованы на простом светлом блоке, а не на настоящей боковой панели, поэтому ничто не наведено, и у региона нет класса `hk-sidebar-rail-host`: два круга сидят в `opacity: 0`. Это живой элемент управления, погашенный, — проведите указателем над блоком (или Tab в него), и они появятся.

## Где он должен сидеть: раскрытие и проверка попадания

Кнопка `opacity: 0; pointer-events: none`, пока её регион-предок не задействован. Селекторы раскрытия привязаны к предку, несущему `hk-sidebar-rail-host`:

```css
.hk-sidebar-rail-host:hover .hk-sidebar-rail-toggle,
.hk-sidebar-rail-host:focus-within .hk-sidebar-rail-toggle { opacity: 1; pointer-events: auto; }
```
Поэтому у хоста, который не несёт этот класс, элемент управления рендерится невидимым и недостижимым — присутствует в разметке, но ни виден, ни кликабелен. [Sidebar](./sidebar.md) сама ставит класс, когда задан `collapsible`; хост, собранный вручную, должен его добавить. Тот же класс объявляет токены геометрии, которые читает положение круга (`--hk-sidebar-rail-toggle-size: 24px`, `--hk-sidebar-rail-border-width: 1px`), поэтому перенастройка должна попасть на хост или между хостом и переключателем, никогда на предка выше.

Поскольку круг сидит на собственной поверхности наведения рейки, указатель, задержавшийся на кнопке, иначе взвёл бы подглядывание панели и открыл выдвижную панель под курсором. Хосты предотвращают это, подавая геометрическую проверку попадания в автомат состояний: `isPointerOverRailToggle(host, x, y)` ищет `.hk-sidebar-rail-toggle` внутри хоста и сообщает, лежит ли точка в пределах двух пикселей от его блока. Геометрия, а не `event.target`, — намеренно: до раскрытия кнопка `pointer-events: none`, поэтому цель указателя — элемент под ней, и проверка попадания по цели сказала бы «не на переключателе».

```hikari tsx
import { HkSidebarRailToggle, isPointerOverRailToggle } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const host: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  height: "96px",
  padding: "0 24px",
  borderRadius: "12px",
  background: "#eef2f7",
};

export default () => {
  const expanded = ref(false);
  const resting = ref("move the pointer over the button");
  const track = (event: PointerEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    resting.value = isPointerOverRailToggle(target, event.clientX, event.clientY)
      ? "the pointer is on the toggle"
      : "the pointer is elsewhere in the host";
  };
  return (
    <div style={host} onPointermove={track}>
      <span>{resting.value}</span>
      <HkSidebarRailToggle expanded={expanded.value} onToggle={() => { expanded.value = !expanded.value; }} />
    </div>
  );
};
```
Хост выше несёт собственные имена классов только ради демо (он не ставит `hk-sidebar-rail-host`), поэтому кнопка показана здесь собственными стилями документа; проверка попадания — та часть, которую стоит прочитать: это тот же вызов, который [Sidebar](./sidebar.md) делает на каждом движении и входе указателя.

## Доступное имя и состояние

Круг — стандартная кнопка-значок на своей ступени в 24px с вариантом ghost, а пара шевронов — 14px. Круглая форма не встроена: `.hk-icon-button` рисует углы из `--hi-icon-button-radius`, который по умолчанию равен углу в 8px. Таблица стилей рейки перенаправляет эту переменную на `.hk-sidebar-rail-toggle .hk-icon-button`, поэтому кнопка круглая, только внутри обёртки `.hk-sidebar-rail-toggle`, которую этот компонент рендерит всегда.

Доступное имя приходит из таблицы перевода и следует за состоянием — `hikari::sidebar.collapse` («Collapse sidebar») на полной ширине, `hikari::sidebar.expand` («Expand sidebar») на рейке, — поэтому кнопка всегда описывает действие, которое выполнит. `aria-expanded` всегда рендерится как литерал `"true"` / `"false"`, тогда как атрибут `data-expanded` обёртки присутствует только на полной ширине; разметка состояния — для таблицы стилей, а ARIA-состояние — для вспомогательных технологий.

Имя разрешается поиском, поэтому строки одинаковы в обеих формах; зеркало Rust читает свои ключи бандла (`components.hk.sidebarRailToggle.*`) с тем же английским как откатом, и два семейства ключей должен держать в шаге тот, кто поставляет локали.

```hikari tsx
import { HkSidebarRailToggle } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "24px", padding: "16px 24px", borderRadius: "12px", background: "#eef2f7" };

export default () => (
  <div style={row}>
    <HkSidebarRailToggle expanded />
    <HkSidebarRailToggle expanded={false} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:24px;padding:16px 24px;border-radius:12px;background:#eef2f7",
        SidebarRailToggle { expanded: true }
        SidebarRailToggle { expanded: false }
    }
}
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `expanded` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `toggle` | — |

### Rust

**Свойства** — `SidebarRailToggle`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `expanded` | `bool` | `true` | True while the sidebar is at FULL width (clicking will collapse); false while it is an icon rail (clicking will expand). |
| `on_toggle` | `Option<EventHandler<()>>` | `None` | The `toggle` emit (Vue: `emits: { toggle: () => true }`, no payload). |
| `class` | `String` | `""` | Fallthrough host class on the positioning wrapper (Vue: the single-root attr merge). |

<!-- api:end -->
## Доступность

- Элемент управления — настоящая `<button type="button">`, поэтому до неё доходят Tab, она нажимается Enter или Space и никогда не отправляет форму.
- Её имя всегда называет действие для текущего состояния («Collapse sidebar» / «Expand sidebar»), что и нужно пользователю скринридера перед нажатием; сами шевроны `aria-hidden`.
- `aria-expanded` зеркалирует состояние с обеих сторон. Заметьте направление: оно сообщает, развёрнута ли *боковая панель*, поэтому на полной ширине кнопка, объявляющая «Collapse sidebar», ещё и `aria-expanded="true"` — согласуется с элементом раскрытия, но имя и состояние указывают в противоположные стороны — эта противоположность следует по конструкции из именования действия при публикации состояния панели, и это не ошибка.
- Клавиатурный путь к кнопке идёт через раскрытие региона по `:focus-within`: Tab в боковую панель делает круг видимым, а Tab доходит до него в порядке документа (это последний ребёнок панели, после вырезающей обёртки). Хост, собранный вручную, рендерящий переключатель вне фокусируемого региона, теряет этот аффорданс.
- Escape, нажатый при открытой выдвижной панели подглядывания, закрывает подглядывание; эта привязка принадлежит автомату состояний в [Sidebar](./sidebar.md), а не кнопке.
- Блок круга — 24px, что ниже рекомендации по сенсорной цели в 44px. Его кольцо рисуется таблицей стилей волосяной тенью, а изменения «чернил» при наведении и фокусе приходят из семейства кнопок-значков, поэтому он остаётся читаемым в этом размере — но в вёрстке только для касания хост должен поместить его в большую область нажатия.

## Связанные компоненты

- [Sidebar](./sidebar.md) — панель, умеющая рейку, которая монтирует эту кнопку, раскрывает её и владеет состоянием свёртки.
- [SidebarRailSwap](./sidebar-rail-swap.md) — передача содержимого между рейкой и полной формой, которую приводит в действие переворот.
- [NavItem](./nav-item.md) — строки внутри панели, в их значковой и полной плотностях.
- [NavSidebar](./nav-sidebar.md) — готовая полоса таких строк.
