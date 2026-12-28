# Descripción general

El runtime de hikari trae un pequeño conjunto de contextos compartidos: singletons a nivel de
módulo, almacénes provide/inject, ganchos de instalación a nivel de documento y los registros
que los alojan. Son el estado que una superficie comparte con otras superficies en lugar de
pasarlo de prop en prop o suscribirse a una copia privada. Esta sección es el mapa de esos
contextos; cada otra página de ella posee un contexto de principio a fin.

## Las cuatro formas

Un contexto es una de cuatro formas, y la forma decide quién puede poseerlo:

- **Contextos provide/inject** — una `InjectionKey` provista por un componente en su setup y
  leída por descendientes a través de un gancho `use*`. El ámbito de desplazamiento, la
  ventana de desplazamiento, el registrar de progreso de desplazamiento, la barra de acciones,
  el estado de grupos de menú, el menú contextual y las dos sondas de conexión viven aquí. Dos
  shells independientes en una misma página nunca comparten uno de estos.
- **Ganchos de instalación** — una entrada puntual de documento o de la aplicación que devuelve
  un desactivador: los puentes de tooltip y de indicación táctil, el respaldo de imágenes, el
  resaltado de toque, las redes de seguridad de historial y navegación, la navegación suave, el
  informe de errores y el pestillo de reduced-motion. Corrigen u observan la página una vez, e
  instalar dos veces es inofensivo.
- **Singletons reactivos a nivel de módulo** — un almacén de toda la página que cada
  consumidor alcanza a través de una función exportada, sin proveedor: i18n, tema, fuentes, el
  hub del portapapeles, el coordinador de hiperenlaces, la familia de toasts, los planificadores
  y el ciclo de vida de la página.
- **Registros y tablas compartidas por el host** — los Maps a nivel de módulo y el registro del
  runtime que lista los propios contextos: grupos de tokens del tema, decoración y presets de
  shader, fuentes de superficie del fondo de pantalla, paquetes de iconos, transportes de
  mensajería, y el contexto de contextos (`reportHkRuntime` y sus lectores).

## El registro del runtime: el contexto de contextos

Cada contexto a nivel de módulo se reporta a un mismo registro la primera vez que se instala,
se usa o se importa: un id, un kind (`context`, `hook`, `bus` o `plugin`), una descripción,
marcas de tiempo de registro y pulso, una instantánea viva `read()` y una faceta opcional
`write()`. Las API de registro de los subsistemas no cambiaron —el reporte es un efecto
colateral interno—, así que el registro responde desde un solo lugar qué contextos están vivos y
qué contienen.

`useHkRegistry()` devuelve una lista reactiva `entries` junto a los ayudantes de más bajo
nivel: `listHkRuntime()` (clones de estado simples), `getHkRuntimeEntry(id)`,
`readHkRuntime(id)` (el estado vivo de otro subsistema sin importarlo),
`writeHkRuntime(id, op)` (dirigirlo al estilo de un plugin), `hkRuntimeSnapshot()` (un volcado
completo seguro para JSON) y `reportHkRuntime(id, report)` para el propio contexto. El ejemplo
de abajo llama a `useToast()` para que el registro perezoso del toast exista antes de leer, y
luego lista lo que el registro guarda en esta página en ejecución.

