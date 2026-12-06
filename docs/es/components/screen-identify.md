---
title: Host de identificación de pantalla
icon: scan-line
component:
  layer: layer3
  group: window-desktop
  order: 690
  vue: HkScreenIdentifyHost
  rust: ScreenIdentifyHost
---

# ScreenIdentifyHost Host de identificación de pantalla

`HkScreenIdentifyHost` es el pegamento que responde «¿qué pantalla es esta?»: móntelo una vez por ventana y cualquier parte de la aplicación podrá pedir que una tarjeta grande numerada parpadee en una esquina de la pantalla, sobre todo, durante unos segundos. No posee ni la numeración ni el transporte: la aplicación decide cómo se encuentran las pantallas entre sí y qué número lleva cada una; hikari posee la permanencia, la cuenta atrás, la capa y la tarjeta.

- Móntelo una vez, junto al cromo del shell: no por página, no por ruta. Un segundo host renderizaría una segunda tarjeta.
- La tarjeta que dibuja es `HkScreenIdentifyCard`, que es presentacional y puede montarse directamente cuando quien llama ya posee la carga y la capa. Dispare el parpadeo desde cualquier sitio a través del contexto de identificación de pantalla, no a través de este componente.
- La capa en la que se aparca es el HUD ambiental, la misma banda que posee `AmbientLayer`; el host no elige nada de la capa más allá de la esquina.

## Importación

```tsx
import {
  HkScreenIdentifyHost,
  HkScreenIdentifyCard,
  useScreenIdentify,
  showScreenIdentify,
  dismissScreenIdentify,
  type ScreenIdentifyPlacement,
} from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyHostProps, ScreenIdentifyCardProps, ScreenIdentifyPlacement
use tairitsu_vdom::VElement;        // wrappers around the component call
```

El lado de Vue es un componente real en el barrel más las tres piezas de la mitad de estado: `useScreenIdentify` para el acceso reactivo, y `showScreenIdentify` / `dismissScreenIdentify` para la llamada imperativa que cualquier módulo puede hacer. El lado de Rust difiere en especie: `ScreenIdentifyHost` y `ScreenIdentifyCard` son componentes de la raíz del crate (no hace falta ruta `theme::`), y la mitad de estado es un conjunto de funciones libres —`show_screen_identify`, `dismiss_screen_identify`, `use_screen_identify`— respaldadas por una señal `thread_local!` en lugar de un singleton de módulo, porque una página es una ventana.

Lo único que hay que saber antes de escribir un fence: el host lee esa señal en tiempo de renderizado, así que una página intacta no renderiza **nada**. Un ejemplo estático puede demostrar aún la tarjeta montando `ScreenIdentifyCard` directamente con una carga, que es lo que hace la segunda sección de abajo.

## Montarlo una vez, y las dos mitades que une

Todo el trabajo del host es una línea en el renderizado: si el estado no está activo, devuelve un vnode vacío; en caso contrario renderiza `ScreenIdentifyCard` dentro de `AmbientLayer`. No decide ninguna política: ni transportes, ni numeración, ni reglas de aplicación.

`placement` es la esquina en la que se aparca la tarjeta: `bottom-left` (el asiento predeterminado), `bottom-right`, `top-left`, `top-right`. El valor es *lógico*, así que en una configuración regional de derecha a izquierda el par izquierda/derecha se refleja mientras los bordes superior e inferior se quedan donde están: «bottom-left» significa la esquina donde empieza la lectura, no la esquina física. `label` es una anulación del nombre accesible que se reenvía a la tarjeta; déjelo sin definir y la tarjeta compone su propio nombre localizado a partir del número y el nombre opcional de pantalla.

```hikari rust
fn mounted_host() -> VNode {
    let host = ScreenIdentifyHost(ScreenIdentifyHostProps {
        placement: ScreenIdentifyPlacement::BottomRight,
        label: None,
    });
    tairitsu_vdom::VNode::Fragment(vec![host])
}
rsx! { div { {mounted_host()} } }
```

```hikari tsx
import { HkScreenIdentifyHost } from "@celestia-island/hikari";

export default () => <HkScreenIdentifyHost placement="bottom-right" />;
```

La tarjeta se renderiza vacía porque en un proceso nuevo no hay ningún parpadeo en curso: ese es el estado de reposo correcto, no un ejemplo roto. Cada brazo del contrato (inactivo → mostrar → tic → descartar) es una función pura sobre `ScreenIdentifyState`, así que un host puede probar por unidad su propio cableado sin navegador.

## La carga: número, nombre y permanencia

Una petición transporta el `number` de toda la flota (una cadena en el lado de Rust: Vue acepta un número o una cadena e imprime cualquiera de los dos), un `name` estable opcional para la línea bajo el número, y un `duration_ms` opcional. `None` toma la permanencia predeterminada de tres segundos; `Some(0)` mantiene la tarjeta abierta hasta que se descarte: el modo «sin cuenta atrás, la cierro yo» que un host quiere cuando la tarjeta es un aviso de confirmación en lugar de un parpadeo.

Las permanencias se imprimen como **segundos enteros** mediante el dígito rodante compartido, así que un valor por encima de nueve segundos recorta su cifra de las decenas: la identificación está pensada para un vistazo, y el formateador asume un resto de un solo dígito. Un segundo `show` mientras uno está en curso no extiende el plazo anterior: reinicia el parpadeo con la nueva carga e incrementa un contador de generación, así que la cadena de temporizadores en curso advierte el desajuste y se detiene en lugar de luchar contra el nuevo.

