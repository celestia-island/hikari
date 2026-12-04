---
title: MenuPanel Панель меню
icon: panel-right-open
component:
  layer: layer2
  group: menus-tabs
  order: 50
  vue: HkMenuPanel
  rust: MenuPanel
---

# MenuPanel Панель меню

`HkMenuPanel` — отсоединяемый контейнер меню: один `div`, который укладывает свои строки в колонку и владеет тем единственным ограничением вёрстки, которое списки меню постоянно путают. Административная выдвижная панель вкладывает три отступа (тело панели, панель боковой колонки, навигационная строка), поэтому собранному вручную меню подвала раньше нужен был CSS на приложение, чтобы выровнять свой левый край с навигационными элементами над ним. Панель берёт это на себя вместо него: она отступает с тем же встроенным отступом, что и навигационные строки, а её строки несут собственный отступ навигационной строки, поэтому строки меню ложатся на текстовый край навигации, где бы панель ни стояла.

- Форма Vue — чистая оболочка: без зависимости от выдвижной панели или поповера, без состояния, без событий. Поместите её в подвал выдвижной панели, тело поповера, выпадающий список или любой другой хост как вертикальный список строк.
- Строки — другие компоненты: [MenuActionItem](./menu-action-item.md) для действия, [MenuIdentityItem](./menu-identity-item.md) для шапки с человеком или рабочим пространством, [MenuSection](./menu-section.md) для отягчённого подписью набора.
- Для меню, открывающегося от триггера и каскадного, используйте [HkMenu](./menu.md) — он рисует собственные строки и не использует эту панель. Более старый встроенный контейнер меню в крейте Rust — [Menu (legacy)](./menu-legacy.md).

## Импорт

```tsx
import { HkMenuPanel } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MenuPanel
use hikari_components::prelude::*; // MenuPanelProps, rsx!, VNode
```
Rust-форма — обычная функция, `MenuPanel(MenuPanelProps { … })`. Внутри `rsx!` любое свойство можно опустить: `label` по умолчанию `None` (атрибута `aria-label` нет вовсе, что соответствует `undefined` во Vue), а `children` — пустому vnode. Обе формы поставляют одну таблицу стилей, поэтому имена классов буквальны и одинаковы: `.hk-menu-list` с обеих сторон.

## Оболочка и что принадлежит таблице стилей

Обе формы рендерят одни и те же три вещи и ничего больше: `div` с классом `hk-menu-list`, `role="menu"` и `aria-label` — записанным только когда `label` не nullish, — вокруг любых строк, которые передаёт хост.

Всё видимое приходит из таблицы стилей:

- панель — flex-колонка с промежутком 4px, поэтому строки укладываются плотно без отступов, добавленных хостом;
- её встроенный отступ — `--hk-menu-panel-inset` (по умолчанию 12px, по вертикали 8px), это собственный отступ тела навигационной боковой панели — переопределите токен, чтобы перепривязать панель к другому контейнеру;
- панель заново публикует `--hk-menu-section-gap` в собственном ритме строк в 4px, поэтому [MenuSection](./menu-section.md), перенесённый в панель, совпадает со строками вокруг него, а не использует меньший по умолчанию из грамматики секций.

Пустой `label` **сохраняется**, а не отбрасывается: Vue пишет `aria-label=""` для `""`, и форма Rust делает то же для `Some("")` — только `None` опускает атрибут.

```hikari tsx
import { HkMenuActionItem, HkMenuIdentityItem, HkMenuPanel, HkMenuSection } from "@celestia-island/hikari";
import { HelpCircle, LogOut, Settings, Shield } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "272px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Account menu">
      <HkMenuIdentityItem name="Ada Lovelace" subtitle="ada@example.com" />
      <HkMenuSection label="Workspace">
        <HkMenuActionItem label="Settings" icon={<Settings size={14} />} />
        <HkMenuActionItem label="Permissions" icon={<Shield size={14} />} />
      </HkMenuSection>
      <HkMenuSection label="Support">
        <HkMenuActionItem label="Help" icon={<HelpCircle size={14} />} />
        <HkMenuActionItem label="Log out" icon={<LogOut size={14} />} danger />
      </HkMenuSection>
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:272px;background:#ffffff",
        MenuPanel {
            label: Some("Account menu".to_string()),
            MenuIdentityItem {
                name: "Ada Lovelace".to_string(),
                subtitle: "ada@example.com".to_string(),
            }
            MenuSection {
                label: "Workspace".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Settings" }
                    }
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Permissions" }
                    }
                },
            }
            MenuSection {
                label: "Support".to_string(),
                children: rsx! {
                    button { class: "hk-menu-action-item", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Help" }
                    }
                    button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem",
                        span { class: "hk-menu-action-item__label", "Log out" }
                    }
                },
            }
        }
    }
}
```
## Строки: кто предлагает зеркало, а кто нет

