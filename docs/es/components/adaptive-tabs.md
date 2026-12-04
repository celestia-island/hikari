---
title: AdaptiveTabs Pestañas adaptables
icon: unfold-vertical
component:
  layer: layer2
  group: menus-tabs
  order: 90
  vue: HkAdaptiveTabs
---

# AdaptiveTabs Pestañas adaptables

`HkAdaptiveTabs` es una única lista de pestañas con dos renderizados. En una ventana ancha *es* una tira de pestañas: el grupo canónico de píldoras con un indicador deslizante, la navegación con teclas de flecha y los slots de icono por clave. Por debajo de 768px la misma lista colapsa a un disparador de estilo select que muestra el icono, la etiqueta y un caret de la pestaña activa, cuyo popup lista las opciones como filas, y en un teléfono ese popup se levanta como hoja inferior.

- El contrato del valor nunca cambia de forma: `modelValue` más `update:modelValue` gobiernan ambas formas, así que un enlace profundo `?tab=` o un valor atado a un almacén sigue funcionando a través del punto de ruptura.
- Recurra a él para el grupo de botones que el cromo de una página ancla al slot central de la cabecera o del pie, donde una tira de diez pestañas apretada en un teléfono gastaría mal el espacio. Una tira que deba seguir siendo tira, con su comportamiento de desplazamiento y sus acciones finales, es `HkTabs` misma; un campo desplegable simple es `HkSelect`.
- Compone, no reimplementa: la rama ancha es `HkTabs`, la rama estrecha es `HkButton` más `HkSelectPanel`, y este componente solo posee la rama y las filas de opción.

## Importación

```tsx
import { HkAdaptiveTabs } from "@celestia-island/hikari";
```

El componente se exporta como `HkAdaptiveTabs` y con el alias corto `HAdaptiveTabs`. Esta página es solo de Vue: no hay espejo en Rust, y la superficie de pestañas del crate es `SegmentedTabs`, que solo espeja la tira de escritorio `HkTabs`: no tiene punto de ruptura, ni disparador, ni hoja.

`tabs` es un array de `TabItem` (`{ key, label, icon?, badge?, disabled? }`, el mismo tipo que toma `HkTabs`). Las claves duplicadas se descartan (gana la primera) en lugar de renderizar filas duplicadas, y tanto `ariaLabel` como una insignia sin `label` accesible generan una advertencia de consola solo en desarrollo: las filas de la hoja y la tira comparten esas reglas.

Los ejemplos se escriben como export por defecto en bloque (`export default { setup() { return () => … } }`) porque guardan un `ref`; un ejemplo sin estado se escribe como función flecha. Cualquiera de las dos formas satisface el contrato de módulo del shell de documentación.

## Una lista, dos ramas

La rama es `useBreakpoint().isMobile`, es decir, el ancho de ventana por debajo de 768px, el mismo umbral que usa la familia de hojas de la biblioteca, así que la forma estrecha llega exactamente cuando llegarían las hojas. Nada del valor, los iconos ni las insignias difiere entre las ramas:

- la rama ancha renderiza `<HkTabs>` con `variant`, `block`, `renderPanels` y `ariaLabel` reenviados, y todos los slots reenviados a ella, incluidos los slots `icon-<key>` por clave;
- la rama estrecha renderiza un `HkButton` (fantasma, pequeño) que lleva el icono de la pestaña activa, su etiqueta y un caret `ChevronDown` que rota cuando el selector está abierto; el botón es `aria-haspopup="dialog"` con `aria-expanded` siguiendo el estado abierto;
- las filas de la rama estrecha son botones con `data-checked` en la opción actual y `disabled` en una pestaña deshabilitada; pulsar una cierra el selector y emite `update:modelValue` salvo que la pestaña esté deshabilitada o ya sea la actual.

`variant` es el modo de trabajo de la rama ancha: `pill` (el predeterminado, semántica de `tablist` / `tab` / `aria-selected`) o `segmented` (`radiogroup` / `radio` / `aria-checked`). La rama estrecha lo ignora: una tira colapsada es un único selector en cualquier caso.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "overview", label: "Overview", icon: iconByName("LayoutDashboard") },
  { key: "members", label: "Members", icon: iconByName("User") },
  { key: "billing", label: "Billing", icon: iconByName("CreditCard") },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("members");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Account section"
        />
      </div>
    );
  },
};
```

## Iconos e insignias viajan en ambas formas

El glifo de una pestaña viene del slot `icon-<key>` cuando se aporta uno, y si no de `TabItem.icon`: la misma precedencia en ambas ramas, así que una pestaña nunca pierde su icono al colapsar la lista. El slot con nombre gana sobre el vnode de la entrada, que es lo que permite a un host cambiar un glifo sin reconstruir el array.

Un `TabItem.badge` viaja en [CornerBadge](./corner-badge.md) en ambas ramas: junto a la etiqueta en la tira ancha, junto a la etiqueta de la fila en el selector. El componente aplica las reglas propias de la tira a las filas para que las dos formas no puedan desviarse: un recuento de cero sigue renderizándose (`showZero`: un recuento de pestañas es información de presencia, no ruido de notificación), el valor predeterminado del desplazamiento sigue a la colocación (las marcas laterales van a ras, las de esquina mantienen 4px de holgura), y una pestaña sin etiqueta no recibe insignia, porque una insignia ancla una etiqueta. Pase siempre `badge.label` (un nombre accesible como «3 active»), o la marca es decoración `aria-hidden` y el recuento no se anuncia en ninguna parte.

```hikari tsx
import { HkAdaptiveTabs, iconByName, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  {
    key: "inbox",
    label: "Inbox",
    icon: iconByName("MessageSquare"),
    badge: { count: 12, label: "12 unread" },
  },
  {
    key: "drafts",
    label: "Drafts",
    icon: iconByName("FileCode"),
    badge: { count: 0, label: "No drafts" },
  },
  { key: "sent", label: "Sent", icon: iconByName("Send") },
  { key: "archive", label: "Archive", icon: iconByName("FileArchive"), disabled: true },
];