**Mount once, then call from anywhere** — `show_screen_identify`
takes a `ScreenIdentifyRequest`:

```rust
use hikari_components::overlay::{
    ScreenIdentifyHost, ScreenIdentifyRequest, show_screen_identify,
};
use hikari_components::prelude::*;

// Mount once per window: the host paints whatever the singleton holds.
rsx! {
    ScreenIdentifyHost {}
    // …the app
}

// from anywhere (a tray button, a board node, a shortcut):
show_screen_identify(
    ScreenIdentifyRequest::new("7").with_name("Wall B"),
);
```

**`ScreenIdentifyRequest`**

| Prop | Description | Type | Default |
| --- | --- | --- | --- |
| `ScreenIdentifyRequest` / `number` | fleet number or any short label | `String` | — |
| `ScreenIdentifyRequest` / `name` | stable screen name line | `Option<String>` | `None` |
| `ScreenIdentifyRequest` / `duration_ms` | dwell; `Some(0)` holds open | `Option<u64>` | `None` → 3000 |


## La tarjeta misma, y el tiempo de ejecución que lleva el host

`HkScreenIdentifyCard` es la gramática visual que comparten todos los hosts: un cuadrado grande ceñido a la ventana con una superficie clara fija y un número negro, para que la marca se lea desde el otro lado de una habitación y se vea igual en todos los temas; el número es el único elemento estridente, y el nombre opcional de pantalla y la cuenta atrás rodante son insignias de esquina. `seconds_left` por encima de cero monta la cuenta atrás; cero oculta la insignia por completo. `placement` y `label` se comportan exactamente como en el host, porque el host simplemente los reenvía.

**[D]** La mitad de estado es donde el espejo se aparta de Vue, y las diferencias son lo que un host de Rust tiene que tener en cuenta. Vue programa `setTimeout` + `setInterval`; tairitsu no tiene un hook de temporizador con alcance de componente, así que el espejo programa una única cadena de `platform::set_timeout` a través de un contador de generación, y el tic que cruza el plazo es el que termina el parpadeo. Dos defectos de Vue se corrigen en lugar de espejarse: un tic podía limpiar el timeout de permanencia y dejar el parpadeo activo para siempre, y un tic podía pintar un resto cero un fotograma antes de tiempo. Los parpadeos mantenidos abiertos (`duration_ms: 0`) no programan ninguna cadena en ninguna de las dos implementaciones. El nombre accesible se compone a partir de claves de `hikari-i18n` en lugar del contexto de i18n de Vue, y el espejo expone `screen_identify_host_content` como toda la decisión del host en forma de función pura: inactivo no renderiza nada, activo renderiza la tarjeta en la capa ambiental.

```hikari rust
fn identify_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "3".to_string(),
        name: Some("Studio left".to_string()),
        seconds_left: 3,
        placement: ScreenIdentifyPlacement::TopRight,
        label: None,
        countdown_key: String::new(),
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {identify_card()} } }
```

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={3} name="Studio left" secondsLeft={3} placement="top-right" />
);
```

Esta es la tarjeta que el host dibuja mientras un parpadeo está en vivo: el número, el nombre estable debajo y tres segundos en la insignia. `countdown_key` es una identidad solo del espejo para el registro compartido de volteo: el host compone número más generación del parpadeo para que un nuevo parpadeo del mismo número empiece desde una ranura en reposo; un valor vacío recurre al número solo, exactamente como aquí.

La capa ambiental bajo la tarjeta es lo que hace sobrevivir a la marca: va sobre la banda del HUD, que pinta por encima de todo popup incluido el telón del modal, y mantiene sus propios eventos de puntero fuera para que la tarjeta nunca bloquee un clic. La tarjeta lleva `role="status"` y el nombre accesible; la capa deliberadamente no lleva etiqueta, porque un segundo referente para un host decorativo solo añadiría ruido.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propiedades** — `ScreenIdentifyHost`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner; defaults to the shared bottom-left seat. |
| `label` | `Option<String>` | `None` | Accessible label override forwarded to the card. |

<!-- api:end -->

## Accesibilidad

- La tarjeta es `role="status"` con un `aria-label` compuesto a partir del número y el nombre opcional —«Screen 3» o «Screen 3, Studio left»— o a partir de la prop explícita `label` cuando se pasa. El span del número y el span del nombre son texto plano dentro de esa región de estado etiquetada.
- La insignia de cuenta atrás es `aria-hidden`: los segundos son una pista visual de ritmo, no información que un lector de pantalla necesite, y anunciar un número cambiante en una región de estado sería ruido. La permanencia, por lo tanto, se siente, no se lee.
- Nada de la tarjeta es enfocable y la capa ambiental sobre ella es inerte al puntero, así que el parpadeo nunca roba el foco ni intercepta una pulsación. Por eso `dismissScreenIdentify` existe como vía programática en lugar de como botón.
- Como el host no renderiza nada cuando está inactivo, una región de estado aparece en el árbol de accesibilidad solo mientras un parpadeo está en vivo: el comportamiento de anuncio cortés que se espera de un nodo `role="status"`, en lugar de una región vacía permanente.
- El valor de posición es lógico, así que se refleja bajo una configuración regional de derecha a izquierda; los bordes superior e inferior no se mueven. Un host que coloque otro cromo cerca de la misma esquina debería usar el mismo asiento lógico.

## Componentes relacionados

- [AmbientLayer](./ambient-layer.md) — la banda del HUD en la que el host aparca la tarjeta, y el componente que posee el pintado por encima de todo popup, incluido el telón del modal.