```hikari tsx
import { computed } from "vue";
import { useHkRegistry, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    // The registry reports lazily: this call registers the toast context.
    useToast();
    const { entries } = useHkRegistry();
    const rows = computed(() =>
      entries.value.map((entry) => ({
        id: entry.id,
        kind: entry.kind,
        status: entry.status,
        pulses: entry.pulses,
      })),
    );
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Registered contexts: ${rows.value.length}`}</p>
        <table>
          <thead>
            <tr>
              <th>id</th>
              <th>kind</th>
              <th>status</th>
              <th>pulses</th>
            </tr>
          </thead>
          <tbody>
            {rows.value.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.kind}</td>
                <td>{row.status}</td>
                <td>{row.pulses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
};
```

La tabla es el registro vivo, no una muestra fija: los contextos que el shell de documentación
ya instaló aparecen con sus ids reales y sus recuentos de pulsos, y cualquier otra demostración
de esta sección que registre un subsistema añade una fila aquí.

## Un ejemplo provide/inject: el estado de grupos de menú

El pliegue de grupos de la barra lateral es el contexto provide/inject más pequeño.
`HkFaceShell` llama a `provideMenuGroupState()` incondicionalmente; `HkSidebar` lo inyecta y
provee uno propio cuando queda fuera de un shell; `HkMenu` lo lee y conserva el pliegue de un
grupo a través de los remontajes del fundido del raíl. Un host que posee el slot de la barra
lateral y escribe su propio contenido arranca la cadena en su propio nivel de setup, porque el
padre del contenido de un slot es el host y no el shell. `useMenuGroupState()` devuelve `null`
cuando no hay almacén encima.

El ejemplo provee el almacén desde el setup de un componente y lo lee desde un hijo; los
botones registran la voluntad del usuario en ese almacén compartido, el mismo pliegue que
`HkMenu` conserva a través de un volteo del raíl de la barra lateral.

```hikari tsx
import { defineComponent } from "vue";
import { provideMenuGroupState, useMenuGroupState } from "@celestia-island/hikari";

const GroupReader = defineComponent({
  name: "GroupReader",
  setup() {
    const store = useMenuGroupState();
    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`members = ${String(store ? store.get("members") : "no store above")}`}</p>
        <button type="button" onClick={() => { store?.set("members", true); }}>Open the group</button>
        <button type="button" onClick={() => { store?.set("members", false); }}>Close the group</button>
      </div>
    );
  },
});

