---
title: KeywordSearchModal Buscador modal
icon: file-search
component:
  layer: layer2
  group: dialogs
  order: 90
  vue: HkKeywordSearchModal
  rust: KeywordSearchModal
---

# KeywordSearchModal Buscador modal

`HkKeywordSearchModal` es el buscador modal: una ventana de 40rem con un campo de búsqueda y una lista de resultados, donde una elección devuelve el registro y cierra la ventana. Lleva su propio motor difuso —la misma matemática de puntuación en ambos lados— más un segundo brazo opcional que renderiza los resultados que haya devuelto un motor de búsqueda semántica.

- Recurra a él cuando una paleta de comandos o un buscador de «ir a…» necesite sitio: la lista de resultados es lo importante, y la página se aparta mientras está abierto.
- Recurra a [SearchInput](./search-input.md) cuando la búsqueda sea en línea y la página no cambie; recurra a [SearchTrigger](./search-trigger.md) cuando un botón de cabecera deba abrir el buscador.
- La forma de Rust es un espejo controlado de la misma superficie: la consulta, el borde de debounce y el motor semántico viven todos en el host, porque un componente de esta versión no guarda estado por instancia.

## Importación

```tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // KeywordSearchModal, KeywordSearchRecord, KeywordSearchField,
                                   // KeywordSearchPick, SemanticSearchItem, keyword_search_fuzzy
use hikari_components::prelude::*; // KeywordSearchModalProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `KeywordSearchModal(KeywordSearchModalProps { … })`. Dentro de `rsx!` todo puede omitirse; `open: false` (el predeterminado) no renderiza nada.

## El motor difuso: subcadena primero, subsecuencia después

Una consulta vacía coincide con todos los registros con puntuación 0, en el orden del host: la lista nunca está en blanco al abrir salvo que no haya ningún registro. Una consulta con términos se divide por espacios, se pasa a minúsculas, y después **todo término debe coincidir** (Y); la puntuación de un registro es la suma de la mejor coincidencia ponderada de cada término.

Un término contra un campo se puntúa en dos brazos. Una coincidencia de subcadena gana de plano: `1000 + query.length * 10`, más `50` cuando la coincidencia empieza en el índice 0 o sigue a un carácter de frontera (`whitespace _ - / . :`). Si no, un recorrido de subsecuencia puntúa las tiradas: `10 + run * 4` por carácter coincidente, `+15` cuando la coincidencia sigue a un carácter de frontera, esta vez con la clase más amplia `whitespace _ - / . : , ( )`. Los campos toman su mejor coincidencia multiplicada por `weight` (1 por defecto), y los empates van al primer campo. Las coincidencias se ordenan por puntuación y después por orden del host.

Por eso `my-set` supera a `offset` para `set` (1080 frente a 1030): el bonus de frontera vale más que el término de longitud. También por eso la lista se siente bien sin ningún ajuste: un prefijo o el inicio de una palabra siempre ganan a una coincidencia en mitad de palabra.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const spaces = [
  { key: "workspace", title: "Temporary workspace", path: "~/spaces/tmp" },
  { key: "settings", title: "Workspace settings", path: "~/settings" },
  { key: "network", title: "Network panel", path: "~/net" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Find a space"
    placeholder="Type a name…"
    records={spaces}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const space = record as { title: string; path: string };
      return [
        { text: space.title, weight: 2 },
        { text: space.path },
      ];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Find a space".to_string()),
        placeholder: Some("Type a name…".to_string()),
        query: "work".to_string(),
        debounced_query: "work".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "workspace".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Temporary workspace".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/spaces/tmp".to_string(), weight: None },
                ],
            },
            KeywordSearchRecord {
                key: "network".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Network panel".to_string(), weight: Some(2.0) },
                    KeywordSearchField { text: "~/net".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            span { {record.key.clone()} }
        })),
    }
}
```

