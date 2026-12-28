# Прокрутка: одна область, один арбитр

Составное представление прокручивается как одна поверхность, а не как груда
независимых прокруточных коробок: сначала идёт прокрутчик под указателем, а жест,
вышедший за его конец, в том же событии попадает на основной вьюпорт. hikari
владеет этим арбитражем в одном контексте — `provideScrollScope` и его арбитр — и
каждый регион прокрутки составного представления присоединяется к нему, вместо того
чтобы воевать со страницей своим `overflow-y: auto`. Заменённое правило «сначала
основной» (#1791) мертво: с 2026-12-28 панель под указателем забирает жест, пока у
неё есть запас.

## Контекст

`provideScrollScope({ id?, root? })` вызывается один раз в setup представления,
владеющего поверхностью прокрутки (`HkFaceShell` вызывает его для своего корня
оболочки в режиме document; режим stage ничего не предоставляет, потому что его
грани владеют собственной прокруткой). Он предоставляет одну `ScrollScope`:
readonly-реестр `HTMLElement -> role`, ref `primary` (автозаполняется последней
живой регистрацией primary), `register(el, role)` (автоотмена регистрации, когда
умирает область действия вызывающего эффекта) и сериализуемый `debugState()`.
Опция `root` — геттер, читающий ref: слушатель wheel в capture-фазе и не-passive
устанавливается на этом элементе и переезжает вместе с ним, чтобы шаблонный ref мог
разрешиться и после setup. `useScrollScope()` возвращает ближайшую область или
`null`; вне экземпляра компонента он никогда не предупреждает.

Существует три роли: `primary` — основной вьюпорт содержимого представления и цель
эстафеты, `panel` — боковой регион, которым арбитрирует указатель, а `overlay` —
всё остальное (поповеры, селекты, модальные окна, таблицы) — регистрируется
автоматически движком оверлейных полос прокрутки и никогда не арбитрируется.
`installScrollScopeArbitration(root, scope)` — тонкая DOM-оболочка;
`arbitrateWheel(registry, primary, event)` — чистое решение по снимку реестра и
числам события, поэтому таблицу решений можно юнит-тестировать без DOM-событий.
`wheelDeltaPixels(event, pagePx)` нормализует дельты колеса (строчный режим умножает
на `SCROLL_WHEEL_LINE_PX`) и питает только пройденное расстояние, никогда не решение.

## Таблица решений арбитра

Побеждает первое попадание, и каждый нативный вердикт оставляет браузер нетронутым:

- зажаты ctrl или meta → native (браузерная связка масштабирования).
- `deltaY` равен 0 или `|deltaX|` доминирует над `|deltaY|` → native (горизонтальное
  намерение; арбитрируется только вертикально-доминирующий жест).
- в `composedPath()` нет зарегистрированного элемента → native.
- роль самого глубокого попадания не `panel` → native (`primary` и `overlay` уже и есть
  наиболее точное намерение указателя).
- панель исчерпана в сторону жеста (не более 0,5px хода) → ВЕСЬ преобразованный путь
  уходит в primary, когда у того есть запас; без пригодного primary панель сохраняет
  событие нативно.
- у панели есть место → панель идёт ПЕРВОЙ, ведомая дистанцией жеста, зажатой до её
  оставшегося запаса, а остаток в ТОМ ЖЕ событии переходит по эстафете в primary.

## Движок оверлеев, окна прокрутки и регистраторы

`HkScrollContainer` — стандартный способ построить прокрутчик, и его свойство
`scopeRole` передаёт роль в attach движка оверлея: `HkFaceShell` передаёт `primary`
для своего вьюпорта содержимого в режиме document, `HkSidebar` передаёт `panel`, а
опущенный `scopeRole` по умолчанию равен `overlay`. Представление, игнорирующее
область, безопасно: `attachOverlayScrollbars` регистрирует каждый вьюпорт, к
которому подключается, как `overlay`, поэтому любой регион прокрутки в принципе висит
на контексте, даже если его никогда не арбитрируют.

Окно прокрутки — контекст виртуализации `HkScrollContainer mode="windowed"`: он
вызывает `provideScrollWindow(viewportRef, overscanScreens)` для своего поддерева, а
`HkWindowedItem` внедряет его через `useScrollWindow()` (который вне windowed-контейнера
возвращает `null`). Обе функции живут в `@celestia-island/hikari/runtime`, а не в
корневом barrel. Регистратор прогресса прокрутки — третий контекст прокрутки:
`HK_SCROLL_PROGRESS_REGISTRAR` предоставляется `HkScrollProgressDock` и внедряется
`HkTable` и `HkCardList`; док также внедряет вьюпорт контейнера и ключи хоста, а
`HkFaceShell` включает функцию ключом `ALLOWED` (его свойство `scrollProgress`).

## Работающий пример: одна область, два прокрутчика

Эта карточка предоставляет собственную область на обёрточном элементе и помещает
в неё одну панель и один primary. Наведите указатель на левую панель и прокрутите:
панель потребляет жест, пока у неё есть запас, и тот же жест продолжается в primary,
как только панель достигает конца, — ни один лишний щелчок колеса не теряется на
границе.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

Каждая панель сохраняет свою оверлейную полосу прокрутки и собственную клавиатурную
прокрутку; арбитр меняет только то, куда попадает событие колеса. Область читает
`primary` из последней живой регистрации primary, поэтому две роли никогда не
привязаны к DOM-порядку.

## Работающий пример: windowed-строки

Тот же контейнер в режиме `windowed` предоставляет контекст окна прокрутки; каждый
`HkWindowedItem` рисует настоящий контент только внутри вьюпорта плюс буфер overscan,
а в остальных местах — измеренную заглушку. Двести строк остаются дешёвыми, потому
что далёкие строки — заглушки, а не отсутствующий контент.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

Строки вне окна рисуют заглушку с оценочной высотой, пока их не измерят хотя бы раз;
контейнер узнаёт их настоящие высоты через `onceFrame` после измерения, а не через
таймер.

## Кто его потребляет

- **Оболочки** — `HkFaceShell` предоставляет область в режиме document и устанавливает
  арбитра на корне оболочки; `HkAdminShell` компонует её и наследует тот же контекст.
- **Прокручивающиеся компоненты** — `HkScrollContainer`, `HkSidebar`, `HkDrawer`,
  `HkModal`, `HkPopover`, `HkSelectPanel`, `HkTable`, `HkMasterDetail`,
  `HkNotificationBell`, `HkSearchTrigger`, `HkMarkdownEditor`, `HkMarkdownRenderer`,
  `HkTemplateField` и `HkErrorLanding` читают `useScrollScope`.
- **Семейство windowed** — `HkWindowedItem` внедряет окно прокрутки; само окно
  предоставляет `HkScrollContainer` в режиме `windowed`.
- **Док прогресса прокрутки** — `HkScrollProgressDock` предоставляет регистратор;
  `HkTable` и `HkCardList` внедряют его и сообщают свою геометрию строк.
- **Нижележащие хосты** — lagrange и chest наследуют область через `HkFaceShell`, не
  вызывая `useScrollScope` напрямую.

## Что сюда не принадлежит

Хост, добавляющий собственный документный слушатель wheel, чтобы решать, какая
панель прокручивается, — это развилка арбитра: он заново выучивает правило
«указатель первый», эпсилон-проверку запаса и эстафету в том же событии, а два
арбитра на одной странице дерутся друг с другом. Панель, которую не следует
арбитрировать, просто остаётся `overlay` — оверлейная полоса прокрутки уже её
зарегистрировала. Rust-зеркала у этого контекста пока нет: Rust-файл `face_shell.rs`
явно объявляет область прокрутки только-Vue, а зеркалу нужна работа с реестром
tairitsu и хуком wheel; не обещай Rust-фенс до того, как это появится.

## Связанные страницы

- [ScrollContainer](../components/scroll-container.md) — компонентная поверхность
  области, с `scopeRole`, `mode` и оверлейным хромом.
- [WindowedItem](../components/windowed-item.md) — одна строка контекста windowed.
- [ScrollProgressDock](../components/scroll-progress-dock.md) — провайдер регистратора
  и его поверхность перехода.
- [Sidebar](../components/sidebar.md) — регистрация `panel`.
- [FaceShell](../components/face-shell.md) — документный владелец, предоставляющий
  область и устанавливающий арбитра.
- [Каркас страницы: грамматика панели действий](../design/page-chrome.md) — грамматика
  оболочки, внутри которой живёт контекст прокрутки.