export default defineComponent({
  name: "MenuGroupDemo",
  setup() {
    provideMenuGroupState();
    return () => <GroupReader />;
  },
});
```

El lector arranca en `members = undefined`, que significa intacto: el pliegue está ausente
hasta que uno de los botones lo escribe, y el almacén es un solo objeto para cada generación
que monta un volteo del raíl.

## El índice

Cada contexto tiene exactamente una página propietaria. La tabla asigna el contexto a esa
página; las filas que apuntan fuera de esta sección son los contextos cuya gramática ya tiene
un hogar en otro sitio y no se copia aquí.

| Contexto | Página propietaria |
| --- | --- |
| Ámbito de desplazamiento, árbitro y ventanas de desplazamiento | [Desplazamiento: un ámbito, un árbitro](./scroll.md) |
| Hub del portapapeles y contratos de copia | [El portapapeles: un solo contexto para la familia](./clipboard.md) |
| Navegación suave para hosts MPA | [Navegación suave: un único contexto de router para la familia](./soft-navigation.md) |
| Singleton de i18n y catálogo de locales | [i18n: el contexto de locale](./i18n.md) |
| Tema, fuentes, fondo de pantalla y los registros del tema | [Tema: el contexto del documento y sus fuentes](./theme.md) |
| Familia de toasts, superposiciones, gestor de popups y mensajería | [Toasts y superposiciones: los contextos de retroalimentación](./toast-and-overlays.md) |
| Buses de fotogramas, cron e intervalo más el ciclo de vida de la página | [Bus de fotogramas y bus de temporizadores: los planificadores compartidos](./frame-bus.md) |
| Coordinador de hiperenlaces | [Hiperenlaces: un coordinador para la familia](./hyperlink.md) |
| Barra de acciones (provide/inject) | [Cromo de página: la gramática de la barra de acciones](../design/page-chrome.md) y `useActionBar.ts` |
| Diseño del diario de notificaciones | [Centro de notificaciones: la gramática del descarte](../design/notification-center.md) |
| `ThemeProvider` y `ThemeContext` de Rust | [Sistema de Temas](../system/theme.md) |
| Reglas de tokens de fuente | [Font Stacks](../guides/fonts.md) |
| i18n de Rust y la guía de `use_i18n()` | [I18n](../guides/i18n.md) |
| Biblioteca de animación y presets | [Sistema de animación](../guides/01-animation-system.md) y [Sistema de Animación](../system/animation.md) |
| Contratos por componente | Las páginas de componentes enlazadas desde la lista de consumidores de cada página de contexto |

## Orden de arranque y lista de comprobación del host

Un host enciende los contextos compartidos en un orden fijo; los detalles viven en cada
página, y esta es la lista de comprobación resumida:

- `initTheme()` y `initFontContext()` antes del primer pintado; `initWallpaper(...)` cuando el
  host quiere el fondo de pantalla.
- `setLocale(...)` y `mergeMessages(...)` para el idioma del host y sus propios espacios de
  nombres.
- Los puentes de documento —`installHkTooltipBridge`, `installHkTouchHintBridge`,
  `installHkImageFallback`, `installHkTapHighlight`— una vez por documento, antes del primer
  render capaz de mostrar un título o una imagen.
- `useReducedMotion()` una vez al arrancar; es un pestillo, no un gancho por componente.
- `installSoftNavigation(host, options)` una vez por página MPA, con las redes de seguridad de
  historial y navegación y `createAuthGuard` donde exista un router.
- Monte los hosts de retroalimentación una vez a nivel de shell: `<HToast />`,
  `<HBlockingToast />`, `<HEmergencyAlert />`, `<HkScreenIdentifyHost />`,
  `<HkProgressDialog />` y `<HkNotificationBell />`.
- Provea los almacenes del host: `provideActionBar()` en el shell que posee la cabecera,
  `provideMenuGroupState()` encima de un slot de barra lateral poseído por el host,
  `HK_CONNECTION_PROBE` y `HK_ENGINE_HEALTH` para el widget de conexión, `<HkContextMenuProvider>`
  en la raíz, y `provideHyperlinkCoordinator(...)` más `configurePopupInsets(...)` para el cromo
  de la aplicación.

## Qué no pertenece aquí

Esta sección indexa contextos; no repite los contratos de componentes, la gramática de la barra
de acciones ni los tutoriales de los crates de Rust. El orden de slots de la barra de acciones
vive en [Cromo de página: la gramática de la barra de acciones](../design/page-chrome.md), con
su tabla de orden en runtime `SLOT_RANK` en `useActionBar.ts`; la gramática del diario de notificaciones
vive en [Centro de notificaciones: la gramática del descarte](../design/notification-center.md);
el proveedor de tema de Rust vive en [Sistema de Temas](../system/theme.md); las reglas de tokens
de fuente viven en [Font Stacks](../guides/fonts.md); la guía de i18n de Rust vive en
[I18n](../guides/i18n.md); la API de animación y sus presets viven en las páginas de animación.
Cuando un contexto trae una superficie de componente, esa página de componente posee las props y
los slots, y la página de contexto la enlaza en lugar de copiarla.

## Páginas relacionadas

- [Cromo de página: la gramática de la barra de acciones](../design/page-chrome.md) — la
  gramática del contexto de la barra de acciones y el propietario de los slots.
- [Centro de notificaciones: la gramática del descarte](../design/notification-center.md) — el
  propietario del diseño del diario de notificaciones.
- [Sistema de Temas](../system/theme.md) — el proveedor del crate de tema de Rust y sus tokens.
- [Font Stacks](../guides/fonts.md) — los tres roles de tokens de fuente.
- [I18n](../guides/i18n.md) — la guía de i18n de Rust.
- [Sistema de animación](../guides/01-animation-system.md) y [Sistema de Animación](../system/animation.md) —
  la biblioteca de animación y sus presets.
- [FaceShell](../components/face-shell.md) y [AdminShell](../components/admin-shell.md) — los
  shells que proveen el ámbito de desplazamiento, el estado de grupos de menú y la barra de
  acciones.
