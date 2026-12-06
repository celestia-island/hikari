---
title: Texto de esquina
icon: pilcrow-left
component:
  layer: layer3
  group: window-desktop
  order: 40
  vue: HkCornerText
---

# CornerText Texto de esquina

`HkCornerText` es un carril de texto para una esquina de una banda de cabecera o pie: un flujo en línea de entradas que se alinea a la esquina, ajusta entre entradas en lugar de dentro de ellas, y se lee como tinta discreta de cromo por defecto. Existe porque los carriles de texto de la banda se habían desviado hacia envoltorios flex por aplicación que apretaban líneas de cumplimiento enteras a una sola fila `nowrap` o recortaban una segunda fila fuera de una banda de altura fija.

- Recurra a él siempre que el cromo lleve texto que deba sobrevivir a una ventana estrecha: números de registro, una cadena de versión, un nombre de sistema, un chip de estado que viaja en el mismo carril.
- Una instancia es **un carril para una esquina**. Apilar dos instancias en una columna da a una esquina dos filas (identidad encima de registros), cada una conservando la alineación de la esquina.
- El carril es solo contenido: no dibuja fondo, borde ni relleno propios, así que no es una insignia (véase [Badge](./badge.md)) ni una píldora de estado.

Este componente es **solo de Vue**: el crate de Rust no tiene espejo de `CornerText`.

## Importación

```tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
```

Toda prop es opcional: `align` es `"start"`, `items` es `[]`, `as` es `"div"`, `muted` es `true`, y `ariaLabel` está sin definir. El mismo carril puede construirse de dos formas —una lista estructurada `items`, o el slot predeterminado con hijos en línea arbitrarios— y las dos se combinan, con `items` primero.

## Alineación y ajuste

`align` es `"start" | "center" | "end"` y cubre las seis esquinas de una cabecera o pie (izquierda, centro y derecha en cualquiera de las dos bandas). Gobierna **tanto** la justificación flex como la alineación de texto de las filas ajustadas, así que un carril de esquina derecha cuyas entradas se desbordan a una segunda fila sigue pegado al borde derecho: el síntoma que el componente se escribió para arreglar.

Cada entrada es un átomo con `white-space: nowrap`. El carril ajusta **entre** átomos y nunca dentro de uno, así que un número de registro nunca puede partirse a mitad de secuencia; el recuento de entradas y el ancho disponible deciden cuántas filas toma el carril. El hueco de fila y el de columna son distintos (`2px` y `var(--space-8, 0.5rem)`), y el carril es `max-width: 100%` con `min-width: 0`, así que encaja en su esquina en lugar de forzar la banda a ensancharse.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "psb", text: "Example public-security 67890" },
  { key: "system", text: "Celestia console" },
];
const band: CSSProperties = { display: "grid", gap: "8px", width: "280px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={band}>
    <HkCornerText align="start" items={filings} />
    <HkCornerText align="center" items={filings.slice(0, 2)} />
    <HkCornerText align="end" items={filings.slice(2)} />
  </div>
);
```

Las tres instancias comparten una banda deliberadamente estrecha de `280px`: ese es el propósito del componente: el primer carril fluye a dos o tres filas, cada una empezando aún en el borde izquierdo, mientras las filas del carril `end` se quedan a ras de la derecha.

## Entradas, enlaces y el caso vacío

Una entrada es `{ key, text, href? }`. Con `href` se renderiza como `a.hk-corner-text-entry[data-link="true"]`, abriéndose en una pestaña nueva con `rel="noopener noreferrer"`: el mismo contrato que siguen los registros de cumplimiento en otros lugares de la biblioteca. Sin `href` es un `span` simple.

`key` es la clave de lista y no se renderiza. Dos entradas pueden compartir un `text` siempre que sus claves difieran.

El carril **no pinta nada cuando no tiene nada que pintar**. La prueba es sobre los nodos renderizados, no sobre la existencia del slot: una lista `items` de cero entradas más un slot que devuelve `[]`, `null`, `false`, `""` o una cadena de solo espacios no produce ningún elemento, así que una esquina no conserva una caja invisible con márgenes flex. Los números siempre cuentan como contenido (`0` es real), y cualquier elemento o componente cuenta aunque no renderice nada visible.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const links: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
  { key: "plain", text: "Example filing 67890" },
];
const cell: CSSProperties = { display: "grid", gap: "8px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <div style={cell}>
      <HkCornerText align="start" items={links} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]} v-slots={{ default: () => "" }} />
    </div>
    <div style={cell}>
      <HkCornerText align="start" items={[]}>
        <span>Slot content keeps the lane alive</span>
      </HkCornerText>
    </div>
  </div>
);
```

