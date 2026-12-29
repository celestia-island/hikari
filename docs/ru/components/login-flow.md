---
title: Поток входа
icon: log-in
component:
  layer: layer3
  group: auth-identity
  order: 600
  vue: HkLoginFlow
---

# LoginFlow Поток входа

- тело ввода данных доступа — это [HkSignInCard](./sign-in-card.md), смонтированная в режиме `bare`, чтобы рамка, шапка и вкладки никогда не разваливались, когда меняется только тело;
- тело повышения — это [HkMfaVerifyCard](./mfa-verify-card.md), тоже в режиме `bare`, несущая объявленную лестницу факторов;
- и канал `sso` с одним провайдером, и канал sso с несколькими монтируют [HkAuthChannelList](./auth-channel-list.md) — по одной строке во всю ширину на пункт назначения, никогда строки, сложенные под формой.

- Обращайтесь к нему, когда развёртывание входит в систему более чем через один вход (облачная учётная запись, воронка организации, провайдер OAuth) и хочет карточку семейства вместо экрана входа для каждого приложения.
- Компонент владеет **всем визуальным и ничем о бэкенде**: ни эндпоинта, ни построения URL, ни политики факторов. Хост держит свой клиент авторизации и ведёт панель через свойства и события.
- Если карточка стоит сама по себе — диалог настроек, заново спрашивающий пароль, форма принятия приглашения, — монтируйте [HkSignInCard](./sign-in-card.md) саму по себе; дополнительная машинерия потока окупает себя только когда есть каналы или второй фактор для упорядочивания.

## Импорт

```tsx
import {
  HkLoginFlow,
  type HkLoginChannel,
  type HkLoginCredentialsChannel,
  type HkLoginSsoChannel,
  type HkLoginSsoProvider,
} from "@celestia-island/hikari";
```
`HkLoginFlow` есть только во Vue: `packages/components/src` не поставляет зеркало `LoginFlow`, поэтому на стороне Rust в этой волне нет аналога (см. замечание в конце страницы). `HkLoginChannel` — размеченное объединение по `mode`: `"credentials"` берёт поля формы карточки, `"sso"` берёт поля формы строки плюс необязательный список `providers`.

## Каналы и группа сегментов

Список каналов с одной записью рендерит простую карточку без группы сегментов — одинокий сегмент читается как сломанный переключатель. Две или больше записей рендерят группу пилюль над телом, и группа — **единственный** переключатель: каждый неосновной вход — свой канал, никогда строка под формой. Выбор контролируется `modelValue`; нажатие порождает `update:modelValue` с нажатым ключом, и поток сам его никогда не меняет. Ключ, не совпадающий ни с одним каналом, откатывается к первому, а не рендерит ничего.

