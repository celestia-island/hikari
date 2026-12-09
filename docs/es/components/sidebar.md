---
title: Barra lateral
icon: panel-left-open
component:
  layer: layer2
  group: navigation
  order: 40
  vue: HkSidebar
---

# Sidebar Barra lateral

`HkSidebar` es el panel acoplado en el que vive una lista de navegación: una banda `<header>`, un `<body>` desplazable y una banda `<footer>`, dentro de un `<nav>` dentro de un `<aside>`. Posee tres cosas que un panel hecho a mano no deja de equivocar: una barra de desplazamiento de superposición que sigue al cuerpo a través de cambios de densidad, una posición de desplazamiento que sobrevive a un colapso y, con `collapsible`, toda la capacidad de riel de iconos: el conmutador revelado al pasar por encima, el cajón de vistazo al hover y el traspaso de ancho entre la densidad de riel y la completa.

- Con `mobile` el mismo panel se convierte en un cajón a pantalla completa: el host lo conmuta, y un clic en el área de superposición emite `close`.
- Las filas de dentro del cuerpo son [NavItem](./nav-item.md)s, o una banda entera de ellas de [NavSidebar](./nav-sidebar.md). Una ruta de migas sobre la página es [Breadcrumb](./breadcrumb.md).
- Esta página es solo de Vue: el `Sidebar` del crate de Rust es un componente nativo del crate de Rust (el original anterior al espejo), documentado en [Sidebar (Rust)](./sidebar-rust.md), así que no existe espejo de este panel. Para el propio conmutador de riel véase [SidebarRailToggle](./sidebar-rail-toggle.md); para su traspaso de contenido, [SidebarRailSwap](./sidebar-rail-swap.md).

## Importación

```tsx
import { HkSidebar, type HkSidebarSlots, useSidebarRail } from "@celestia-island/hikari";
```

## Bandas, ancho y slots

Tres slots llenan el panel: `header` (una banda fija sobre el cuerpo), `default` (el cuerpo desplazable) y `footer` (una banda fija bajo él). Cualquiera de ellos puede omitirse; el cuerpo siempre ocupa el espacio entre las bandas que existan.

`width` es el ancho de disposición a todo el ancho (predeterminado `280px`) y `collapsedWidth` el ancho del riel de iconos (predeterminado `56px`). Mientras el panel está acoplado, tanto el ancho en línea del host como el ancho propio del panel se escriben en línea, así que el panel se dimensiona dentro de la columna que el host le dé y el colapso anima un ancho en lugar de remontar la disposición. El ancho del riel también alimenta el token `--hk-sidebar-rail-w` de la hoja de estilos, que calcula el relleno en línea del cuerpo para que una fila solo de icono siga siendo un cuadrado exacto, sea cual sea el ancho que elija.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => (
  <div style={frame}>
    <HkSidebar width="248px">
      {{
        header: () => <strong>Acme</strong>,
        default: () => (
          <nav>
            <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
              Overview
            </HkNavItem>
            <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
              Connections
            </HkNavItem>
            <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
              Settings
            </HkNavItem>
          </nav>
        ),
        footer: () => <small>Signed in as ada@example.com</small>,
      }}
    </HkSidebar>
    <div style={content}>The content column keeps its own layout.</div>
  </div>
);
```

## El riel colapsable

`collapsible` es la capacidad de riel optativa. Sin ella el panel es una barra lateral estática simple: `collapsed` solo cambia un vestido presentacional de riel de 56px, sin conmutador y sin vistazo. Con ella ocurren cuatro cosas:

- se monta un [SidebarRailToggle](./sidebar-rail-toggle.md) dentro del panel, a horcajadas sobre su borde orientado al contenido, invisible hasta que la región se pasa por encima o se enfoca;
- mientras está colapsado, un puntero reposando sobre el riel durante `peekDelay` ms (predeterminado 400) abre el panel como un **vistazo**: una superposición que se desliza sobre el contenido mientras la caja de disposición se queda en el ancho del riel, así que la columna de contenido nunca se desplaza;
- salir de la región inicia `peekGrace` (predeterminado 150) antes de que se cierre el vistazo, y volver a entrar dentro de esa ventana lo cancela, así que un movimiento diagonal del puntero no hace parpadear; Escape cierra un vistazo abierto de inmediato;
- `collapsed` pasa a ser un **canal v-model**: el conmutador alterna el estado interno y emite `update:collapsed`. La prop mantiene ese estado sincronizado cuando llega un cambio externo, así que un host que persiste la marca puede seguir pasándola.

El slot del cuerpo está con alcance: recibe `{ collapsed, peeking, closePeek }`. `collapsed` es la densidad que posee la generación actual: renderice filas solo de icono cuando es verdadero y filas completas cuando es falso; y `closePeek` permite que un clic en una fila descarte el vistazo como lo haría el propio manejador de navegación de un shell.

`peekDelay` y `peekGrace` son los dos mandos de temporización, y la máquina de estados fija ambos a cero como mínimo. Un `peekDelay` de 0 abre el vistazo en cuanto el puntero lo arma, sin demora; un `peekGrace` de 0 lo cierra en el momento en que el puntero se va, sin ventana de reentrada.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { Cable, LayoutDashboard, Settings } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { height: "320px", display: "flex", background: "#eef2f7" };
const content: CSSProperties = { flex: 1, padding: "24px" };

export default () => {
  const collapsed = ref(true);
  return (
    <div style={frame}>
      <HkSidebar
        collapsible
        width="240px"
        collapsedWidth="56px"
        collapsed={collapsed.value}
        onUpdate:collapsed={(value: boolean) => { collapsed.value = value; }}
      >
        {{
          header: () => <strong>{collapsed.value ? "A" : "Acme"}</strong>,
          default: (scope: { collapsed: boolean; peeking: boolean }) => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                {scope.collapsed ? "" : "Overview"}
              </HkNavItem>
              <HkNavItem to="/connections" v-slots={{ icon: () => <Cable size={16} /> }}>
                {scope.collapsed ? "" : "Connections"}
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                {scope.collapsed ? "" : "Settings"}
              </HkNavItem>
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={content}>Hover the rail to peek; the content column never shifts.</div>
    </div>
  );
};
```