La celda central está vacía a propósito: al carril se le dio un slot, y el slot no pintó nada, así que no existe ninguna caja. La celda inferior muestra el otro lado de la misma prueba.

## Tinta, referentes y la etiqueta `nav`

Por defecto el carril está atenuado —`data-muted="true"` y `opacity: 0.6`—, así que el texto de cromo se mantiene más discreto que el texto de página. `muted={false}` quita el atributo y restablece la tinta plena para una esquina que deba llevar énfasis.

`as="nav"` renderiza el carril como un `<nav>` en lugar de un `<div>`, que es la forma para un grupo de enlaces de cumplimiento. El nombre accesible se toma de `ariaLabel`, pero **solo cuando `as` es `"nav"`**: en un `div` la prop se ignora, y en un `nav` sin ella el referente queda sin etiqueta. `as` no acepta nada más que `"div"` y `"nav"`.

```hikari tsx
import { HkCornerText, type HkCornerTextEntry } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const filings: HkCornerTextEntry[] = [
  { key: "icp", text: "Example ICP 12345-1", href: "https://example.com/registry" },
];
const corner: CSSProperties = { display: "grid", gap: "4px", justifyItems: "end", width: "260px", padding: "8px", border: "1px dashed #ccc" };

export default () => (
  <div style={corner}>
    <HkCornerText align="end" items={[{ key: "build", text: "build 2026.12.04" }]} />
    <HkCornerText align="end" as="nav" ariaLabel="Filings" items={filings} />
    <HkCornerText align="end" muted={false} items={[{ key: "warn", text: "Read-only mode" }]} />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `align` | <code>String as PropType&lt;"start" &#124; "center" &#124; "end"&gt;</code> | `"start"` | — |
| `items` | `Array as PropType<HkCornerTextEntry[]>` | `() => []` | — |
| `as` | <code>String as PropType&lt;"div" &#124; "nav"&gt;</code> | `"div"` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `muted` | `Boolean` | `true` | — |

<!-- api:end -->

## Accesibilidad

- Las entradas del carril son texto en línea y anclas. La regla del átomo `nowrap` hace que una entrada se anuncie como una cadena ininterrumpida, que es exactamente lo que quiere un número de registro.
- `ariaLabel` solo llega al DOM cuando `as="nav"`. Un carril `div` no tiene nombre ni rol: eso es correcto para texto de cromo decorativo, y es también por lo que un carril de enlaces debería ser un `nav` con etiqueta para poder saltarlo o saltar a él.
- Las entradas de enlace son anclas corrientes: alcanzables con teclado en orden, con estilo de foco visible de la hoja (`underline`), y abren una pestaña nueva sin anunciarlo. Ponga la pista de «pestaña nueva» en el texto de la entrada si importa.
- `muted` es una `opacity: 0.6` en el carril, no un color: sobre un fondo claro eso reduce a la mitad el contraste efectivo. Compruébelo antes de usar el valor predeterminado atenuado para algo que un visitante deba leer.
- La prueba de carril vacío hace que el carril desaparezca por completo del árbol de accesibilidad cuando no tiene nada que pintar, así que una esquina nunca deja una caja anónima y sin nombre en el orden de lectura.
- Los carriles apilados son elementos separados en el orden de lectura (identidad primero, después registros): el orden es el del DOM, y no hay ningún rol de grupo que los una.

## Componentes relacionados

- [Badge](./badge.md) — un recuento o una marca de estado, cuando el texto de esquina necesita una caja.
- [CopyBadge](./copy-badge.md) — un valor que el usuario debe copiar en lugar de solo leer.
- [AuthScreen](./auth-screen.md) — el envoltorio de página cuyo pie lleva su propia línea de cumplimiento.