La tarjeta TSX empieza con una consulta vacía, que lista todos los registros en el orden del host; escriba para filtrar, y pulse la ✕ de limpiar del campo para volver a la lista completa. La tarjeta de Rust no puede correr un motor, así que declara las dos mitades del estado: `query` es el texto propio del campo y `debounced_query` es el texto que la lista busca de verdad: aquí `work`, que coincide con `Temporary workspace` como subcadena en el inicio de una palabra y también coincide con `Network panel`, porque `work` es subcadena de `network` también. Las dos filas sobreviven, que es el motor funcionando como se diseño en lugar de un fallo.

## La fila `#result` y qué devuelve una elección

El brazo difuso renderiza un `<button class="hk-kw-search-result">` real por coincidencia. Su contenido es el slot con alcance `#result`, llamado con el registro: el componente nunca adivina una disposición de elemento. Un host que no pase slot obtiene un botón vacío (con relleno de la hoja), que es una lista que funciona pero está en silencio; pase siempre una fila.

Los `records` de Vue son un array sin tipo más las funciones `fieldsOf` / `keyOf`. La forma de Rust funde las tres en `KeywordSearchRecord { key, fields }`: el host precalcula una vez la clave y los campos ponderados, y el recorrido de renderizado los lee directamente. Una elección devuelve el registro entero en ambos lados (Vue: el registro mismo; Rust: `KeywordSearchPick::Record`), **y después pide cerrar**: el componente emite `select` y `update:modelValue(false)` en ese orden, así que un host que vuelva a abrir el buscador desde su manejador de selección no compite con el cierre.

`[D]` La lista de resultados no posee ninguna región de desplazamiento propia: la ventana del modal es la única barra de desplazamiento (una por ventana). Vue además reinicia ese desplazador al principio cada vez que llegan resultados nuevos; el espejo de Rust no tiene handle de elemento, así que el host desplaza su propia ventana.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const docs = [
  { key: "release", title: "Release checklist", tag: "guide" },
  { key: "rollback", title: "Rollback a deploy", tag: "guide" },
  { key: "flags", title: "Feature flags", tag: "reference" },
];

export default () => (
  <HkKeywordSearchModal
    modelValue={open.value}
    title="Search docs"
    emptyText="Nothing matches that yet"
    records={docs}
    keyOf={(record: unknown) => (record as { key: string }).key}
    fieldsOf={(record: unknown) => {
      const doc = record as { title: string; tag: string };
      return [{ text: doc.title }, { text: doc.tag }];
    }}
    v-slots={{
      result: ({ record }: { record: unknown }) => {
        const doc = record as { title: string; tag: string };
        return (
          <span>
            <strong>{doc.title}</strong> <em>{doc.tag}</em>
          </span>
        );
      },
    }}
    onUpdate:modelValue={(value: boolean) => { open.value = value; }}
    onSelect={() => {}}
  />
);
```

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Search docs".to_string()),
        empty_text: Some("Nothing matches that yet".to_string()),
        debounced_query: "zzz".to_string(),
        records: vec![
            KeywordSearchRecord {
                key: "release".to_string(),
                fields: vec![
                    KeywordSearchField { text: "Release checklist".to_string(), weight: None },
                    KeywordSearchField { text: "guide".to_string(), weight: None },
                ],
            },
        ],
        result_row: Some(std::rc::Rc::new(|record: &KeywordSearchRecord| rsx! {
            strong { {record.key.clone()} }
        })),
    }
}
```

La tarjeta TSX renderiza la fila de dos partes (un título fuerte y una etiqueta em) desde el slot `#result` y cablea `emptyText`; escriba algo que no coincida con nada para ver la pista. La tarjeta de Rust pinta exactamente ese estado: `debounced_query` de `zzz` no coincide con ningún registro, así que un `div.hk-kw-search-empty` que lleva la cadena `empty_text` se renderiza dentro de `hk-kw-search-results` donde habrían ido los botones. El elemento de banda está ahí en cualquier caso: Vue también lo mantiene alrededor de la pista.

## El brazo semántico, y quién posee la temporización

Cuando `semanticSearch` es una función (Vue) el componente también pregunta a ese motor en cada cambio de consulta con debounce, con una guarda de token para que una resolución obsoleta no pueda sobrescribir una más nueva. Sus filas se renderizan por el slot `#semanticResult`, o por un árbol predeterminado de título, chip de puntuación, fragmento y fuente. Una elección semántica emite el `raw` del elemento en lugar del elemento, así que el host recibe lo que haya hecho pasar.

