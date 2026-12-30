---
title: Cabecera de sección
icon: heading
component:
  layer: layer2
  group: scroll-layout
  order: 70
  vue: HkSectionHeader
---

# SectionHeader Cabecera de sección

`HkSectionHeader` es la cabecera estándar de una sección: un título pequeño seminegro, una descripción opcional de una línea debajo, un grupo de acciones al final y, opcionalmente, un icono inicial y un recuento junto al título. Existe porque la misma anatomía se había hecho a mano docenas de veces por los consumidores con tamaños y espaciados ligeramente distintos; un componente reemplaza esa familia, y por eso incluye una forma de Vue y ningún espejo en Rust.

- Una cabecera que también posee un cuerpo —un panel con relleno, su propio borde y su pie— es [HkSectionCard](./section-card.md); este componente es la fila de leyenda por sí sola, para paneles cuyo cromo ya dibuja el host.
- Un bloque de contenido entero con su propio título, descripción y cuerpo es `Section` en el lado de Rust.
- El nivel del título es `level`; cuando la leyenda no deba unirse al esquema del documento en absoluto, pase `level="div"`.

## Importación

```tsx
import { HkSectionHeader } from "@celestia-island/hikari";
```

No hay contrapartida en Rust: `packages/components/src` no lleva ningún `SectionHeader`, así que un host de Rust ensambla la misma fila con su propio `h3` y una fila flex.

## Variantes

Tres variantes: `default` (el idioma dominante), `micro` (un antetítulo diminuto en mayúsculas para paneles densos) y `mono` (el idioma de leyenda monoespaciada que usan los libros mayores y los rieles de detalle). Cada variante es una clase en la raíz, `hk-section-header-{variant}`, y solo re-estiliza la línea del título: la fila, la descripción y las acciones conservan sus posiciones en las tres.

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

## Descripción, recuento y acciones

`description` se renderiza como su propio párrafo bajo la línea del título, y el slot `description` hace el mismo trabajo con nodos en lugar de una cadena: la prop gana cuando se dan las dos. `count` es un número final renderizado junto al título (el idioma de «12 total») que adopta la tipografía monoespaciada en la variante `mono`. El slot `actions` se empuja al borde final de la fila del título y es el sitio para un botón pequeño o un conmutador; solo se renderiza cuando se usa el slot. `dense` aprieta el hueco entre la línea del título y la descripción para paneles compactos.

La prop `icon` toma un componente y se renderiza en un span atenuado a 15px, así que la cabecera puede llevar una pequeña marca inicial sin que el host dibuje su propia fila. La prop es un componente y no un nombre de icono: el ejemplo pasa una pequeña función de renderizado, y una exportación de lucide funciona igual.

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

## Nivel del título

`level` elige el elemento con el que se dibuja el título: `h2`, `h3` (el predeterminado) o `div`. Los dos primeros mantienen la leyenda en el esquema del documento —elija el nivel que encaje bajo los títulos propios de la página— y `div` conserva el estilo visual mientras quita la leyenda del esquema, que es la elección correcta cuando la región circundante ya lleva el nombre accesible.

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

## Interacción

La cabecera no posee estado, y su único evento propio es el verbo de añadido local: `add` emite `add` cuando se pulsa el botón más estándar. Todo lo del slot `actions` sigue siendo un control propio del host, cableado por el host. El escenario de abajo pone ahí un `HkButton` corriente y cuenta sus pulsaciones en el sitio de llamada, que es todo el contrato de interacción del slot.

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

## Verbo de añadido local

`add` renderiza el verbo de añadido local estandarizado: un botón icono más fantasma de 24 px en el borde inicial del clúster de acciones, que emite `add`. Un botón de solo icono debe anunciar sobre qué actúa, así que su nombre accesible toma por defecto el `title` de la sección (`addLabel` lo sustituye) y `addDisabled` lo deshabilita. Las `actions` personalizadas se renderizan después. Esta es la gramática del «añadir uno más» de una lista dentro de editores, diálogos, asistentes y tarjetas: el botón de añadido con etiqueta bajo la lista es la forma retirada. Un alta a nivel de página sigue perteneciendo a la barra de acciones de la página, nunca aquí.

```hikari tsx
import { ref } from "vue";
import { HkSectionHeader } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "20px", maxWidth: "420px" };

export default () => {
  const templates = ref(["https://example.com/a.css"]);
  return (
    <div style={column}>
      <HkSectionHeader
        title="Mirror URL templates"
        variant="micro"
        add
        addDisabled={templates.value.length >= 8}
        onAdd={() => { templates.value.push("https://example.com/new.css"); }}
      />
    </div>
  );
};
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `title` | `String` | — | ✓ |
| `level` | <code>String as PropType&lt;"h2" &#124; "h3" &#124; "div"&gt;</code> | `"h3"` | — |
| `description` | `String` | `undefined` | — |
| `icon` | `[Object, Function] as PropType<Component>` | `undefined` | — |
| `count` | `String` | `undefined` | — |
| `variant` | `String as PropType<SectionHeaderVariant>` | `"default"` | — |
| `dense` | `Boolean` | `false` | — |
| `add` | `Boolean` | `false` | — |
| `addDisabled` | `Boolean` | `false` | — |
| `addLabel` | `String` | `undefined` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `add` | `MouseEvent` |

<!-- api:end -->

**Emite** — `add`: se pulsó el verbo de añadido estándar (solo se renderiza cuando `add` está puesto).

## Accesibilidad

- El título es un `h2` / `h3` real por defecto, así que es aquello entre lo que salta un usuario de lector de pantalla; mantenga los niveles coherentes con el esquema propio de la página, y recurra a `level="div"` solo cuando la región ya esté nombrada por otra cosa.
- `count` es un `span` dentro del elemento de título, así que un recuento se lee como parte del nombre del título («Members 12 total»). Manténgalo lo bastante corto para que no sepulte el título.
- `description` es un `<p>` al lado del título en lugar de parte de él, así que un texto de ayuda largo no alarga el nombre del título; el slot `description` se comporta igual.
- El icono inicial es marcado decorativo sin texto y sin rol, así que nunca es la única pista de qué es la sección: el título transporta el significado.
- El verbo de añadido es un botón de solo icono cuyo nombre accesible toma por defecto el título de la sección, así que anuncia la sección sobre la que actúa; `addLabel` lo sustituye cuando el nombre del verbo debe diferir del título.

## Componentes relacionados

- [SectionCard](./section-card.md) — la misma anatomía de leyenda envuelta alrededor de un cuerpo con relleno y el cromo de cabecera y pie.
- [Card](./card.md) — la superficie simple; dele un `title` cuando la leyenda pertenezca a la propia cabecera de la tarjeta.
- `Section` — la contrapartida de Rust para un bloque entero con título, con props `title` y `description`.