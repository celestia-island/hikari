---
title: ProtocolModal Modal de protocolo
icon: scroll-text
component:
  layer: layer2
  group: dialogs
  order: 80
  vue: HkProtocolModal
  rust: ProtocolModal
---

# ProtocolModal Modal de protocolo

`HkProtocolModal` es el modal de términos / EULA / privacidad: un cuerpo markdown que hay que leer, con un verbo Decline y un verbo Accept al fondo. Es una composición fina sobre [Modal](./modal.md) —el marco, el telón y las vías de descarte pertenecen al modal— y su contrato propio trata de qué significa «aceptar» para una superficie cuyo cuerpo es un documento.

- Recurra a él cuando el usuario deba aceptar algo antes de continuar: una licencia de primer arranque, un aviso sobre tratamiento de datos, un nuevo consentimiento tras un cambio de política.
- Recurra a [ConfirmDialog](./confirm-dialog.md) cuando la pregunta sea una frase y no haga falta leer nada; un protocolo cuyo texto es un párrafo pertenece allí, no aquí.
- El cuerpo es siempre markdown (`content`), nunca un slot: las dos implementaciones lo renderizan con renderizadores distintos, y esa diferencia se documenta abajo en lugar de ocultarse.

## Importación

```tsx
import { HkProtocolModal } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ProtocolModal, ProtocolModalAction, ProtocolModalVerb
use hikari_components::prelude::*; // ProtocolModalProps, rsx!, VNode, EventHandler
```

La forma en Rust es una función simple, `ProtocolModal(ProtocolModalProps { … })`. Dentro de `rsx!` toda prop puede omitirse; con `open: false` (el predeterminado) no renderiza nada en absoluto.

## Apertura controlada y los tres verbos del pie

`modelValue` (Rust: `open`) es el estado de quien llama. Cerrar el marco —la ✕, una pulsación en el telón, Escape— solo emite `update:modelValue` con `false`; si eso cuenta como declinación es decisión de quien llama, que es exactamente el punto de un protocolo: un cierre no es una negativa.

Aceptar y declinar son emisiones aparte (`accept` / `decline`, en Rust `on_accept` / `on_decline`), y **el componente no se cierra solo tras ninguno de los dos**: quien llama decide qué significa aceptar (registrar el consentimiento y después cerrar; registrar una declinación y después cerrar con otro resultado). Los ayudantes públicos de Rust son funciones puras sobre la misma regla: `protocol_modal_actions(content, accept_label, decline_label)` devuelve los tres verbos en el orden de Vue y con las marcas de habilitado de Vue, y `protocol_modal_can_accept(content)` es la puerta.

El orden del pie es Copy, Decline, Accept, con voces secundaria, secundaria y primaria. El orden y las marcas de deshabilitado no son cosméticos: Copy y Accept están ambos condicionados a un `content` no vacío, así que un modal cuyo documento falló al cargar no puede aceptarse, y la cadena vacía es el único valor que condiciona: los espacios en blanco son contenido.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";

const terms = `## Data processing

We process the workspace name and the e-mail address of each member.

- **Storage** — in the region you picked at sign-up.
- **Retention** — deleted projects are purged after 30 days.

You can revoke this consent at any time in the workspace settings.`;