La banda tiene un slot de pista con cuatro estados: buscando (cargando, nada resuelto aún), sin coincidencias (consulta no vacía), el texto de marcador de posición (consulta vacía), y ninguna pista cuando hay filas.

`[D]` **Rust no posee nada de esa temporización.** Un renderizado aquí no puede iniciar una tarea asíncrona, así que el motor es del host: `semantic` anuncia el brazo, `semantic_results` y `semantic_loading` llevan su salida, y `on_select` devuelve el `SemanticSearchItem` entero (Vue devuelve `raw`, que el elemento de Rust lleva en su propio campo `raw`, así que no se pierde nada). El debounce de 120 ms también es del host: Vue lo programa con su bus de cron, el campo de Rust informa cada pulsación en `on_query_change` y el host escribe `debounced_query` cuando se dispara su propio temporizador. El reinicio de la consulta y del estado semántico en el borde de apertura también es del host: límpielos usted mismo al abrir la ventana.

```hikari rust
rsx! {
    KeywordSearchModal {
        open: true,
        title: Some("Ask your drive".to_string()),
        semantic: true,
        semantic_loading: true,
        searching_text: Some("Asking the index…".to_string()),
        debounced_query: "quarterly revenue".to_string(),
    }
}
```

El estado de carga primero: nada resuelto aún y el motor todavía trabajando, así que la banda muestra la pista de búsqueda (`searching_text`, o el «Searching…» localizado) y ninguna fila. Cambie `semantic_loading` a `false` con un `semantic_results` vacío y la misma consulta no vacía renderiza en su lugar la pista «No matches»; rellene `semantic_results` y cada elemento pasa a ser un botón `hk-kw-search-result hk-kw-search-result-semantic` cuyo árbol predeterminado es `hk-kw-search-semantic-head` (título más un chip de puntuación, por ejemplo `87`%), el fragmento y la fuente. Pase `semantic_result_row` para sustituir ese árbol, y `None` en las filas difusas para obtener el botón vacío sin slot de Vue.

## Interacción

El ejemplo interactivo guarda la marca de abierto y la consulta en el host, que es la forma que usa Vue misma y la que un host de Rust debe usar para todo. El lado de Rust de esta tarjeta es la forma declarativa de arriba: una instantánea no ejecuta ningún manejador.