Собственная поверхность панели идентична с обеих сторон; строки — нет.

- `MenuIdentityItem` и `MenuSection` имеют зеркала Rust в этом крейте, делящие эти таблицы стилей, поэтому пример Rust выше использует их напрямую, и оба предпросмотра рисуют ту же строку шапки и те же отягчённые подписью полосы.
- У `MenuActionItem` **нет** зеркала Rust. В панели Rust строка действия — это разметка хоста: `button`, несущая классы строки действия, что и пишет блок выше. Это не пробел, который панель может закрыть, — панель только укладывает строки, она их никогда не рисует.
- Строка Vue порождает свой `click` и сама обрабатывает `disabled`; строка Rust — это какой угодно элемент, который положил хост, поэтому отключённая строка действия там означает атрибут `disabled` (или опущенный обработчик) на собственной кнопке хоста.

```hikari tsx
import { HkMenuActionItem, HkMenuPanel } from "@celestia-island/hikari";
import { Archive, Copy, Star, Trash2 } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px", background: "#ffffff" };

export default () => (
  <div style={frame}>
    <HkMenuPanel label="Row actions">
      <HkMenuActionItem label="Star" icon={<Star size={14} />} />
      <HkMenuActionItem label="Duplicate" icon={<Copy size={14} />} />
      <HkMenuActionItem label="Archive" icon={<Archive size={14} />} active />
      <HkMenuActionItem label="Delete" icon={<Trash2 size={14} />} danger />
      <HkMenuActionItem label="Restore" icon={<Archive size={14} />} disabled />
    </HkMenuPanel>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:240px;background:#ffffff",
        MenuPanel {
            label: Some("Row actions".to_string()),
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Star" }
            }
            button { class: "hk-menu-action-item", role: "menuitem",
                span { class: "hk-menu-action-item__label", "Duplicate" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", "data-active": "true",
                span { class: "hk-menu-action-item__label", "Archive" }
            }
            button { class: "hk-menu-action-item hk-menu-action-item--danger", role: "menuitem", "data-danger": "true",
                span { class: "hk-menu-action-item__label", "Delete" }
            }
            button { class: "hk-menu-action-item", role: "menuitem", disabled: true,
                span { class: "hk-menu-action-item__label", "Restore" }
            }
        }
    }
}
```
Лица `active` / `danger` / `disabled` — это атрибуты `[data-active]` / `[data-danger]` / нативный `disabled` общей грамматики элементов меню — в Rust их проставляет хост, поэтому блок и пишет их вручную.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | `undefined` | — |

### Rust

**Свойства** — `MenuPanel`

| Свойство | Тип | По умолчанию | Описание |
| --- | --- | --- | --- |
| `label` | `Option<String>` | `None` | Accessible label for the menu list (Vue: `label`, default undefined). |
| `children` | `Element` | `(empty)` | The menu rows (Vue: the default slot — `HkMenuActionItem`, `HkMenuIdentityItem`, `HkMenuSection`…, in host order). |

<!-- api:end -->
## Доступность

- Панель — это поверхность меню: `role="menu"`, названный `label`, когда он передан. Безымянная панель — безымянное меню: передавайте подпись («Account menu», «Row actions»), чтобы скринридер мог отличить несколько списков на одной странице.
- Роль приходит с клавиатурным контрактом, которого оболочка не реализует: ни навигации стрелками, ни управления `tabindex`, ни `aria-activedescendant`. Клавиатурное поведение, какое есть, дают строки хоста, поэтому строка действия должна быть настоящей `button`, а не `div`.
- Пустой `label` всё равно пишет `aria-label=""`, что называет меню пустой строкой вместо того, чтобы оставить его безымянным, — опускайте свойство вместо передачи `""`, когда сказать нечего.
- На стороне Rust оболочка рендерит ровно те же атрибуты, поэтому те же три пункта применимы; строки там — разметка хоста, и они несут свои роли.

## Связанные компоненты

- [MenuActionItem](./menu-action-item.md) — строка действия, которой панель обычно заполняется.
- [MenuIdentityItem](./menu-identity-item.md) — строка шапки идентичности, зеркалированная в Rust.
- [MenuSection](./menu-section.md) — отягчённый подписью набор строк, который подхватывает `--hk-menu-section-gap` панели.
- [HkMenu](./menu.md) — каскадное, управляемое триггером меню; не построено на этой панели.
