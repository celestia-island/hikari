---
title: Tarjeta de identificación de pantalla
icon: monitor-smartphone
component:
  layer: layer3
  group: window-desktop
  order: 691
  parent: screen-identify
  vue: HkScreenIdentifyCard
  rust: ScreenIdentifyCard
---

# ScreenIdentifyCard Tarjeta de identificación de pantalla

`HkScreenIdentifyCard` es la tarjeta numerada grande que responde «¿qué pantalla es esta?»: un cuadrado grande con un número negro, un nombre de pantalla opcional debajo, y una insignia de cuenta atrás rotatoria en la esquina. Pertenece a la familia de identificación de pantalla cuyo host ([ScreenIdentifyHost](./screen-identify.md)) la monta sobre la capa HUD ambiental; la tarjeta misma es presentacional y pinta solo lo que se le da.

- Móntela directamente solo cuando quien llama ya posee las dos mitades que el host aporta normalmente: el estado de carga/cuenta atrás y la capa en la que se aparca. Si no, monte el host una vez y dispare destellos por el contexto de identificación de pantalla.
- La tarjeta es deliberadamente inmune al tema: una superficie clara fija y un numeral negro, para que un número pegado en una pared de pantallas se lea igual en todos los temas y sea reconocible desde el otro lado de una sala.
- Una pequeña píldora de estado que declare una conexión, no una identidad de pantalla, es `StatusPill`: otra familia y otro trabajo.

## Importación

```tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";
```

```rust
use hikari_components::prelude::*; // ScreenIdentifyCardProps, ScreenIdentifyPlacement, VNode
use tairitsu_vdom::VElement;        // wrappers around the component call
```

`HkScreenIdentifyCard` es la exportación por defecto del barrel de Vue para la tarjeta (junto al tipo `ScreenIdentifyPlacement`); el host reexporta el mismo módulo. En el lado de Rust tanto `ScreenIdentifyCard` como `ScreenIdentifyCardProps` están en la **raíz del crate**: sin ruta `theme::`, sin importación extra, porque las props de la tarjeta están en el prelude. La grafía de bloque `rsx!` funciona para ella, a diferencia de los espejos `theme::` de otros puntos de este lote.

```rust
rsx! { ScreenIdentifyCard { number: "3".to_string() } }
```

Los ejemplos de aquí usan la forma de llamada explícita (`ScreenIdentifyCard(ScreenIdentifyCardProps { … })`) porque envuelven la tarjeta en un contenedor dimensionado, y la forma de llamada mantiene obvio el tipo de retorno del ayudante.

## El número, el nombre y la etiqueta

`number` es obligatorio y es lo que la tarjeta grita: por convención un número de pantalla base 1 de toda la flota, aunque cualquier etiqueta corta sirve. El espejo de Rust lo toma como `String` porque la tarjeta solo lo imprime: Vue acepta un número o una cadena y los imprime igual. `name` es el nombre estable de la pantalla impreso debajo (una etiqueta de ventana, un nombre de sala, un título de usuario); vacío o ausente y la línea no se renderiza.

`label` anula el nombre accesible compuesto. Sin definir, la tarjeta compone el nombre a partir del número y, cuando está, del nombre: la frase localizada «Screen {number}» o «Screen {number}, {name}». Un host que quiera otra redacción —un locale con otro orden de palabras— debería pasar `label` en lugar de reestilizar la frase.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkScreenIdentifyCard number={7} />
    <HkScreenIdentifyCard number={7} name="Studio left" />
    <HkScreenIdentifyCard number="Lobby B" name="Reception" label="Reception display, lobby B" />
  </div>
);
```

```hikari rust
fn cards() -> VNode {
    let bare = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        ..Default::default()
    });
    let named = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "7".to_string(),
        name: Some("Studio left".to_string()),
        ..Default::default()
    });
    let overridden = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "Lobby B".to_string(),
        name: Some("Reception".to_string()),
        label: Some("Reception display, lobby B".to_string()),
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![bare, named, overridden])
}
rsx! { div { {cards()} } }
```

Tres formas de la misma tarjeta: solo número, número más nombre, y una etiqueta explícita para el caso en que la frase compuesta nombraría la pantalla de forma torpe. La línea de nombre de la tarjeta central es lo que hace legible un número para quien está de pie junto a la máquina; el número es lo que lo hace legible desde el otro lado de la sala.

## La insignia de cuenta atrás y las esquinas

`secondsLeft` (Vue) / `seconds_left` (espejo) es todo el contrato de cuenta atrás: mayor que cero monta la insignia de dígito rotatorio en la esquina, cero o ausente la oculta del todo. No hay prop para la permanencia misma: la tarjeta no posee temporizador, renderiza un número que la mitad de estado calculó. Eso mantiene la tarjeta utilizable en una instantánea estática y mantiene el tiempo comprobable sin navegador.

`placement` coloca la tarjeta: `bottom-left` (predeterminado), `bottom-right`, `top-left`, `top-right`. El valor es lógico y no físico, así que un locale de derecha a izquierda refleja el par izquierda/derecha mientras los bordes superior/inferior se quedan donde están; la hoja marca `inset-inline-*` para el par horizontal y `top` / `bottom` para el vertical. En el lado de Rust `countdown_key` es una prop solo del espejo: es la identidad sobre la que se engancha el registro compartido de volteo, así que un nuevo destello del mismo número arranca el dígito desde una casilla en reposo en lugar de animar hacia abajo desde el destello anterior. Un valor vacío recurre al número solo.

```hikari tsx
import { HkScreenIdentifyCard, type ScreenIdentifyPlacement } from "@celestia-island/hikari";

