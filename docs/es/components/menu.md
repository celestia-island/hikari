---
title: Menú
icon: menu
component:
  layer: layer2
  group: menus-tabs
  order: 30
  vue: HkMenu
---

# Menu Menú

`HkMenu` es el menú en cascada de la biblioteca: dele una entrada por acción (y `children` en las que ramifican) y renderiza un menú —una ventana emergente anclada en escritorio, una pila de hojas inferiores en móvil— un nivel a la vez, con los niveles profundos anclados a la fila que los abrió. La presentación no es de este componente: cada nivel se renderiza mediante `HkSelectPanel`, la misma superficie desplegable que usan los selects de la biblioteca, así que el cierre por clic exterior, Escape, la pila z de popups y la entrada de guarda de volver por nivel son compartidos en lugar de reimplementados.

- Su otra variante, `variant="sidebar"`, no es un popup en absoluto: es una lista de navegación vertical en línea con grupos plegables, para un cajón o un riel de ajustes que no tiene nada que abrir.
- Las filas las dibuja este componente; la gramática de fila única pertenece a [MenuActionItem](./menu-action-item.md) (una fila de acción), [MenuIdentityItem](./menu-identity-item.md) (una fila de cabecera de persona / espacio de trabajo) y [MenuSection](./menu-section.md) (una tirada con leyenda), y el contenedor simple donde viven esas filas es [MenuPanel](./menu-panel.md).
- El `Menu` del crate de Rust comparte el nombre de esta página y es un componente distinto: véase [Menu (Rust)](./menu-rust.md).

## Importación

```tsx
import { HkMenu, type HkMenuItem } from "@celestia-island/hikari";
```

`HkMenu` es solo de Vue: el crate de Rust no tiene espejo (su `Menu` es un componente nativo del crate de Rust, el original anterior al espejo). El tipo público `HkMenuItem` se exporta junto al componente.

## Elementos, cascada y la fila activa

Un elemento es `{ key, label, icon?, iconNoScale?, flag?, checked?, disabled?, danger?, badge?, children? }`. `icon` es un **componente**, no un nombre (pase el glifo importado, por ejemplo `Settings`), dibujado a 16px en la celda de icono de la fila; `iconNoScale` marca un glifo cuyo tamaño lleva significado (un punto de estado) para que el volteo a riel de la barra lateral lo traslade sin interpolarlo. `badge` es una píldora de recuento alineada a la derecha y solo la variante de barra lateral la renderiza. Un elemento con `children` no vacío es una rama, no una acción.

`open` es obligatoria y controlada: el menú renderiza el árbol de paneles mientras es verdadera y se queda montado una ventana de salida (320ms) tras pasar a falso, para que los paneles puedan animar el cierre. Un cierre —un clic exterior, Escape, la selección de una hoja— emite `update:open` con `false`; el host vuelve a escribir el valor. Una pulsación de hoja también emite `select` con la clave del elemento y el elemento mismo.

`checked` incorpora un nivel a la columna de verificación inicial: `checked: true` dibuja la marca, un elemento `false` dibuja un marcador de posición vacío para que las etiquetas sigan alineadas, y `"auto"` reserva la columna solo cuando algún elemento de ese nivel define `checked` en absoluto. Un menú de acciones simple no muestra por lo tanto ninguna columna de verificación.

`activeKey` (variante de barra lateral) marca la fila actual; los grupos que la contienen se abren solos al montar, así que una barra lateral nueva muestra dónde está.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Check, Globe, Settings, Trash2 } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };
const open = ref(true);
const items = [
  { key: "theme", label: "Theme", icon: Settings },
  {
    key: "language",
    label: "Language",
    icon: Globe,
    children: [
      { key: "en", label: "English", checked: true },
      { key: "zh", label: "简体中文", checked: false },
    ],
  },
  { key: "delete", label: "Delete workspace", icon: Trash2, danger: true },
];