```hikari tsx
import { HkKeywordSearchModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const picked = ref("Nothing picked yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };
const commands = [
  { key: "deploy", title: "Deploy the current branch" },
  { key: "rollback", title: "Roll back the last deploy" },
  { key: "rotate", title: "Rotate the signing key" },
];

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Open finder</button>
    <span>{picked.value}</span>
    <HkKeywordSearchModal
      modelValue={open.value}
      title="Commands"
      records={commands}
      keyOf={(record: unknown) => (record as { key: string }).key}
      fieldsOf={(record: unknown) => [{ text: (record as { title: string }).title }]}
      v-slots={{
        result: ({ record }: { record: unknown }) => <span>{(record as { title: string }).title}</span>,
      }}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onSelect={(record: unknown) => { picked.value = `Picked ${(record as { key: string }).key}.`; }}
    />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `Boolean` | — | ✓ |
| `title` | `String` | `undefined` | — |
| `placeholder` | `String` | `undefined` | — |
| `records` | `Array as PropType<unknown[]>` | `() => []` | — |
| `fieldsOf` | `Function as PropType<(rec: unknown) => { text: string; weight?: number }[]>` | `() => []` | — |
| `keyOf` | `Function as PropType<(rec: unknown) => string>` | `() => "0"` | — |
| `emptyText` | `String` | `undefined` | — |
| `semanticSearch` | <code>asPropType&lt; ((query: string) =&gt; Promise&lt;SemanticSearchItem[]&gt;) &#124; undefined &gt;([Function, null])</code> | `undefined` | — |
| `searchingText` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `select` | `unknown` |

### Rust

**Propiedades** — `KeywordSearchModal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, required). |
| `title` | `Option<String>` | `None` | Modal heading (Vue: `title ?? t("hikari::keywordSearch.title")` — `??` is nullish, `Some("")` stays an empty heading). |
| `placeholder` | `Option<String>` | `None` | Search-field placeholder (Vue: `placeholder ?? t(…placeholder)`). |
| `records` | `Vec<KeywordSearchRecord>` | `Vec::new()` | The searchable records (Vue: `records` + `keyOf` + `fieldsOf`). |
| `empty_text` | `Option<String>` | `None` | Empty-state text (Vue: `emptyText ?? t(…noMatches)`). |
| `searching_text` | `Option<String>` | `None` | Semantic loading text (Vue: `searchingText ?? t(…searching)`). |
| `semantic` | `bool` | `false` | The semantic arm is live (Vue derives it from `typeof semanticSearch === "function"`; the host owns the engine). |
| `semantic_results` | `Vec<SemanticSearchItem>` | `Vec::new()` | The resolved semantic hits (the host's async engine writes them). |
| `semantic_loading` | `bool` | `false` | The semantic engine's loading flag. |
| `query` | `String` | `String::new()` | The LIVE field text (Vue's local `query` ref, CONTROLLED per L48). |
| `debounced_query` | `String` | `String::new()` | The debounced text the list searches on (Vue's local `debouncedQuery` ref — the host's timer writes it). |
| `result_row` | `Option<Rc<dyn Fn(&KeywordSearchRecord) -> Element>>` | `None` | Per-row content for a fuzzy hit (Vue: the scoped `#result` slot). |
| `semantic_result_row` | `Option<Rc<dyn Fn(&SemanticSearchItem) -> Element>>` | `None` | Per-row content for a semantic hit (Vue: the scoped `#semanticResult` slot). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fires with the desired open state (Vue: `update:modelValue`). |
| `on_query_change` | `Option<EventHandler<String>>` | `None` | Fires with the field's new text (Vue: the `query` ref writer). |
| `on_debounced_query_change` | `Option<EventHandler<String>>` | `None` | Fires when the debounce window should commit (the host's timer edge). |
| `on_select` | `Option<EventHandler<KeywordSearchPick>>` | `None` | Fires with the picked record/item, then the modal asks to close (Vue: `select` + `update:modelValue(false)`). |

<!-- api:end -->

## Accesibilidad

- La ventana es un diálogo [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, nombrado por el título (que recurre al «Search» localizado). El campo y la lista viven en su cuerpo.
- El campo de búsqueda es un `input type="text"` simple con un marcador de posición: un marcador de posición no es una etiqueta, así que nombre el buscador con su `title` («Find a space») y mantenga el marcador de posición como pista del formato de la entrada.
- Los resultados son elementos `button`, no elementos de lista: Tab recorre y Enter elige uno. No hay navegación con teclas de flecha de foco móvil, así que una lista larga cuesta un Tab por fila: un host que necesite teclas de flecha envuelve la lista él mismo o usa otra superficie.
- La ✕ de limpiar es un [IconButton](./icon-button.md) con `aria-label` «Clear» (localizado); solo se renderiza mientras existe una consulta, así que nunca aparece como control muerto.
- Las pistas de vacío, de búsqueda y de marcador de posición son texto plano dentro de `.hk-kw-search-empty`; defina `emptyText` y `searchingText` con una redacción que diga al usuario qué hacer después, no solo que no se encontró nada.
- El chip de puntuación es texto decorativo dentro de la fila; el texto propio de la fila es el contenido accesible. No confíe en el porcentaje para comunicar el orden.
- En el lado de Rust la ✕, las filas y el marco llevan los mismos nombres y roles; la trampa de foco y la restauración del foco son solo los atributos declarativos del espejo del modal, así que el host coloca el foco cuando se abre la ventana.

## Componentes relacionados

- [Modal](./modal.md) — el marco, el desplazador y el contrato de descarte.
- [SearchInput](./search-input.md) — el campo en línea, cuando los resultados deben quedarse en la página.
- [SearchTrigger](./search-trigger.md) — el botón de cabecera que abre una superficie de búsqueda.
- [AutoComplete](./auto-complete.md) — una lista de sugerencias anclada, para un valor elegido en un campo de formulario.
