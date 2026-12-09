---
title: Pantalla de autenticación
icon: monitor
component:
  layer: layer3
  group: auth-identity
  order: 20
  vue: HkAuthScreen
---

# AuthScreen Pantalla de autenticación

`HkAuthScreen` es el envoltorio de nivel de página de todas las páginas de autenticación de Celestia: inicio de sesión, registro, autorización OAuth. Son tres filas flex apiladas: una franja de cabecera, un escenario que contiene la tarjeta de autenticación y un pie que lleva las líneas de cumplimiento. El escenario es la única fila flexible, así que el centrado vertical es estructural: crezcan lo que crezcan la cabecera y el pie, la tarjeta se sitúa en el centro de lo que queda.

- Recurra a él cuando la superficie sea una página entera en lugar de un panel: reclama `min-height: 100dvh` y posee la geometría de cabecera y pie que una tarjeta de formulario no debe poseer.
- El contrato de centrado es la razón de ser del envoltorio. Los hosts se habían desviado (una aplicación fijaba la tarjeta arriba con un margen `2rem auto 0`, otra derivaba una fórmula `calc(100dvh - footer - strip)` a partir de su propio cromo); la geometría común a toda la familia vive aquí en su lugar.
- El escenario nunca limita el ancho de sus hijos: la tarjeta lleva su propio límite (`--hk-auth-card-max-width`, véase [AuthCard](./auth-card.md)). Un envoltorio cuyo escenario estrechara a su hijo bifurcaría ese contrato.
- Este componente es **solo de Vue**. El crate de Rust no tiene espejo de `AuthScreen`, así que una página de inicio de sesión renderizada en Rust construye las tres filas por sí misma.

## Importación

```tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";
```

`HkAuthScreen` tiene dos props y tres slots, y todos ellos son opcionales: un `<HkAuthScreen />` vacío es un escenario centrado válido, sin cabecera ni pie.

## Las tres filas, y cuándo se renderiza una fila

Las filas se deciden de forma independiente:

- `div.hk-auth-screen-header` se renderiza **solo** cuando se ha dado un slot `header`. Es una franja simple a todo el ancho: la fila de marca, un selector de idioma, lo que el host ponga ahí.
- `main.hk-auth-screen-stage` se renderiza siempre. Es la fila central flexible (`flex: 1 1 auto`) con `align-items: center` y `justify-content: center`, más un relleno `var(--space-24, 1.5rem)`, y contiene el slot predeterminado.
- `div.hk-auth-screen-footer` se renderiza cuando **o bien** se ha dado un slot `footer` **o bien** `compliance` tiene entradas. Primero va el contenido del slot del pie, después el bloque de cumplimiento.

Esa última condición es la que merece conocerse: basta con las líneas de cumplimiento para producir un pie, y un slot de pie a solas también produce uno. Con ninguno de los dos no hay ningún elemento de pie: ni una franja vacía con relleno al final de la ventana.

```hikari tsx
import { HkAuthCard, HkAuthScreen } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard title="Sign in" subtitle="Continue to your workspace">
            <p>The stage centres whatever the card is.</p>
          </HkAuthCard>
        ),
      }}
    />
  </div>
);
```

El ejemplo encaja el envoltorio en una caja, porque la hoja reclama `min-height: 100dvh` en la raíz: en un escenario de documento el envoltorio ocuparía toda el área de vista previa en lugar de estar dentro de ella. El único consumidor en el árbol, [AuthHandoff](./auth-handoff.md), lo usa al revés —sin caja, como la página entera—, que es el uso previsto. `min-height` es la razón de que una instancia en caja siga funcionando: la raíz crece hasta el contenedor en lugar de escapar de él, así que un host que monte el envoltorio dentro de un panel delimitado obtiene un envoltorio exactamente tan alto como el panel, no una superposición del tamaño de la página.

## El pie de cumplimiento

`compliance` es una lista de entradas `{ title, url? }`: un número de registro ICP, un registro de seguridad pública, un nombre de sistema. Cada entrada se renderiza como una línea de texto atenuado de `0.75rem`, centrada, en su propia columna, así que un número de registro nunca se parte a mitad de secuencia.

Una entrada con `url` se renderiza como un `<a>` que se abre en una pestaña nueva con `rel="noopener noreferrer"`; una entrada sin `url` se renderiza como un `<span>`. Toda la lista es un `nav.hk-auth-screen-compliance`, y su nombre accesible viene de `complianceAriaLabel`: el referente queda sin etiqueta cuando la prop no está definida, lo cual es deliberado (un nav de enlaces de registro se describe a sí mismo) y es lo único que un host de lector de pantalla con su propia redacción localizada debería pasar.