export default () => (
  <div style={frame}>
    <HkMenu
      variant="sidebar"
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Workspace"
      activeKey="theme"
      items={items}
    />
  </div>
);
```

La variante de barra lateral es la parte de `HkMenu` que se renderiza sin superficie anclada, así que es lo que muestra la vista previa. Un elemento con `checked` definido renderiza la celda de verificación (el glifo `Check` de arriba es la misma marca); ambos valores de `checked` dibujan la columna.

## Anclaje, colocación y el tope del panel

La variante de popup nunca se renderiza en línea: `HkMenu` renderiza `HkSelectPanel`s, y cada uno se teletransporta al cuerpo del documento. Eso tiene tres consecuencias:

- **el host debe aportar un ancla.** `anchorRef` es un objeto `{ getBoundingClientRect(), contains() }`: los elementos reales valen, y también un ancla sintética. Con `null` el panel no tiene lado colocado del que colgar y solo se fija en la ventana, así que pase un ancla siempre que el menú cuelgue de un disparador.
- `placement` elige el lado base (`bottom-start` por defecto, más los otros lados `*-start`) y `offset` el hueco (6px por defecto); `autoFlip` (predeterminado `true`) mueve un panel cuyo lado colocado no puede alojarlo al lado vertical opuesto, y `matchAnchorWidth` hace que la ventana emergente tome el ancho del ancla.
- `maxHeight` limita **las ventanas emergentes de escritorio de todos los niveles** (una longitud CSS como `min(18rem, 45dvh)`); las hojas móviles lo ignoran porque una hoja abraza su contenido hasta el techo de la familia del 80% de la ventana. `aboveChrome` teletransporta los paneles a la raíz superior para que un menú cuyo disparador vive en la banda de título de una ventana se pinte por encima de la banda en lugar de por debajo.

Como la ventana emergente se teletransporta, un ejemplo de la variante de popup **no muestra nada en su propia caja**: la tarjeta captura su propio subárbol, y los paneles no están en él; en el sitio de documentación se pintan sobre la página en su lugar. Los ejemplos de esta página se quedan en la variante de barra lateral, que se renderiza en línea, y ejercitan el mismo modelo de elementos.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { Cog, Palette, User } from "lucide-vue-next";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "240px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        defaultExpandGroups
        collapsed={false}
        items={[
          { key: "account", label: "Account", icon: User },
          {
            key: "prefs",
            label: "Preferences",
            icon: Palette,
            children: [
              { key: "appearance", label: "Appearance", icon: Cog },
              { key: "shortcuts", label: "Keyboard shortcuts", badge: "12" },
            ],
          },
          { key: "disabled", label: "Not available yet", disabled: true },
        ]}
        activeKey="account"
        onSelect={(key: string) => { void key; }}
      />
    </div>
  );
};
```

`defaultExpandGroups` convierte el acordeón en una tabla de contenidos: cada grupo empieza abierto y solo un plegado del usuario cierra uno. `collapsed` pasa la barra lateral a su modo de riel de iconos: las filas pasan a botones de icono centrados cuya etiqueta vive en una información sobre herramientas, los badges se degradan a un punto de esquina, y una cabecera de grupo pasa a una fila de cursor que sigue abriendo recursivamente sus hijos. Una hoja sin icono recurre al primer carácter de su etiqueta, así que ningún destino desaparece tras un glifo ausente.

## Slots: cabecera, cabecera fijada y before-item

El nivel raíz toma tres slots.

- `header` es una banda desplazable **sobre** las filas, dentro de la región de desplazamiento del panel: el sitio para una etiqueta de sección o una tarjeta de identidad.
- `pinnedHeader` es cromo que no debe desplazarse: reenvíe aquí un campo de búsqueda de filtro vivo y la lista se desplazará bajo él en lugar de llevárselo.
- `before-item` tiene alcance (`{ key }`) y se llama justo antes de **cada fila raíz**; sus nodos se empalman como predecesores inmediatos de esa fila, sin envoltorio ni divisor, así que el host aporta el marcado de la fila. Existe para la fila puntual que debe situarse directamente sobre otra: una acción de cuenta sobre «Log out». Es inerte en los niveles de cascada, en las subhojas móviles y cuando un slot predeterminado reemplaza al modelo de elementos.

Los niveles de cascada y las subhojas móviles no llevan ni `header` ni `pinnedHeader`.

```hikari tsx
import { HkMenu } from "@celestia-island/hikari";
import { LogOut, Settings, Wallet } from "lucide-vue-next";
import { h, ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "260px" };

export default () => {
  const open = ref(false);
  return (
    <div style={frame}>
      <HkMenu
        variant="sidebar"
        open={open.value}
        title="Account"
        activeKey="billing"
        items={[
          { key: "settings", label: "Settings", icon: Settings },
          { key: "billing", label: "Billing", icon: Wallet },
          { key: "logout", label: "Log out", icon: LogOut, danger: true },
        ]}
      >
        {{
          header: () => h("p", { style: { margin: "0", fontSize: "12px" } }, "Rendered above the rows."),
        }}
      </HkMenu>
    </div>
  );
};
```

La variante de barra lateral lee el mismo slot `header` —su propia banda sobre las filas, con la misma clase de envoltorio—, así que un menú de cuenta mantiene una sola gramática ya aparezca en escritorio o se siente en un cajón. **`pinnedHeader` y `before-item` pertenecen solo al nivel raíz de la variante de popup**; la barra lateral los ignora.

## Comportamiento que te da la maquinaria del panel

Varios comportamientos se siguen de renderizar mediante `HkSelectPanel` en lugar de cualquier cosa que `HkMenu` haga él mismo:

