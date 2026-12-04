---
title: Quote Cita
icon: quote
component:
  layer: layer1
  group: typography
  order: 60
  vue: HkQuote
---

# Quote Cita

`HkQuote` es el bloque informativo al estilo de las citas de Markdown: una barra de acento vertical en el borde de inicio en línea con el color del tono, el mensaje como prosa citada a su lado y una fila de acciones opcional bajo la prosa. Es la gramática de la casa para una superficie que tiene algo que decir en lugar de algo que mostrar, y deliberadamente no tiene cromo de tarjeta: sin icono, sin fondo, sin radio, sin sombra. La barra *es* lo visual.

- Para un pasaje de prosa corrida que no es un mensaje, compóngalo directamente; la cita es una declaración con un tono, no una variante tipográfica.
- Una tecla en prosa es [HkKbd](./kbd.md), y una marca direccional en línea es un glifo tipo [Arrow](./arrow.md): ninguno de los dos es una cita.
- La cita no es una tarjeta de estado vacío: no lleva ilustración ni relleno. Cuando el mensaje deba llenar un cuerpo, pase `fit="fill"` y deje que el bloque se centre en el host en lugar de que crezca el cromo.

## Importación

```tsx
import { HkQuote } from "@celestia-island/hikari";
```

`HkQuote` no guarda ningún estado propio: `title` es la línea inicial, `description` es la prosa de seguimiento, el slot predeterminado añade más contenido de cuerpo y el slot `action` es la fila de botones discretos. Es una región `role="note"` por defecto, y las props que no declare —`role`, `class`, `aria-*`— caen (fallthrough) en el elemento raíz.

## Título y descripción

`title` es la declaración citada misma: negrita, tinta primaria, una línea por párrafo. `description` es el seguimiento atenuado y más pequeño que dice qué significa o adónde ir después. Cada uno se renderiza solo cuando no está vacío, así que una cita de una línea es un `title` sin descripción y ningún texto deja una fila vacía detrás.

El slot predeterminado se sitúa bajo ambos, en la misma columna del cuerpo, para un enlace, una lista corta o una cifra ampliada que las dos props no pueden expresar.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote
      title="This panel has no content yet"
      description="Configure the data source, or let the agent generate a first draft."
    />
    <HkQuote title="Saved a moment ago" />
  </div>
);
```

## Tonos

`tone` elige el color de la barra y nada más: `primary` (el predeterminado), `neutral`, `danger`, `warning` y `success` se asignan cada uno a un token de color de la casa, mientras el texto conserva los slots primario y secundario estándar en todos los tonos. Un tono es por lo tanto una afirmación sobre el peso del mensaje, no un rediseño.

Para un mensaje de error, el rol predeterminado propio del componente, `note`, es una región pasiva, no un anuncio; `role` no es una prop declarada, así que un sitio de llamada que necesite que el mensaje se lea según aparece pasa `role="alert"` como atributo y el fallthrough de Vue gana sobre el valor predeterminado renderizado. En TSX ese atributo no tiene tipo: `vue-tsc` rechaza `<HkQuote role="alert" …>` con TS2322, así que un host de Vue que necesite el anuncio renderiza el componente mediante `h(HkQuote, { …, role: "alert" })` o una plantilla envoltorio.

```hikari tsx
import { HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => (
  <div style={column}>
    <HkQuote tone="primary" title="A first draft is ready to review." />
    <HkQuote tone="neutral" title="Nothing changed in this run." />
    <HkQuote tone="warning" title="The export is older than the ledger." description="Re-run the export before publishing." />
    <HkQuote tone="danger" title="The import could not be read." description="Check the file header and try again." />
    <HkQuote tone="success" title="Import finished." />
  </div>
);
```

## Ajuste y acciones

`fit` decide qué hace la caja externa, nunca qué aspecto tiene el bloque: `fill` (el predeterminado) hace que la caja tome todo el ancho y alto del host y centra el bloque de la cita dentro, que es el caso de «cuerpo de panel vacío»; `page` mantiene el bloque en su propia línea, limitado a una medida cómoda en pantallas anchas y centrado horizontalmente, para una nota autónoma en una columna de contenido.

El slot `action` renderiza una fila envolvente de botones discretos bajo la prosa —«Edit panel» y «Retry»— y es hermano del cuerpo, así que conserva el espaciado propio de la marca en lugar del hueco más apretado del cuerpo.

```hikari tsx
import { HkButton, HkQuote } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const host: CSSProperties = { display: "grid", gap: "24px" };
const panel: CSSProperties = { height: "180px", border: "1px dashed #c8c8c8" };

export default () => (
  <div style={host}>
    <div style={panel}>
      <HkQuote
        fit="fill"
        title="No chart yet"
        description="Pick a metric and the panel draws itself."
      />
    </div>
    <HkQuote
      fit="page"
      tone="warning"
      title="The export is older than the ledger."
      v-slots={{
        action: () => (
          <>
            <HkButton size="sm" onClick={() => {}}>
              Re-run export
            </HkButton>
            <HkButton size="sm" variant="ghost" onClick={() => {}}>
              Dismiss
            </HkButton>
          </>
        ),
      }}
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
| `title` | `String` | `undefined` | — |
| `description` | `String` | `undefined` | — |
| `tone` | `String as PropType<HkQuoteTone>` | `"primary"` | — |
| `fit` | <code>String as PropType&lt;"page" &#124; "fill"&gt;</code> | `"fill"` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es una región `role="note"`, así que la cita es alcanzable como aparte en lugar de como texto de cuerpo; `note` no es una región viva, así que un mensaje que deba interrumpir necesita que se pase `role="alert"` en el sitio de llamada (véase Tonos: el atributo no tiene tipo en TSX).
- La barra de acento es decoración y todos los tonos conservan las tintas de texto estándar, así que el color nunca es lo único que transporta el mensaje: diga el peso en el `title`.
- La barra se lee en la dirección de escritura (`border-inline-start`), así que la cita sigue al `dir` circundante en lugar de fijarse a la izquierda.
- `fit` solo cambia la disposición: no se añade ningún elemento enfocable, y una cita sin slot `action` no tiene parada en el orden de tabulación.
- La fila de acciones es marcado propio de quien llama, así que los nombres, roles y anillo de foco de sus botones son asunto de los botones; `HkQuote` solo los espacia.

## Componentes relacionados

- [HkKbd](./kbd.md) — el átomo de tecla, para un atajo nombrado dentro de un mensaje citado.
- [Typography](./typography.md) — el átomo de texto de Rust que fija la prosa que una cita llevaría de otro modo.
- [Comment](./comment.md) — el bloque de comentario, para un mensaje en hilo con autor y marca de tiempo.