export default () => (
  <HkProtocolModal
    modelValue
    title="Data processing agreement"
    content={terms}
    acceptLabel="Accept"
    declineLabel="Decline"
    onUpdate:modelValue={() => {}}
    onAccept={() => {}}
    onDecline={() => {}}
  />
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Data processing agreement".to_string()),
        content: "## Data processing\n\nWe process the workspace name and the e-mail address of each member.\n\n- **Storage** — in the region you picked at sign-up.\n- **Retention** — deleted projects are purged after 30 days.".to_string(),
        accept_label: Some("Accept".to_string()),
        decline_label: Some("Decline".to_string()),
    }
}
```

Ambas tarjetas pintan el documento abierto: el marco de 48rem, la fila de título con su ✕, el markdown renderizado y los tres verbos. Los verbos de la tarjeta TSX emiten y no cierran; los de la tarjeta de Rust están cableados igual, pero una instantánea no ejecuta ningún manejador.

## Ancho, la regla de una sola barra y pantallas estrechas

`width` toma un preajuste (`xs` … `xl`) o cualquier valor de `max-width` CSS, y vale `48rem` por defecto: más ancho que un diálogo de formulario porque el cuerpo es prosa a una medida legible. `[D]` La forma de Vue tipa la prop como `ModalWidth` (los preajustes con nombre); cualquier otra longitud CSS funciona en tiempo de ejecución, pero la forma de Rust toma una `String` simple y la diferencia es de rigor de tipado, no de comportamiento.

Hay exactamente una barra de desplazamiento por ventana: el cuerpo crece con su contenido y el desplazador del cuerpo de [Modal](./modal.md) es el único desplazador. La antigua prop `bodyHeight` —una región de desplazamiento limitada en altura anidada dentro del desplazador del modal, es decir el doble desplazamiento que esta biblioteca existe para eliminar— se retiró como API muerta; ningún consumidor de la familia la pasó nunca. El envoltorio `.s-protocol-modal` es una clase de gancho de shell, no una superficie pintada: todo lo visual viene de la hoja propia del modal.

En teléfonos el modal se acopla como hoja inferior, y el mismo desplazador único le sigue; la prosa refluye al ancho de la hoja, y la banda de pie se queda fijada bajo el cuerpo.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Read the notice</button>
    <HkProtocolModal
      modelValue={open.value}
      title="Privacy notice"
      width="36rem"
      content={"# Privacy\n\nWe keep the smallest set of records that lets the product work."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Privacy notice".to_string()),
        width: "36rem".to_string(),
        content: "# Privacy\n\nWe keep the smallest set of records that lets the product work.".to_string(),
    }
}
```

La tarjeta TSX abre una ventana real y más estrecha con un protocolo de un párrafo; la tarjeta de Rust declara el mismo marco de 36rem en su estado abierto. Con un solo párrafo no hay barra de desplazamiento de la que hablar: la regla de una sola barra solo se hace visible cuando el documento es largo, que es la sección siguiente.

## Markdown, el verbo de copiar y los dos renderizadores

**Los renderizadores difieren.** Vue renderiza mediante `HMarkdownRenderer` (un conducto `marked`, saneado con DOMPurify en el navegador). El espejo de Rust renderiza mediante su propio `MarkdownRenderer`, un único renderizador determinista que escapa la fuente y nunca inyecta HTML crudo del host. La clase de envoltorio es idéntica byte a byte, así que las dos tarjetas se ven igual para encabezados, listas, énfasis y citas corrientes, pero no son el mismo motor, y un protocolo que se apoye en HTML crudo se renderizará distinto.

**El verbo de copiar es del host en el lado de Rust.** El Copy de Vue corre el servicio de portapapeles con un toast; wasip2 no tiene portapapeles y esta versión no tiene host de toasts, así que el espejo de Rust informa de la pulsación mediante `on_copy` y el host realiza la copia (y cualquier confirmación). El botón sigue condicionado al contenido, así que nunca está vivo sin nada que copiar.

`[D]` La forma de Rust renderiza sus verbos mediante el slot `footer` del modal en lugar de su lista `footer_actions`. El `ModalAction` del espejo sí lleva un `on_click`, pero es un `EventHandler<()>` —una carga unitaria— mientras estos tres verbos necesitan la puerta del contenido y la identidad del verbo dentro del manejador; el slot permite construir cada botón con ambos, así que el DOM es la misma banda `.hk-modal-footer` con los mismos tres botones pequeños en el mismo orden, y cada manejador está vivo.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);