Подпись сегмента всегда приходит из собственного словаря панели, никогда из отображаемого имени, присланного сервером: явный `label`, иначе локаль `hikari::loginFlow.channelCloud` / `channelOrg` для традиционных ключей `cloud` / `org`, иначе сырой ключ.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernamePlaceholder: "name@example.com",
    usernameType: "email",
    usernameAutocomplete: "email",
    initialUsername: "ada",
    passwordField: false,
    submitLabel: "Continue",
  },
  {
    key: "org",
    mode: "sso",
    title: "Organization login",
    icon: null,
    buttonLabel: "Continue to your organization",
    href: "https://example.com/oauth/org",
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" />
  </div>
);
```
Канал `credentials` отображается на [HkSignInCard](./sign-in-card.md) поле за полем: `usernameType`, `usernamePlaceholder`, `usernameAutocomplete`, `submitLabel`, `passwordField` и `disabled` пересылаются, а `account-submit` чует `(channel, username, password)`. `passwordField` по умолчанию **false** — поза семейства «сначала учётная запись», поэтому открывающая карточка собирает имя учётной записи, а пароль доказывается на повышении как один фактор среди объявленных.

Канал `sso` рендерит одну строку через [HkAuthChannelList](./auth-channel-list.md) и порождает `sso-click(channel)`; с `providers` он рендерит вместо этого по одной строке на провайдера и порождает `provider-select(channel, provider)`. Строка с `href` — настоящая ссылка: событие срабатывает первым, а переход не предотвращается.

## Шаги и тело повышения

`step` — состояние лестницы хоста: `"account"` показывает тело канала, `"verify"` подменяет собственное содержимое карточки на [HkMfaVerifyCard](./mfa-verify-card.md). Подмена ключевана по шагу, поэтому вся панель — текст шапки и тело — перетекает кроссфейдом внутри рамки, которая никогда не перемонтируется, а копия шапки переключается на словарь повышения (`hkMfaVerifyTitle` / `hkMfaVerifySubtitle`). `verifyTitle` / `verifySubtitle` перебрендируют эту шапку, когда `title` / `subtitle` шага учётной записи читались бы как застрявшая страница входа.

У канала `credentials` всегда есть второй шаг. У канала `sso` его нет по конструкции — `step="verify"` рендерит тело учётной записи как отказобезопасное поведение, **если** хост не передаёт таблицу факторов, — так развёртывание только на SSO справляется с передачей `mfa_pending`. Пока лестница не ответила, передавайте пустой `verifyFactors`; как только ответила, та же карточка рендерит настоящее повышение на любом канале.

`verifyFactors` — объявленная лестница, `verifyProven` фиксирует уже доказанный фактор для учётной записи с двумя доказательствами, `verifyLoading` / `verifyResending` — флаги «в полёте», а `passkeyRetryHint` / `verifyShowFactorPicker` пересылаются дословно. События приходят обратно на уровень выше: `verify(kind, proof)`, `verify-resend`, `verify-back`. `logoSrc` питает блок логотипа в шапке.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  {
    key: "cloud",
    mode: "credentials",
    title: "Sign in",
    subtitle: "Continue with your Celestia account",
    usernameType: "email",
    initialUsername: "ada",
    passwordField: false,
  },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue="cloud"
      step="verify"
      verifyFactors={["totp", "password"]}
      verifyAccountName="ada"
    />
  </div>
);
```
Два примера выше — два поколения потока. Второй — то, что пользователь видит после принятия имени учётной записи: та же рамка, та же карточка, другая шапка («Verify account») и выбор фактора там, где раньше была форма данных доступа.

## Отправка в полёте

`loading` — состояние отправки данных доступа «в полёте», и оно опускается в [HkSignInCard](./sign-in-card.md), которая отключает оба поля и включает занятый вид кнопки отправки, — поток сам не рендерит лишнего спиннера. `initialUsername` — затравка для тела данных доступа, и она переживает круговой маршрут «учётная запись → проверка → назад»: тело перемонтируется, когда пользователь идёт назад, поэтому введённое имя едет через свойство, а не умирает с телом. `initialUsername` уровня канала перекрывает затравку уровня потока, что позволяет воронке организации начать пустой, пока облачный канал сохраняет запомненное имя.

Из соображений фокуса и вёрстки поток ещё и снимает фокус с уходящего поколения перед любой из подмен: подмена канала размывает только подменённое тело (активированная вкладка сохраняет фокус), а подмена шага размывает всю панель, потому что входящее тело повышения само забирает каретку через `autofocus`.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", usernameType: "email", initialUsername: "ada", passwordField: false },
  { key: "sso", mode: "sso", icon: null, buttonLabel: "Continue with the central login" },
];

export default () => (
  <div style={frame}>
    <HkLoginFlow channels={channels} modelValue="cloud" loading />
  </div>
);
```
## Полный вход

Пример взаимодействия — весь контракт в одном месте: хост держит канал, шаг и флаг «в полёте»; панель сообщает о намерениях. `account-submit` — место, где хост вызывает собственный эндпоинт авторизации; `verify` — где он доказывает фактор и решает, идти дальше или нет. Ничто в потоке не знает, что такое бэкенд.

```hikari tsx
import { HkLoginFlow, type HkLoginChannel, type HkMfaFactor } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const frame: CSSProperties = { width: "420px" };
const channels: HkLoginChannel[] = [
  { key: "cloud", mode: "credentials", title: "Sign in", initialUsername: "ada", passwordField: false },
  { key: "org", mode: "sso", title: "Organization login", icon: null, buttonLabel: "Continue to your organization" },
];

const channel = ref("cloud");
const step = ref<"account" | "verify">("account");
const pending = ref(false);
const account = ref("");
const factors = ref<string[]>([]);

function begin(_channel: string, username: string, _password: string): void {
  account.value = username;
  factors.value = ["totp"];
  step.value = "verify";
}

function verify(_kind: HkMfaFactor, _proof: string): void {
  pending.value = true;
  step.value = "account";
  pending.value = false;
}