- **Cascada de escritorio.** Una pulsación de rama abre (o cambia a) un panel anidado anclado a esa fila: a su derecha, volteando a la izquierda cuando la ventana se queda sin sitio. Pasar por encima de una rama hermana cambia el submenú abierto a ella; pasar por encima de una fila de un nivel colapsa todo lo más profundo. Las pulsaciones de hoja emiten `select` y cierran el menú.
- **Hojas móviles.** Por debajo del punto de ruptura de 768px de toda la biblioteca, cada nivel, la raíz incluida, se acopla como su propia hoja inferior con un telón, una agarradera y el título del panel. Cada nivel posee una entrada de historial de guarda de volver, así que el gesto de volver del sistema cierra exactamente un nivel.
- **Los clics exteriores se atribuyen por profundidad.** Un escucha en fase de captura registra el nivel de menú más profundo en el que aterrizó un clic, y la propia petición de cierre de un panel se ignora mientras el clic pertenezca claramente a un panel más profundo: los paneles son hermanos teletransportados, no DOM anidado, así que los superficiales se desmontarían de otro modo bajo el profundo.
- **Una pulsación de hoja cancela el rebobinado de la guarda de volver** antes de cerrar, porque una navegación asíncrona no debe rebotar por el `history.go(-n)` diferido.

`mobileBreakpoint` se conserva por compatibilidad de API y ya no decide nada: la superficie de panel compartida posee esa decisión. `title` nombra la cabecera de la hoja y el nombre accesible de la ventana emergente; `collapsed`, `defaultExpandGroups` y `activeKey` son solo de barra lateral.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `variant` | <code>String as PropType&lt;"popup" &#124; "sidebar"&gt;</code> | `"popup"` | — |
| `activeKey` | `String` | `undefined` | — |
| `title` | `String` | `""` | — |
| `items` | `Array as PropType<HkMenuItem[]>` | — | ✓ |
| `open` | `Boolean` | — | ✓ |
| `anchorRef` | <code>Object as PropType&lt;PanelAnchor &#124; null&gt;</code> | `null` | — |
| `placement` | <code>String as PropType&lt; "bottom-start" &#124; "bottom-end" &#124; "top-start" &#124; "top-end" &#124; "right-start" &#124; "left-start" &gt;</code> | `"bottom-start"` | — |
| `mobileBreakpoint` | `Number` | `768` | — |
| `branchMode` | <code>String as PropType&lt;"fold" &#124; "cascade"&gt;</code> | `"fold"` | — |
| `offset` | `Number` | `6` | — |
| `selectMode` | <code>[String, Boolean] as PropType&lt;"auto" &#124; boolean&gt;</code> | `"auto"` | — |
| `matchAnchorWidth` | `Boolean` | `false` | — |
| `maxHeight` | `String` | `undefined` | — |
| `autoFlip` | `Boolean` | `true` | — |
| `defaultExpandGroups` | `Boolean` | `false` | — |
| `collapsed` | `Boolean` | `false` | — |
| `aboveChrome` | `Boolean` | `false` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:open` | — |
| `select` | — |

<!-- api:end -->

## Accesibilidad

- Los niveles de la variante de popup son `HkSelectPanel`s: la raíz toma `title` como nombre accesible, un nivel de cascada toma el nombre de la fila de rama que lo abrió, y una hoja móvil toma la etiqueta de la fila como cabecera. Sin `title` la ventana emergente de escritorio queda sin nombre.
- `HkMenu` renderiza sus filas como botones simples (`button.hk-menu-row`) dentro de ese panel, no como una estructura `role="menu"` / `role="menuitem"`. El panel aporta la semántica de contenedor (un diálogo en las hojas móviles, con el título como nombre) pero ninguna navegación con teclas de flecha de menú, así que no prometa comportamiento de tecla Menú: las filas se alcanzan con Tab.
- La variante de barra lateral es un `<nav>` nombrado por `title` (recurriendo al literal «menu»). Sus filas son botones, y sus conmutadores de grupo son botones que llevan `aria-expanded` y `aria-haspopup="true"`: el estado abierto/cerrado se anuncia, y el plegado es una transición de altura que respeta el movimiento reducido y el interruptor global de animaciones.
- En modo riel cada fila toma su etiqueta (más el recuento del badge) como `aria-label` mediante una información sobre herramientas, y la fila activa lleva además `aria-current="page"`, así que una columna solo de iconos sigue siendo legible.
- `checked` en una fila de barra lateral dibuja una celda de verificación que es `aria-hidden`; el estado no se dice en el nombre accesible de la fila, así que empareje una marca visual con texto en la etiqueta cuando el estado importe.
- Una fila `disabled` es un botón deshabilitado de forma nativa; `danger` es solo color, así que una fila destructiva necesita una redacción que lo diga.

## Componentes relacionados

- [Menu (Rust)](./menu-rust.md) — el `Menu` / `MenuItem` / `SubMenu` de Rust: mismo nombre, un componente distinto y no espejado.
- [MenuPanel](./menu-panel.md) — el contenedor de menú simple que incluyen ambos lenguajes, para un menú que siempre está abierto.
- [MenuActionItem](./menu-action-item.md), [MenuIdentityItem](./menu-identity-item.md), [MenuSection](./menu-section.md) — las filas y la tirada con leyenda con las que se construye la gramática de este menú.
- [NavSidebar](./nav-sidebar.md) y [NavItem](./nav-item.md) — la banda y la fila de navegación, cuando la lista son rutas en lugar de acciones.