export default () => (
  <div>
    <button type="button" onClick={() => { open.value = true; }}>Open agreement</button>
    <HkProtocolModal
      modelValue={open.value}
      content={""}
      onUpdate:modelValue={(value: boolean) => { open.value = value; }}
      onAccept={() => {}}
      onDecline={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    ProtocolModal {
        open: true,
        title: Some("Agreement".to_string()),
        content: String::new(),
    }
}
```

Ambas tarjetas muestran el protocolo **vacío**: `content` es `""` en ambos lados, así que Copy y Accept llevan el atributo `disabled` nativo y solo Decline está vivo. Los títulos son las dos reservas: la tarjeta TSX omite `title` y obtiene el «Agreement» localizado, la tarjeta de Rust lo pasa explícitamente. Es el estado en el que aterriza una página cuando falla la carga de su documento, y es por lo que importa la puerta: un usuario siempre puede declinar un protocolo vacío, y nunca aceptarlo.

## Interacción

El ejemplo interactivo guarda la marca de abierto en un `ref` y trata Accept como una decisión que posee la página: aceptar registra el consentimiento y después cierra, declinar registra la negativa y después cierra. El componente mismo nunca escribe `modelValue` tras un verbo. El lado de Rust de esta tarjeta es la forma declarativa de arriba; una instantánea no tiene manejador que ejecutar.

```hikari tsx
import { HkProtocolModal } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const open = ref(false);
const decision = ref("No answer yet.");
const row: CSSProperties = { display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" };

export default () => (
  <div style={row}>
    <button type="button" onClick={() => { open.value = true; }}>Review terms</button>
    <span>{decision.value}</span>
    <HkProtocolModal
      modelValue={open.value}
      title="Terms of service"
      content={"## Short version\n\nUse the service kindly, and keep your key to yourself."}
      onUpdate:modelValue={(value: boolean) => { open.value = value; decision.value = value ? decision.value : "Closed without a decision."; }}
      onAccept={() => { open.value = false; decision.value = "Accepted."; }}
      onDecline={() => { open.value = false; decision.value = "Declined."; }}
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
| `modelValue` | `Boolean` | `false` | — |
| `title` | `String` | `undefined` | — |
| `content` | `String` | `""` | — |
| `acceptLabel` | `String` | `undefined` | — |
| `declineLabel` | `String` | `undefined` | — |
| `closable` | `Boolean` | `true` | — |
| `width` | `String as PropType<ModalWidth>` | `"48rem"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `boolean` |
| `accept` | — |
| `decline` | — |

### Rust

**Propiedades** — `ProtocolModal`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `open` | `bool` | `false` | Controlled open state (Vue: `modelValue`, default false). |
| `title` | `Option<String>` | `None` | Modal title (Vue: `title`, defaulting to the bundle's "Agreement"). |
| `content` | `String` | `""` | The protocol body as markdown (Vue: `content`, default empty). |
| `accept_label` | `Option<String>` | `None` | Accept button label override (Vue: `acceptLabel`). |
| `decline_label` | `Option<String>` | `None` | Decline button label override (Vue: `declineLabel`). |
| `closable` | `bool` | `true` | Allow dismissing without a decision (✕ / overlay / Esc); Vue default true. |
| `width` | `String` | `"48rem".to_string()` | Modal width — a preset or any CSS max-width (Vue default `"48rem"`). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested open state (Vue: `update:modelValue`); the shell only ever requests `false`, and the caller decides whether close means decline. |
| `on_accept` | `Option<EventHandler<()>>` | `None` | The Accept verb (gated on content, like Vue's disabled button). |
| `on_decline` | `Option<EventHandler<()>>` | `None` | The Decline verb (always live). |
| `on_copy` | `Option<EventHandler<()>>` | `None` | The Copy verb — the mirror's stand-in for Vue's clipboard + toast service; the host copies `content` (see the header delta). |

<!-- api:end -->

## Accesibilidad

- El marco es un diálogo [Modal](./modal.md): `role="dialog"`, `aria-modal="true"`, `aria-label` del título (el «Agreement» localizado cuando no se pasa ninguno, y un título vacío explícito se queda vacío: el `??` de Vue es de nulidad).
- El cuerpo es salida markdown corriente: encabezados, listas y énfasis conservan su semántica nativa, así que un usuario de lector de pantalla puede hojear el documento por encabezados. Mantenga encabezados reales en el protocolo (`##`), no párrafos en negrita.
- Los verbos son botones reales en la banda de pie, en orden de lectura. Declinar va antes que aceptar, tanto visualmente como en el orden de tabulación; el verbo primario va el último.
- Un Accept deshabilitado es un botón `disabled` nativo: se anuncia como no disponible y no es enfocable. Como la causa habitual es una carga de documento fallida, la página circundante debería decir que el documento falló en lugar de dejar al usuario adivinando ante un verbo muerto.
- La ✕ cierra sin responder. Es deliberado, y es la razón por la que el componente no trata un cierre como una declinación.
- Rust sigue los mismos atributos; la trampa de foco, la des-duplicación de Escape y la restauración de foco vienen solo del `role` / `tabindex` del espejo del modal: un host de Rust coloca y restaura el foco él mismo.

## Componentes relacionados

- [Modal](./modal.md) — el marco, el desplazador y el contrato de descarte sobre el que se construye esta página.
- [ConfirmDialog](./confirm-dialog.md) — la decisión de una sola frase, cuando no hay ningún documento que leer.
- [MessageBox](./message-box.md) — el gemelo imperativo, para un consentimiento levantado desde un sitio de llamada.
- [Drawer](./drawer.md) — el panel lateral, cuando el documento acompaña a la página en lugar de condicionarla.
