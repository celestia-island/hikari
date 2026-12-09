---
title: Ruta de navegación
icon: route
component:
  layer: layer2
  group: navigation
  order: 10
  vue: HkBreadcrumb
---

# Breadcrumb Ruta de navegación

`HkBreadcrumb` es la ruta de la parte superior de una página: una lista de etiquetas en la que todos los elementos menos el último son un enlace de vuelta arriba en la jerarquía, y el último nombra la página en la que está el lector. Renderiza un `<nav>` que envuelve una lista ordenada, así que la ruta es un referente y la profundidad está en el marcado en lugar de solo en la disposición.

- La ruta describe una posición en una jerarquía: espacio de trabajo, después grupo, después registro. Para la pila de superposiciones abiertas, la tira que lista la cadena de ventanas es [ModalBreadcrumb](./modal-breadcrumb.md), no este componente.
- Dentro de una página que ya tiene varios paneles pares, cambiar entre ellos es una tira de pestañas, no una ruta: una miga apunta a un ancestro, una pestaña a un hermano.
- Esta página es solo de Vue. El crate de Rust no incluye espejo de `HkBreadcrumb`; su propio `Breadcrumb` es un componente nativo del crate de Rust (el original anterior al espejo), documentado en [Breadcrumb (Rust)](./breadcrumb-rust.md), y no es una traducción de este.

## Importación

```tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
```

## Elementos

`items` es obligatorio: un array de `{ label, to? }`. Un elemento sin `to` se renderiza como un `<span>` en lugar de un `<a>`, así que una ruta puede nombrar un nivel intermedio que no tiene página propia sin fingir que es un enlace, y la hoja de estilos solo da el cursor de puntero, el relleno de hover y la respuesta de pulsación a las migas que de verdad son enlaces (`&[href]`), así que un span muerto nunca se lee como un enlace roto.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Reports", to: "/w/acme/reports" },
        { label: "Nightly export" },
      ]}
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Archive" },
        { label: "Nightly export" },
      ]}
    />
  </div>
);
```

## Tamaños

`size` elige uno de tres escalones —`sm`, `md` (el predeterminado) y `lg`—, que juntos fijan el tamaño de fuente, el hueco entre migas, el relleno de la miga y el tamaño del cheurón. El tamaño solo cambia la escala; la estructura y el orden de los elementos son idénticos en los tres, y no hay una regla `md` separada porque `md` *es* el ritmo base.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const trail = [
  { label: "Workspace", to: "/w/acme" },
  { label: "Settings", to: "/w/acme/settings" },
  { label: "Members" },
];
const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb items={trail} size="sm" />
    <HkBreadcrumb items={trail} />
    <HkBreadcrumb items={trail} size="lg" />
  </div>
);
```

## La miga actual y el separador

El último elemento es el actual: la hoja de estilos lo eleva al color de texto primario, le da peso medio y un resplandor suave, y lo hace no interactivo (sin eventos de puntero), incluso cuando lleva un `to`. Una ruta puede por lo tanto escribir su última entrada exactamente igual que las demás; se lee como la página en lugar de como un enlace.

`separator` se declara como prop de cadena, pero el componente nunca la lee: el cheurón entre migas es marcado lucide fijo, dibujado entre cada par y reflejado bajo `[dir="rtl"]`. Pasar una cadena no cambia nada, así que un divisor distinto simplemente no está disponible a través de este componente: envuelva la ruta, o renderice su propia lista, cuando el divisor deba diferir.

```hikari tsx
import { HkBreadcrumb } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px" };

export default () => (
  <div style={column}>
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
      separator="›"
    />
    <HkBreadcrumb
      items={[
        { label: "Workspace", to: "/w/acme" },
        { label: "Billing", to: "/w/acme/billing" },
        { label: "Invoices" },
      ]}
    />
  </div>
);
```

Las dos rutas de arriba renderizan el mismo cheurón: el valor de `separator` no se usa.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `items` | `Array as PropType<{ label: string; to?: string }[]>` | — | ✓ |
| `separator` | `String` | — | — |
| `size` | <code>String as PropType&lt;"sm" &#124; "md" &#124; "lg"&gt;</code> | `"md"` | — |

<!-- api:end -->

## Accesibilidad

- La raíz es un `<nav>`, que es un referente, nombrado desde la tabla de traducciones de la biblioteca (`hikari::breadcrumb.label`, en inglés «Breadcrumb»). El nombre no se puede definir por instancia, así que un documento con varias rutas obtiene varios referentes con el mismo nombre.
- Los elementos son una lista ordenada, así que la profundidad está disponible para la tecnología de asistencia en lugar de quedar implícita en los cheurones.
- La miga actual es un `<span>`, no un enlace, y no lleva `aria-current`. Se lee como una etiqueta corriente: nada dice a un usuario de lector de pantalla que esta miga nombra la página en la que está. Cuando esa distinción importe, nombre la página también en el título circundante.
- Solo los enlaces de miga son enfocables, y la hoja de estilos dibuja el doble anillo de foco de la biblioteca para `:focus-visible`. Los cheurones son glifos decorativos y no añaden parada de foco.
- La lista ajusta (`flex-wrap`), así que una ruta larga sigue siendo legible en una columna estrecha en lugar de desbordarse; una ruta ajustada se lee en el mismo orden, de arriba abajo.

## Componentes relacionados

- [NavItem](./nav-item.md) — una única fila de destino; la navegación vertical sobre la que suele situarse una ruta.
- [NavSidebar](./nav-sidebar.md) — una banda de navegación entera construida con esas filas.
- [ModalBreadcrumb](./modal-breadcrumb.md) — la tira centrada que lista una pila de ventanas abiertas.
- [Sidebar](./sidebar.md) — el panel desplazable para una jerarquía larga, cuando la ruta debe mostrar profundidad en lugar de un solo camino.
