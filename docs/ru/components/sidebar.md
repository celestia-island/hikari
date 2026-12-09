---
title: Боковая панель
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar Боковая панель

`HkSidebar` — причаленная панель, в которой живёт навигационный список: полоса `<header>`, прокручиваемое `<body>` и полоса `<footer>` внутри `<nav>` внутри `<aside>`. Она владеет тремя вещами, которые панель, собранная вручную, постоянно делает неправильно: оверлейной полосой прокрутки, следующей за телом сквозь изменения плотности, положением прокрутки, переживающим свёртку, и — с `collapsible` — всей способностью рейки значков: переключателем, раскрываемым при наведении, выдвижной панелью-подглядыванием и передачей ширины между рейкой и полной плотностью.

- С `mobile` та же панель становится выдвижной панелью на весь экран: хост её переключает, а щелчок по области подложки порождает `close`.
- Строки внутри тела — это [NavItem](./nav-item.md), или целая полоса из них от [NavSidebar](./nav-sidebar.md). След хлебных крошек над страницей — [Breadcrumb](./breadcrumb.md).
- Эта страница только для Vue: `Sidebar` в крейте Rust — нативный компонент крейта Rust (оригинал, существовавший до зеркала), документированный на [Sidebar (Rust)](./sidebar-rust.md), поэтому зеркала этой панели не существует. О самом переключателе рейки см. [SidebarRailToggle](./sidebar-rail-toggle.md); о передаче содержимого — [SidebarRailSwap](./sidebar-rail-swap.md).

## Импорт

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```
## Полосы, ширина и слоты

Панель заполняют три слота: `header` (фиксированная полоса над телом), `default` (прокручиваемое тело) и `footer` (фиксированная полоса под ним). Любой из них можно опустить; тело всегда занимает место между существующими полосами.

`width` — ширина вёрстки на полной ширине (по умолчанию `280px`), а `collapsedWidth` — ширина рейки значков (по умолчанию `56px`). Пока панель причалена, встроенно пишутся и ширина хоста, и собственная ширина панели, поэтому панель задаёт размер внутри той колонки, которую даёт хост, а свёртка анимирует ширину, а не перемонтирует вёрстку. Ширина рейки ещё и питает токен `--hk-sidebar-rail-w` таблицы стилей, который вычисляет встроенный отступ тела, чтобы строка только из значков оставалась точным квадратом при любой выбранной ширине.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```
## Сворачиваемая рейка

`collapsible` — та самая возможность рейки. Без него панель — простая статичная боковая панель: `collapsed` лишь переключает презентационный наряд рейки в 56px, без переключателя и без подглядывания. С ним происходят четыре вещи:

- внутри панели монтируется [SidebarRailToggle](./sidebar-rail-toggle.md), перекинутый через её границу, обращённую к содержимому, невидимый, пока регион не наведён или не сфокусирован;
- пока панель свёрнута, указатель, задержавшийся на рейке `peekDelay` ms (по умолчанию 400), открывает панель как **подглядывание** — оверлей, выезжающий поверх содержимого, тогда как блок вёрстки остаётся шириной рейки, поэтому колонка содержимого никогда не сдвигается;
- уход с региона запускает `peekGrace` (по умолчанию 150) до закрытия подглядывания, а повторный вход внутри этого окна его отменяет, поэтому диагональное движение указателя не мерцает; Escape закрывает открытое подглядывание немедленно;
- `collapsed` становится **каналом v-model**: переключатель переворачивает внутреннее состояние и порождает `update:collapsed`. Свойство держит это состояние в синхроне, когда приходит внешнее изменение, поэтому хост, сохраняющий флаг, может продолжать передавать его обратно.

Слот тела имеет область: он получает `{ collapsed, peeking, closePeek }`. `collapsed` — плотность, владеющая текущим поколением, — рендерите строки только из значков, когда он истинен, и полные строки, когда ложен, — а `closePeek` позволяет щелчку по строке закрыть подглядывание так, как это делает собственный обработчик навигации оболочки.

`peekDelay` и `peekGrace` — две ручки тайминга, и автомат состояний зажимает обе в ноль. `peekDelay` в 0 открывает подглядывание сразу, как только указатель его взводит, без выдержки; `peekGrace` в 0 закрывает его в момент ухода указателя, без окна повторного входа.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```
## Прокрутка и мобильная выдвижная панель

Тело — единственный регион прокрутки: шапка и подвал сохраняют натуральную высоту, а тело получает оверлейную полосу прокрутки, прикреплённую к полосе, поэтому хром общий с любым другим прокручиваемым контейнером, а не перестилизован под панель. Положение прокрутки сохраняется, когда тело заменяется, и восстанавливается во входящем поколении — поэтому свёртка или подглядывание больше не бросают длинную навигацию наверх. Тело ещё и заканчивается хвостом прокрутки (по умолчанию 24px, `--hk-sidebar-scroll-tail`), чтобы прокрученный до конца список видимо заканчивался выше края, а не целовал его.

`mobile` подменяет панель фиксированной выдвижной панелью на весь вьюпорт с собственной подложкой; компонент тогда не пишет встроенной ширины вовсе, а щелчок по самой подложке (`event.target === event.currentTarget`) порождает `close`. Мобильная форма никогда не верстается свёрнутой — выдвижная панель и есть мобильная форма, и возможность рейки там игнорируется, а не применяется наполовину.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->
## Доступность

- Панель — `<aside>`, содержащий `<nav>`; ни один не получает доступного имени от компонента, поэтому навигационный ориентир безымянный. На странице с более чем одним nav хост должен назвать регион.
- Переключатель рейки — настоящая кнопка с именем «Collapse sidebar» / «Expand sidebar» и с `aria-expanded`; он раскрывается через `:focus-within`, поэтому Tab в aside его рисует, а следующий Tab до него доходит. Когда фреймворк выводит фокус из закрывающегося подглядывания, он отдаёт его переключателю, а не позволяет ему упасть на `<body>`.
- Escape закрывает открытое подглядывание, и панель останавливает событие, чтобы внешние слои его тоже не увидели. Эта привязка существует, только пока включён `collapsible` и вёрстка не мобильная.
- Прокручиваемое тело по умолчанию не фокусируется: пользователь клавиатуры доходит до его содержимого через строки, но прокручивает тело, только фокусируя что-то внутри него — панель не добавляет собственной остановки прокрутки.
- Мобильная выдвижная панель — оверлей на весь вьюпорт без ловушки фокуса и без `aria-hidden` на странице за ним, поэтому страница под ним остаётся и в дереве доступности, и в порядке Tab. Перевод фокуса в выдвижную панель при открытии и закрытие по Escape — забота хоста; компонент сообщает о щелчке по подложке только как `close`.
- `collapsed` без `collapsible` презентационен: ничто не объявляет состояние рейки, а подписи — то, что хост рендерит в теле.

## Связанные компоненты

- [NavItem](./nav-item.md) — строка, которой обычно заполнено тело, в её значковой и полной плотностях.
- [NavSidebar](./nav-sidebar.md) — готовая полоса строк, монтируемая внутри этой панели во Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — круговой переключатель, который эта панель монтирует при `collapsible`.
- [SidebarRailSwap](./sidebar-rail-swap.md) — передача содержимого между рейкой и полной формой, которую панель складывает внутри себя.
- [Breadcrumb](./breadcrumb.md) — след над колонкой содержимого, рядом с которой причалена панель.