export default () => (
  <div style={frame}>
    <HkLoginFlow
      channels={channels}
      modelValue={channel.value}
      onUpdate:modelValue={(key: string) => { channel.value = key; }}
      step={step.value}
      loading={pending.value}
      initialUsername={account.value}
      verifyFactors={factors.value}
      verifyAccountName={account.value}
      onAccount-submit={begin}
      onVerify={verify}
      onVerify-back={() => { step.value = "account"; }}
    />
  </div>
);
```
`logo` — слот (знак в шапке), `top` и `below` рендерятся вне собственной рамки карточки — уведомление над ней, юридическая строка под ней, — а `usernameIcon` / `footer` пересылаются в тело данных доступа только когда хост их передаёт, потому что безусловная пересылка заслонила бы собственные откаты тела.

Внешняя поверхность, которая уже владеет рамкой — например, хост-диалог, монтирующий этот поток как своё тело, — передаёт `framed={false}`: карточка сохраняет ограничение ширины, центрирование и внутренние отступы и снимает только собственный фон, рамку, радиус, тень и анимацию входа.

**Только Vue.** У `HkLoginFlow` нет Rust-близнеца: `packages/components/src` не содержит ни `login_flow.rs`, ни `pub fn LoginFlow`, поэтому Rust-хост собирает тот же экран из [SignInCard](./sign-in-card.md) и [MfaVerifyCard](./mfa-verify-card.md) сам — это два зеркала, которые действительно существуют. Поэтому каждая пара примеров Rust на этой странице отсутствует по факту, а не по упущению, и поведение выше описывает только реализацию Vue.

<!-- api:start -->
## API

### Vue

**Свойства**

| Имя | Тип | По умолчанию | Обязательный |
| --- | --- | --- | --- |
| `channels` | `asPropType<HkLoginChannel[]>(Array)` | — | ✓ |
| `modelValue` | `String` | — | ✓ |
| `step` | <code>String as PropType&lt;"account" &#124; "verify"&gt;</code> | `"account"` | — |
| `loading` | `Boolean` | `false` | — |
| `logoSrc` | `String` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `subtitle` | `String` | `undefined` | — |
| `verifyTitle` | `String` | `undefined` | — |
| `verifySubtitle` | `String` | `undefined` | — |
| `initialUsername` | `String` | `""` | — |
| `verifyFactors` | `Array as PropType<readonly string[]>` | `() => []` | — |
| `verifyProven` | `String` | `undefined` | — |
| `verifyAccountName` | `String` | `""` | — |
| `verifyLoading` | `Boolean` | `false` | — |
| `verifyResending` | `Boolean` | `false` | — |
| `passkeyRetryHint` | `String` | `undefined` | — |
| `verifyShowFactorPicker` | `Boolean` | `true` | — |
| `framed` | `Boolean` | `true` | — |

**События**

| Событие | Полезная нагрузка |
| --- | --- |
| `update:modelValue` | `string` |
| `account-submit` | `string, string, string` |
| `sso-click` | `string` |
| `provider-select` | `string, string` |
| `verify` | `HkMfaFactor, string` |
| `verify-resend` | — |
| `verify-back` | — |

<!-- api:end -->
## Доступность

- Группа сегментов — это полоса пилюль у HkTabs: `tablist` с навигацией стрелками, и активированная вкладка сохраняет фокус при подмене канала, потому что подмена размывает только тело.
- Карточка — одна рамка-`<div>` без собственной `role`. Скринридер встречает шапку (`h1.s-auth-title`), а затем форму или лестницу — никакого ориентира, группирующего панель, нет, поэтому хост, которому он нужен, оборачивает поток в собственный подписанный регион.
- Подмена шага размывает всё, что внутри панели держало фокус, а затем входящее тело повышения забирает каретку. У учётной записи только с ключом доступа нет текстового поля, поэтому поток фокусирует действие ключа доступа вместо того, чтобы оставить фокус на `<body>`.
- Копия шапки выводится, а никогда не наследуется между шагами: застывший заголовок входа над телом повышения — именно то, что существует словарь шага проверки. Хосты, брендирующие панель, тоже должны передавать `verifyTitle` / `verifySubtitle`, чтобы оба поколения читались как один продукт.
- Строки каналов — настоящие элементы `<a>`, когда канал несёт `href`, поэтому среднее нажатие, ctrl + щелчок и краулеры работают; отключённая строка теряет свой `href` и сохраняет `aria-disabled="true"`, потому что якорь нельзя отключить нативно.

## Связанные компоненты

- [SignInCard](./sign-in-card.md) — тело данных доступа за каждым каналом `credentials`, и карточка, которую эта панель монтирует в режиме `bare`.
