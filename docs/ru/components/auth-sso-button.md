---
title: AuthSsoButton Кнопка единого входа
icon: key-round
component:
  layer: layer1
  group: buttons
  order: 80
  vue: HkAuthSsoButton
---

# AuthSsoButton Кнопка единого входа

`HkAuthSsoButton` — кнопка входа через одного провайдера для экрана авторизации, весь канал которого состоит из одного перенаправления: крупная квадратная плитка с меткой провайдера и название провайдера на виду под ней. Плитка — цель клика; подпись живёт вне её, чтобы цель оставалась чистым квадратом, а название читалось в состоянии покоя.

- Форма входа, которая отправляется на собственный бэкенд, использует [HkAuthSubmitButton](./auth-submit-button.md).
- Когда провайдеров несколько, рендери по одной кнопке на провайдера рядом — они независимы, а не группа.

## Импорт

```tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
```

Этот компонент поставляется только в библиотеке Vue; зеркала для Rust у него нет.

## Метка бренда

`label` обязателен: он и подпись под плиткой, и доступное имя кнопки. `icon` — любой рендерируемый узел: SVG бренда, `<img>`, компонент значка. В Vue JSX атрибуты SVG пишутся в kebab-case (`stroke-width`, а не `strokeWidth`). Кнопка никогда не обращается к бэкенду и никогда не строит URL OAuth: перенаправлением владеет потребитель, он же обрабатывает `click`.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => <HkAuthSsoButton label="Continue with Celestia" icon={mark} />;
```

## Резервное поведение и состояния

Без `icon` плитка показывает первую букву подписи. `loading` — внешнее состояние «в процессе»: перенаправление запущено, и страница ждёт, пока переход завершится, — а `disabled` является дополнительной страховкой; любое из них отключает плитку.

```hikari tsx
import { HkAuthSsoButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", gap: "24px", alignItems: "flex-start" };

export default () => (
  <div style={row}>
    <HkAuthSsoButton label="Workspace" />
    <HkAuthSsoButton label="Passkey" loading />
    <HkAuthSsoButton label="Recovery code" disabled />
  </div>
);
```

## Взаимодействие

`click` срабатывает при нажатии или по Enter / Space. Пример переключает плитку в её состояние «в процессе»; настоящий хост запускает перенаправление в том же обработчике.

```hikari tsx
import { ref } from "vue";
import { HkAuthSsoButton } from "@celestia-island/hikari";

const mark = (
  <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#4f46e5" />
    <path
      d="M8 12.5l2.5 2.5L16 9.5"
      fill="none"
      stroke="#ffffff"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
);

export default () => {
  const leaving = ref(false);
  return (
    <HkAuthSsoButton
      label="Continue with Celestia"
      icon={mark}
      loading={leaving.value}
      onClick={() => {
        leaving.value = true;
      }}
    />
  );
};
```

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `icon` | `null` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `loading` | `Boolean` | `false` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `click` | — |

<!-- api:end -->

## Доступность

- Плитка — это `<button type="button">`, чьё доступное имя — `label`; значок декоративен и должен нести `aria-hidden`.
- Подпись под плиткой — отдельный текстовый узел, а не часть кнопки, поэтому имя не объявляется дважды.
- Пока действует `loading` или `disabled`, устанавливается нативный атрибут `disabled`.

## Связанные компоненты

- [HkAuthSubmitButton](./auth-submit-button.md) — контроль отправки формы с учётными данными.
