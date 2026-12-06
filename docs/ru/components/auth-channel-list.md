---
title: Список каналов входа
icon: rows-2
component:
  layer: layer3
  group: auth-identity
  order: 603
  vue: HkAuthChannelList
  parent: login-flow
---

# AuthChannelList Список каналов входа

- Обращайся к нему везде, где пункт назначения называется, а не угадывается: строка сообщает название канала, тогда как заменённые им плитки с маленькими квадратными значками прятали это название за подсказкой при наведении.
- Контракт управления такой же, как у остального набора авторизации, — список никогда не общается с бэкендом. Хост внедряет `methods` и обрабатывает `select(key)` либо задаёт строке `href` и позволяет строке переходить самой.
- Другие тела его родителя — это [SignInCard](./sign-in-card.md) для учётных данных и [MfaVerifyCard](./mfa-verify-card.md) для дополнительной проверки.

## Импорт

```tsx
import { HkAuthChannelList, type HkAuthChannelListEntry } from "@celestia-island/hikari";
```

`HkAuthChannelList` существует только в Vue: `packages/components/src` не поставляет ни зеркало `AuthChannelList`, ни `pub fn AuthChannelList`, поэтому у Rust-стороны этой страницы в этой волне нет аналога. Запись имеет вид `{ key, label, icon?, disabled?, href? }`.

## Строки, названия и метки

Каждая запись становится одной строкой. Метка — это необязательный заранее собранный vnode (брендовый SVG, `<img>`, что угодно, что рендерит хост), и он `aria-hidden`, поэтому при отсутствии значка слот остаётся пустым, а строку всё равно несёт подпись. Подпись — это одновременно видимое имя и доступное имя строки.

Строка без `href` — это `<button type="button">`: нажатие испускает `select(key)`, и хост переходит сам. Строка с `href` — настоящий элемент `<a>`, поэтому работают средняя кнопка мыши, ctrl-клик и краулеры; `select(key)` срабатывает первым — синхронно, до того как браузер перейдёт по ссылке, — и переход по умолчанию **не** отменяется.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };
const methods = [
  { key: "cloud", label: "Celestia Cloud", href: "https://example.com/oauth/cloud" },
  { key: "github", label: "GitHub", href: "https://example.com/oauth/github" },
  { key: "feishu", label: "Feishu", disabled: true },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

Список намеренно является простым оформлением: строка с рамкой на каждый канал, управляемая токенами и поддерживающая тёмный режим, без квадратного обрамления и без раскрытия при наведении. Он заменил маленькие плитки со значками как форму кнопок назначения login-flow, потому что плитка прячет название канала за подсказкой, а строка его называет.

## Отключённые пункты назначения

`disabled` у записи выводит строку из действия, но не из вида — развёртыванию может понадобиться показать, что Feishu существует, пока он ещё подключается. Отключённая строка-кнопка несёт нативный атрибут `disabled`; отключённая строка-*ссылка* не может его нести (у якоря нет нативного отключённого состояния), поэтому она полностью теряет `href` и сохраняет `aria-disabled="true"`, чтобы состояние всё равно объявлялось. В обоих случаях обработчик нажатия не действует.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { width: "360px" };
const methods = [
  { key: "passkey", label: "Passkey", disabled: true },
  { key: "totp", label: "Authenticator app", disabled: true },
  { key: "recovery", label: "Recovery code" },
];

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={methods} />
  </div>
);
```

## Одна строка или много

Список — один и тот же компонент в обеих формах, поэтому [LoginFlow](./login-flow.md) не нужен второй. Канал `sso` с одним провайдером передаёт ровно одну запись — строка называет пункт назначения, а `sso-click` отправляет хост строить свой OAuth-URL. Канал с несколькими провайдерами отображает каждого провайдера на запись, а `provider-select` несёт `(channel, provider)`.

```hikari tsx
import { HkAuthChannelList } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", width: "360px" };

export default () => (
  <div style={column}>
    <HkAuthChannelList methods={[{ key: "org", label: "Continue to your organization" }]} />
    <HkAuthChannelList
      methods={[
        { key: "github", label: "GitHub" },
        { key: "qq", label: "QQ" },
      ]}
    />
  </div>
);
```

**Только Vue.** Rust-двойника у этого компонента нет, поэтому все примеры на этой странице только на TSX; Rust-хост, которому нужен такой же список, строит строки сам и ссылается обратно на [SignInCard](./sign-in-card.md) и [MfaVerifyCard](./mfa-verify-card.md), которые являются двумя действительно существующими зеркалами авторизации.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `methods` | `Array as () => HkAuthChannelListEntry[]` | — | ✓ |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `select` | `string` |

<!-- api:end -->

## Доступность

- Доступное имя каждой строки — это её `label`, заданная как `aria-label` на самом элементе управления, поэтому видимый текст и произносимое имя не могут разойтись.
- Метка провайдера обёрнута в span с `aria-hidden`: брендовый глиф ничего не добавляет к имени, и строка без такой метки читается точно так же, как строка с ней.
- Строка — это нативный элемент управления — `<button type="button">` или `<a href>` — поэтому она входит в порядок Tab, активируется по Enter и Space (кнопка) или Enter (ссылка) и открывается в новой вкладке через собственные жесты браузера для ссылок.
- Отключённая строка либо нативно `disabled` (кнопка), либо без `href` с `aria-disabled="true"` (ссылка); в обеих формах нажатие не действует, но строка остаётся читаемой, поэтому состояние объявляется, а не означает, что строка исчезла.
- Список — это обычный столбец элементов управления, а не `role="list"`: семантики списка для объявления нет, и здесь это правильно — строки являются альтернативами, а не последовательностью, и пользователь скринридера, перемещающийся по ним через Tab, слышит один пункт назначения за другим.

## Связанные компоненты

- [LoginFlow](./login-flow.md) — панель, которая рендерит этот список для каждого канала `sso`, как с одним провайдером, так и с несколькими.