## Desplazamiento y el cajón móvil

El cuerpo es la única región de desplazamiento: la cabecera y el pie conservan su altura natural, y el cuerpo recibe una barra de desplazamiento de superposición unida a la banda, así que el cromo se comparte con cualquier otro contenedor desplazable en lugar de re-estilizarse por panel. La posición de desplazamiento se guarda cuando el cuerpo se reemplaza y se restaura en la generación entrante, y por eso un colapso o un vistazo ya no devuelven una navegación larga al principio. El cuerpo además termina en una cola de desplazamiento (24px por defecto, `--hk-sidebar-scroll-tail`) para que una lista totalmente desplazada termine visiblemente por encima del borde en lugar de besarlo.

`mobile` cambia el panel por un cajón fijo a toda la ventana con su propio telón; el componente entonces no escribe ningún ancho en línea y un clic sobre el propio telón (`event.target === event.currentTarget`) emite `close`. La forma móvil nunca se dispone colapsada: el cajón es la forma móvil, y la capacidad de riel se ignora allí en lugar de aplicarse a medias.

```hikari tsx
import { HkSidebar, HkNavItem } from "@celestia-island/hikari";
import { LayoutDashboard, Settings } from "lucide-vue-next";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { display: "grid", gap: "24px" };
const band: CSSProperties = { height: "220px", display: "flex", background: "#eef2f7" };
const pane: CSSProperties = { flex: 1, padding: "16px" };

export default () => (
  <div style={frame}>
    <div style={band}>
      <HkSidebar width="200px">
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }}>
                Overview
              </HkNavItem>
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }}>
                Settings
              </HkNavItem>
            </nav>
          ),
          footer: () => <small>Body scrolls; bands stay put.</small>,
        }}
      </HkSidebar>
      <div style={pane}>Docked panel.</div>
    </div>
    <div style={band}>
      <HkSidebar width="200px" collapsed>
        {{
          default: () => (
            <nav>
              <HkNavItem active to="/dashboard" v-slots={{ icon: () => <LayoutDashboard size={16} /> }} />
              <HkNavItem to="/settings" v-slots={{ icon: () => <Settings size={16} /> }} />
            </nav>
          ),
        }}
      </HkSidebar>
      <div style={pane}>Presentational rail: no toggle, no peek.</div>
    </div>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `collapsed` | `Boolean` | `false` | — |
| `mobile` | `Boolean` | `false` | — |
| `width` | `String` | `"280px"` | — |
| `collapsible` | `Boolean` | `false` | — |
| `collapsedWidth` | `String` | `"56px"` | — |
| `peekDelay` | `Number` | `400` | — |
| `peekGrace` | `Number` | `150` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `close` | — |
| `update:collapsed` | `boolean` |

<!-- api:end -->

## Accesibilidad

- El panel es un `<aside>` que contiene un `<nav>`; ninguno recibe un nombre accesible del componente, así que el referente de navegación queda sin nombre. En una página con más de un nav, el host debería nombrar la región.
- El conmutador del riel es un botón real con nombre «Collapse sidebar» / «Expand sidebar» y que lleva `aria-expanded`; se revela con `:focus-within`, así que tabular dentro del aside lo pinta y el siguiente Tab llega a él. Cuando el framework mueve el foco fuera de un vistazo que se cierra, se lo entrega al conmutador en lugar de dejarlo caer en `<body>`.
- Escape cierra un vistazo abierto y el panel detiene el evento para que las capas exteriores tampoco lo vean. Ese vínculo solo existe mientras `collapsible` está activo y la disposición no es móvil.
- El cuerpo desplazable no es enfocable por defecto: un usuario de teclado llega a su contenido mediante las filas, pero desplaza el cuerpo solo enfocando algo de dentro: el panel no añade ninguna parada de desplazamiento propia.
- El cajón móvil es una superposición a toda la ventana sin trampa de foco y sin `aria-hidden` en la página de detrás, así que la página de debajo sigue en el árbol de accesibilidad y en el orden de tabulación. Mover el foco al cajón al abrir y cerrarlo con Escape son cosa del host; el componente solo informa de un clic en el telón como `close`.
- `collapsed` sin `collapsible` es presentacional: nada anuncia el estado del riel, y las etiquetas son lo que el host renderice en el cuerpo.

## Componentes relacionados

- [NavItem](./nav-item.md) — la fila con la que normalmente se llena el cuerpo, en sus densidades de icono y completa.
- [NavSidebar](./nav-sidebar.md) — una banda de filas ya hecha, montada dentro de este panel en Vue.
- [SidebarRailToggle](./sidebar-rail-toggle.md) — el conmutador circular que este panel monta cuando `collapsible` está activo.
- [SidebarRailSwap](./sidebar-rail-swap.md) — el traspaso de contenido riel/completo que el panel compone internamente.
- [Breadcrumb](./breadcrumb.md) — la ruta sobre la columna de contenido junto a la que se acopla el panel.