const frame: CSSProperties = { width: "420px" };

export default {
  setup() {
    const tab = ref("inbox");

    return () => (
      <div style={frame}>
        <HkAdaptiveTabs
          modelValue={tab.value}
          onUpdate:modelValue={(value: string) => {
            tab.value = value;
          }}
          tabs={tabs}
          ariaLabel="Mailbox"
        />
      </div>
    );
  },
};
```

## Elegir una variante, y las props deliberadamente ausentes

`block` hace que la tira ancha llene su fila (la disposición de fila de formulario), `placement` decide dónde se abre el popup estrecho respecto al disparador: `bottom-start` por defecto (abrir hacia abajo), `bottom-center`, `bottom-end`, o el espejo `top-*` para un disparador fijado al final de la ventana, como un grupo de centro de pie. El popup voltea automáticamente cuando el lado elegido no puede alojarlo.

`renderPanels` vale `false` por defecto aquí, no el `true` de `HkTabs`: este componente renderiza disparadores, y los slots de panel pertenecen a la tira que envuelve.

```hikari tsx
import { HkAdaptiveTabs, type TabItem } from "@celestia-island/hikari";
import { ref, type CSSProperties } from "vue";

const tabs: TabItem[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

const column: CSSProperties = { display: "grid", gap: "16px", width: "420px" };
const caption: CSSProperties = { margin: "0", font: "inherit", color: "#5b6472" };
const footer: CSSProperties = {
  position: "relative",
  height: "160px",
  padding: "8px",
  border: "1px dashed #c3cad4",
  borderRadius: "8px",
};

export default {
  setup() {
    const range = ref("week");

    return () => (
      <div style={column}>
        <HkAdaptiveTabs
          modelValue={range.value}
          onUpdate:modelValue={(value: string) => {
            range.value = value;
          }}
          tabs={tabs}
          variant="segmented"
          block
          ariaLabel="Range"
        />
        <p style={caption}>Current range: {range.value}</p>
        <div style={footer}>
          <HkAdaptiveTabs
            modelValue={range.value}
            onUpdate:modelValue={(value: string) => {
              range.value = value;
            }}
            tabs={tabs}
            placement="top-center"
            ariaLabel="Range, from the footer"
          />
        </div>
      </div>
    );
  },
};
```

## Por debajo del punto de ruptura

La rama estrecha es el propósito del componente, y un fotograma fijo en una ventana de escritorio no puede mostrarla: la rama se lee de `window.innerWidth`, así que la forma solo cambia cuando la ventana es realmente estrecha. Reduzca por debajo de 768px y la tira colapsa al disparador; púlselo y la lista de opciones se abre como hoja.

Dos detalles hacen seguro el cambio. Cruzar el punto de ruptura en cualquier dirección **reinicia la marca de abierto**, porque la rama que se va no debe dejar una hoja abierta sobre una tira. Y las claves de pestaña, los iconos y las insignias son los mismos datos en ambas ramas, así que un valor enlazado sigue siendo el mismo valor a cualquier ancho.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | — | ✓ |
| `tabs` | `Array as PropType<TabItem[]>` | — | ✓ |
| `variant` | <code>String as PropType&lt;"pill" &#124; "segmented"&gt;</code> | `"pill"` | — |
| `block` | `Boolean` | `false` | — |
| `renderPanels` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `placement` | `String as PropType<SelectPanelPlacement>` | `"bottom-start"` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accesibilidad

- `ariaLabel` nombra las tres superficies de la rama estrecha a la vez: el botón disparador, el título de cabecera de la hoja, y (a través de ellos) el nombre anunciado del popup.
- La rama ancha conserva la semántica de `HkTabs`: `role="tablist"` con `role="tab"` y `aria-selected` en modo `pill`, `radiogroup` / `radio` / `aria-checked` en modo `segmented`.
- El disparador estrecho es un botón con `aria-haspopup="dialog"` y un `aria-expanded` vivo, así que el estado abierto se anuncia en ambos anchos.
- Las filas estrechas son botones, no elementos `role="option"`: la actual lleva `data-checked` (un gancho de clase), no un atributo de estado, que es por lo que el disparador y el título de la hoja llevan el nombre y las filas son botones de menú normales.
- Una insignia sin `label` es `aria-hidden`, y se dispara una advertencia de desarrollo: el recuento existiría visualmente y no se anunciaría en ninguna parte.
- Las claves duplicadas se descartan en silencio en producción (una advertencia de desarrollo las nombra); descartar es más seguro que renderizar filas ambiguas.

## Componentes relacionados

- [CornerBadge](./corner-badge.md) — la marca de recuento que monta un `TabItem.badge` en ambas formas.
- [NavSidebar](./nav-sidebar.md) — la banda de navegación ya hecha, cuando el conmutador selecciona una página en lugar de una pestaña.
- [NavItem](./nav-item.md) — la fila de navegación única, cuando el conmutador es un destino de barra lateral.
- `HkTabs` — la tira que este componente envuelve en ventanas anchas, con las opciones de desplazamiento y decoración que deliberadamente descarta.
- `HkSelect` — el campo desplegable simple, cuando no hay ninguna tira de pestañas que colapsar.