Los despliegues obtienen los valores de su propia configuración; hikari renderiza lo que le dan y no valida nada.

```hikari tsx
import { HkAuthScreen, type HkAuthScreenComplianceEntry } from "@celestia-island/hikari";

const filings: HkAuthScreenComplianceEntry[] = [
  { title: "Example ICP filing 12345-1", url: "https://example.com/registry" },
  { title: "Example public-security filing 67890" },
];

export default () => (
  <div style={{ height: "300px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen complianceAriaLabel="Filings" compliance={filings}>
      <p>Stage content sits between the two strips.</p>
    </HkAuthScreen>
  </div>
);
```

## Componer una página de inicio de sesión

Una página de autenticación completa es el envoltorio más [AuthCard](./auth-card.md) en el escenario más el cromo que el host quiera en las franjas. El slot del pie es donde va un enlace de «¿necesitas una cuenta?» o un selector de idioma, por encima de los registros.

Dos consecuencias del modelo flex:

- la altura del escenario es «el resto», así que una tarjeta muy alta hace que la página se desplace en lugar de comprimir la tarjeta: no hay contenedor de desplazamiento propio del envoltorio;
- `100dvh` (no `100vh`) impide que el cromo del navegador móvil recorte el pie, así que el envoltorio sigue a la ventana visual mientras la barra de direcciones se colapsa.

```hikari tsx
import { HkAuthCard, HkAuthScreen, HkButton, HkInput } from "@celestia-island/hikari";

export default () => (
  <div style={{ height: "420px", overflow: "hidden", border: "1px solid var(--border-faint, #e5e5e5)", borderRadius: "8px" }}>
    <HkAuthScreen
      v-slots={{
        header: () => <div style={{ padding: "12px 16px", fontWeight: "700" }}>Celestia</div>,
        default: () => (
          <HkAuthCard
            title="Sign in"
            subtitle="Continue to your workspace"
            v-slots={{ footer: () => <a href="#register">Need an account?</a> }}
          >
            <div style={{ display: "grid", gap: "12px" }}>
              <HkInput label="Email" type="email" placeholder="you@example.com" />
              <HkButton variant="primary" block>Continue</HkButton>
            </div>
          </HkAuthCard>
        ),
        footer: () => <span style={{ opacity: "0.7" }}>Example deployment</span>,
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
| `compliance` | `Array as PropType<HkAuthScreenComplianceEntry[]>` | `() => []` | — |
| `complianceAriaLabel` | `String` | `undefined` | — |

<!-- api:end -->

## Accesibilidad

- El escenario es un elemento `<main>` real, así que una página cuyo envoltorio es la raíz obtiene un referente `main` gratis. Montar dos envoltorios en una página produce dos referentes `main`, que ninguna página debería tener: un envoltorio por documento.
- La franja de cabecera es un `<header>` y el pie un `<footer>`: en el nivel superior del documento esos se asignan a los referentes `banner` y `contentinfo`. Anidar el envoltorio dentro de un artículo o una sección los acota en su lugar, así que mantenga el envoltorio fuera de cualquier otra región de referente.
- El bloque de cumplimiento es un `nav` sin nombre salvo que se pase `complianceAriaLabel`. Una página con varios referentes `nav` (los registros más un menú de cabecera) debería nombrar este para que un salto de referente pueda distinguirlos.
- Los enlaces de registro son anclas corrientes que abren una pestaña nueva. Nada anuncia la pestaña nueva en el texto del enlace: el `rel="noopener noreferrer"` es un contrato de seguridad, no una pista. Si la redacción importa, póngala en `title` («abre el registro en una pestaña nueva»).
- Todo el pie se pinta con `color-mix(in srgb, rgb(var(--color-text)) 55%, transparent)`: tinta atenuada, no un token de tinta débil dedicado. En una página cuyo fondo es a su vez un lavado tintado, es el texto más discreto de la pantalla: compruebe el contraste si los registros son algo que un visitante deba leer.
- El envoltorio no añade gestión de foco ni manejo de teclado: el orden de foco es simplemente el orden de lectura de las tres filas, que es también el orden visual.

## Componentes relacionados

- [AuthCard](./auth-card.md) — la tarjeta que corresponde en el escenario.
- [AuthHandoff](./auth-handoff.md) — las pantallas de inicio de sesión sin formulario, que ya componen este envoltorio.
- [CornerText](./corner-text.md) — el mismo carril de texto discreto para una esquina de cabecera o pie de una página dentro de la aplicación.
