---
title: SectionHeader Шапка секции
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader Шапка секции

`HkSectionHeader` — стандартная шапка секции: небольшой полужирный заголовок, необязательное однострочное описание под ним, замыкающий кластер действий и, при желании, ведущий значок и счёт рядом с заголовком. Он существует потому, что одну и ту же анатомию лепили вручную десятки раз у потребителей, с чуть разными размерами и промежутками; один компонент заменяет то семейство, поэтому он поставляется в одной форме Vue и без зеркала Rust.

- Шапка, которая ещё и владеет телом, — панель с отступом, собственной рамкой и подвалом, — это [HkSectionCard](./section-card.md); этот компонент — только строка подписи, для панелей, чей хром хост уже рисует.
- Целый блок содержимого с собственным заголовком, описанием и телом — это `Section` на стороне Rust.
- Уровень заголовка — `level`; когда подпись не должна входить в оглавление документа вовсе, передайте `level="div"`.

## Импорт

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```
Rust-аналога нет: `packages/components/src` не несёт `SectionHeader`, поэтому Rust-хост собирает тот же ряд из своего `h3` и flex-ряда.

## Варианты

Три варианта: `default` (господствующий идиом), `micro` (крошечный надзаголовок прописными для плотных панелей) и `mono` (идиом моноширинной подписи, которым пользуются журналы и рейки деталей). Каждый вариант — класс на корне, `hk-section-header-{variant}`, и он перестилизует только строку заголовка — ряд, описание и действия сохраняют свои позиции во всех трёх.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader title="Token usage" description="Per model, this billing range." />
    <HkSectionHeader title="Environment" variant="micro" description="Read-only facts." />
    <HkSectionHeader title="request_id / 8f21" variant="mono" description="Copied from the gateway log." />
  </div>
);
```
## Описание, счёт и действия

`description` рендерится собственным абзацем под строкой заголовка, а слот `description` делает ту же работу узлами вместо строки — свойство побеждает, когда даны оба. `count` — замыкающее число, рендеримое рядом с заголовком (идиом «12 всего»), которое берёт моноширинный шрифт в варианте `mono`. Слот `actions` прижат к замыкающему краю строки заголовка и служит местом для небольшой кнопки или переключателя; он рендерится, только когда слот используется. `dense` подтягивает промежуток между строкой заголовка и описанием для компактных панелей.

Свойство `icon` принимает компонент и рендерится в приглушённом span в 15px, поэтому шапка может нести небольшую ведущую метку, а хосту не нужно рисовать собственный ряд. Это компонент, а не имя значка: пример передаёт небольшую render-функцию, а экспорт lucide работает так же.

```hikari tsx
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import { Layers } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkSectionHeader
      title="Members"
      count="12 total"
      description="Everyone with access to this workspace."
      v-slots={{ actions: () => <HkButton size="sm" variant="secondary">Invite</HkButton> }}
    />
    <HkSectionHeader
      title="Deployments"
      dense
      icon={Layers}
      v-slots={{ actions: () => <HkButton size="sm">Redeploy</HkButton> }}
    />
  </div>
);
```
## Уровень заголовка

`level` выбирает элемент, которым нарисован заголовок: `h2`, `h3` (по умолчанию) или `div`. Первые два держат подпись в оглавлении документа — выбирайте уровень, подходящий под собственные заголовки страницы, — а `div` сохраняет визуальный стиль, убирая подпись из оглавления, что и есть верный выбор, когда доступное имя уже несёт окружающий регион.

```hikari tsx
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "360px" };

export default () => (
  <div style={column}>
    <HkSectionHeader level="h2" title="Account" description="Outline level two." />
    <HkSectionHeader level="h3" title="Sessions" description="Outline level three, the default." />
    <HkSectionHeader level="div" title="Metadata" description="Styled as a heading, not one in the outline." />
  </div>
);
```
## Взаимодействие

Шапка не владеет состоянием и ничего не порождает: действие в слоте `actions` — собственный элемент управления хоста, подключённый хостом. Сцена ниже кладёт туда обычную `HkButton` и считает её нажатия на месте вызова, что и есть весь контракт взаимодействия этого компонента.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const exportsRun = ref(0);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Exports"
        count={exportsRun.value === 0 ? undefined : `${exportsRun.value} run`}
        dense
        v-slots={{
          actions: () => (
            <HkButton size="sm" onClick={() => { exportsRun.value += 1; }}>
              Export
            </HkButton>
          ),
        }}
      />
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
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |

<!-- api:end -->
## Доступность

- Заголовок — настоящий `h2` / `h3` по умолчанию, поэтому он и есть то, между чем прыгает пользователь скринридера; держите уровни согласованными с собственным оглавлением страницы и прибегайте к `level="div"` только когда регион уже назван чем-то другим.
- `count` — `span` внутри элемента заголовка, поэтому счёт читается как часть имени заголовка («Members 12 total»). Держите его достаточно коротким, чтобы он не похоронил название.
- `description` — `<p>` рядом с заголовком, а не его часть, поэтому длинный вспомогательный текст не удлиняет имя заголовка; слот `description` ведёт себя так же.
- Ведущий значок — декоративная разметка без текста и без роли, поэтому он никогда не является единственной подсказкой о том, что такое секция: смысл несёт заголовок.

## Связанные компоненты

- [SectionCard](./section-card.md) — та же анатомия подписи, обёрнутая вокруг тела с отступом, с хромом шапки и подвала.
- [Card](./card.md) — простая поверхность; дайте ей `title`, когда подпись принадлежит собственной шапке карточки.
- `Section` — аналог в Rust для целого озаглавленного блока, со свойствами `title` и `description`.