const corners: ScreenIdentifyPlacement[] = ["top-left", "top-right", "bottom-left", "bottom-right"];

export default () => (
  <div>
    {corners.map((placement) => (
      <HkScreenIdentifyCard key={placement} number={4} name="Wall 4" secondsLeft={2} placement={placement} />
    ))}
  </div>
);
```

```hikari rust
fn corners() -> VNode {
    let top_left = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::TopLeft,
        ..Default::default()
    });
    let bottom_right = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "4".to_string(),
        name: Some("Wall 4".to_string()),
        seconds_left: 2,
        placement: ScreenIdentifyPlacement::BottomRight,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![top_left, bottom_right])
}
rsx! { div { {corners()} } }
```

Dos de las cuatro esquinas, cada una con dos segundos restantes. El atributo `data-placement` que lleva cada tarjeta es sobre el que la hoja engancha la geometría de esquina, así que el valor y la posición visible no pueden desviarse.

## Presentacional por contrato, y el trabajo del host

La tarjeta no posee nada: pinta el número, el nombre y los segundos que se le dieron y vuelve. Todo lo que hace que una identificación *se sienta* como una identificación —la permanencia, el tic, el autodescarte, el reinicio en una segunda petición, la capa que mantiene la tarjeta sobre las ventanas— pertenece a la mitad de estado y al host. Esa división es por lo que la misma tarjeta puede usarse en una vista previa de documentación estática, en una prueba y en la aplicación viva sin ninguna rama de comportamiento.

`[D]` El espejo pasa la cuenta atrás por el componente de dígitos propio del crate y por lo tanto nombra su DOM generado igual; lo que no puede reproducir es el remontaje que Vue obtiene gratis, que es exactamente la razón por la que `countdown_key` existe. La etiqueta accesible se compone de claves de `hikari-i18n` (`components.hk.screenIdentify.label` / `labelNamed`) con la misma sustitución `{number}` / `{name}` que hace Vue, y una `label` no vacía gana en ambas implementaciones.

```hikari tsx
import { HkScreenIdentifyCard } from "@celestia-island/hikari";

export default () => (
  <HkScreenIdentifyCard number={12} name="Board room" secondsLeft={0} placement="bottom-left" />
);
```

```hikari rust
fn held_card() -> VNode {
    let card = ScreenIdentifyCard(ScreenIdentifyCardProps {
        number: "12".to_string(),
        name: Some("Board room".to_string()),
        seconds_left: 0,
        placement: ScreenIdentifyPlacement::BottomLeft,
        ..Default::default()
    });
    tairitsu_vdom::VNode::Fragment(vec![card])
}
rsx! { div { {held_card()} } }
```

La tarjeta de cero segundos es el estado mantenido abierto (`duration_ms: 0` en una petición), donde la insignia falta porque no hay permanencia que contar; la tarjeta se queda hasta que el host la descarte. Ambas implementaciones renderizan exactamente esto.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `number` | <code>[Number, String] as PropType&lt;number &#124; string&gt;</code> | — | ✓ |
| `name` | `String` | `undefined` | — |
| `secondsLeft` | `Number` | `0` | — |
| `placement` | `String as PropType<ScreenIdentifyPlacement>` | `"bottom-left"` | — |
| `label` | `String` | `undefined` | — |

### Rust

**Propiedades** — `ScreenIdentifyCard`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `number` | `String` | `""` | Fleet-wide screen number (or any short label). |
| `name` | `Option<String>` | `None` | Stable screen name printed under the number (optional). |
| `seconds_left` | `u32` | `0` | Whole seconds left; 0 hides the countdown badge (Vue: `secondsLeft`). |
| `placement` | `ScreenIdentifyPlacement` | `ScreenIdentifyPlacement::BottomLeft` | Screen corner (Vue: `placement`, default `bottom-left`). |
| `label` | `Option<String>` | `None` | Accessible label override. |
| `countdown_key` | `String` | `""` | Mirror-only: identity for the shared `CountdownDigit` flip registry (the same seam `CountdownDigitProps::instance_key` documents). |

<!-- api:end -->

## Accesibilidad

- La tarjeta es `role="status"` nombrada por la frase compuesta —«Screen 7» o «Screen 7, Studio left»— o por la `label` explícita. `role="status"` es una región viva cortés, así que el número se anuncia cuando la tarjeta aparece en lugar de solo cuando algo recibe el foco.
- La insignia de cuenta atrás está dentro de un span `aria-hidden`: cambia cada tic, y anunciar un número que tictaquea enterraría el único anuncio que importa. La permanencia está pensada para sentirse, no para leerse.
- La tarjeta no expone ningún elemento enfocable ni objetivo de clic. Un usuario que necesite que se vaya se fía de que termine la permanencia o del `dismissScreenIdentify` del host; deliberadamente no hay ningún botón de cerrar al que tabular.
- La línea de nombre es texto plano dentro de la región etiquetada, no un segundo nombre, así que un lector de pantalla oye una frase en lugar de un número seguido de un fragmento sin etiqueta.
- La colocación es lógica (consciente del borde en línea inicial), así que la posición del anuncio no cambia mientras la esquina visual se refleja; los hosts que posicionen cromo hermano en la misma esquina deberían usar el mismo valor lógico.

## Componentes relacionados

- [ScreenIdentifyHost](./screen-identify.md) — el componente que monta esta tarjeta en la capa HUD ambiental y posee la permanencia, la cuenta atrás y el canal de disparo.
