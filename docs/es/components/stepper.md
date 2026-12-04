---
title: Stepper Indicador de pasos
icon: footprints
component:
  layer: layer2
  group: navigation
  order: 100
  rust: Stepper
  rust_parts: [Steps]
---

# Stepper Indicador de pasos

`Stepper` es la barra de pasos exclusiva de Rust: `total` círculos numerados unidos por líneas conectoras, con el estado de cada paso derivado de `current`: los pasos anteriores se leen como hechos, el que está en `current` se lee como activo, y el resto aún están por llegar. Es un recuento, no una lista: la barra no renderiza etiquetas, ni descripciones, ni botones propios.

Esta página documenta una **superficie de migración heredada**. `Stepper` se asentó en el crate de Rust antes de que existieran las páginas de componentes, y `packages/vue/src` no incluye ningún `HkStepper`: el componente de Vue más cercano es `HkStepFlow`, que posee todo el asistente (una lista de pasos más el intercambio animado del cuerpo) en lugar de una barra desnuda. Trate la forma de `Stepper` como congelada; una superficie nueva que solo necesite un indicador de progreso debería dibujar su propia fila numerada, o usar el flujo de pasos de Vue cuando necesite el asistente.

- Su hermano obsoleto `Steps` también se documenta aquí: es un alias fino que reenvía `current`, la longitud de su lista `steps` y la dirección a `Stepper`, y descarta todo lo demás; se documenta en «Steps, el alias obsoleto» abajo.
- `Stepper` es una lectura de progreso; el contenido de cada paso es marcado propio del host, normalmente una `Section` o una tarjeta junto a la barra.
- Una ratio con una pista rellena es `ProgressBar`; el estado de un paso que no es una posición en una secuencia pertenece a un `Badge`.

## Importación

```rust
use hikari_components::*;          // Stepper, StepperDirection
use hikari_components::prelude::*; // StepperProps, rsx!, VNode
```

`Stepper` es una función simple, `Stepper(StepperProps { … })`. Dentro de `rsx!` toda prop puede omitirse: `current` vale `0` por defecto, `total` `5`, `direction` `StepperDirection::Horizontal` y `class` `""`. `StepperProps` está en el prelude; `StepperDirection` no, así que un host que nombre el enum lo toma de `hikari_components`, aunque un valor de enum escrito dentro de `rsx!` no necesita importación alguna. La misma división vale para el alias: `StepsProps` está en el prelude, `StepData` / `StepStatus` / `StepsDirection` no.

## Barra horizontal

La dirección predeterminada dispone los pasos en una fila flex; cada paso lleva un `div.hk-step-number` que contiene su índice basado en 1, y se dibuja un conector tras cada paso salvo el último. Con `current: 0` y el `total` predeterminado, el primer círculo está activo y los otros cuatro pendientes.

```hikari rust
rsx! {
    Stepper { current: 0, total: 5 }
}
```

## El paso actual y los nombres de estado

`current` es un índice basado en cero sobre `total` pasos. Los nombres de clase del componente se leen al revés de la pantalla: un paso anterior a `current` recibe `hk-step-pending`, el paso en `current` recibe `hk-step-active`, y un paso posterior recibe `hk-step-finished`. El círculo activo es el enfatizado tanto en el bundle del constructor (`stepper.scss`, un círculo primario con borde) como en el registro de estilos compilado (`stepper.rs`, un círculo primario relleno); los otros dos tonos son más discretos, así que el nombre de la clase es lo único que dice a qué lado del paso actual está un círculo.

Un índice en `total` o más allá no coincide con ningún paso, así que una barra con `current: 9` de cinco se ve igual que una con `current: 5`: nada está activo y cada círculo está en el estado posterior; fije el valor antes de pasarlo.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 2, total: 5 }
        Stepper { current: 4, total: 5 }
    }
}
```

## Barra vertical y clases del host

`direction: StepperDirection::Vertical` cambia la barra a columna, da a cada paso una fila a todo el ancho y dibuja el conector como una regla posicional hacia abajo desde el círculo anterior en lugar de como una línea entre ellos. `class` se añade después de las clases propias del componente, así que un host puede re-apuntar una instancia sin bifurcar la hoja; no hay prop `style`.

```hikari rust
rsx! {
    div { style: "display:flex;gap:24px;align-items:flex-start",
        Stepper { current: 1, total: 4 }
        Stepper {
            current: 1,
            total: 4,
            direction: StepperDirection::Vertical,
            class: "host-stepper".to_string(),
        }
    }
}
```

## Steps, el alias obsoleto

`Steps` fue en su día una segunda implementación independiente de barra de pasos, con sus propios datos por paso (`StepData`), su propio enum de dirección (`StepsDirection`) y su propio `StepStatus`. Ahora es un alias fino: construye un `Stepper` y le pasa `current`, `total: steps.len()`, la dirección y `class`, e **ignora todo lo que la barra basada en recuento no puede expresar**: el `title`, `description`, `icon` y `status` de cada entrada, más el `style` y el `on_change` propios de `StepsProps`. Una barra dibujada con `Steps` es por lo tanto el mismo dibujo que un `Stepper` con la longitud de esa lista; las etiquetas que quiera una página pertenecen al lado de la barra.

Tanto el alias como sus dos tipos llevan notas `#[deprecated]`. La macro `#[component]` solo vuelve a emitir la firma de la función, así que la nota sobre `Steps` mismo nunca llega a rustc: la advertencia que ve un consumidor viene de los tipos obsoletos `StepsProps` / `StepData` / `StepsDirection`, que toda llamada tiene que construir. La condición de retirada escrita en el código fuente es que los cuatro elementos se vayan una vez que nada los referencie.

```hikari rust
rsx! {
    div { style: "display:grid;gap:8px;max-width:480px",
        Stepper { current: 1, total: 3 }
        Steps {
            current: 1,
            steps: vec![
                StepData {
                    title: "Draft".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Review".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
                StepData {
                    title: "Publish".to_string(),
                    description: None,
                    icon: None,
                    status: StepStatus::default(),
                    class: String::new(),
                },
            ],
        }
    }
}
```

<!-- api:start -->
## API

### Rust

**Propiedades** — `Stepper`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `total` | `usize` | `5` | — |
| `direction` | `StepperDirection` | `StepperDirection::Horizontal` | — |
| `class` | `String` | `""` | — |


**Propiedades** — `Steps`

| Propiedad | Tipo | Predeterminado | Descripción |
| --- | --- | --- | --- |
| `current` | `usize` | `0` | — |
| `direction` | `StepsDirection` | `StepsDirection::Horizontal` | — |
| `steps` | `Vec<StepData>` | `[]` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_change` | `Option<Callback<usize, ()>>` | `None` | — |

<!-- api:end -->

## Accesibilidad

- La barra es una tirada de `div`s simples: sin lista, sin rol de grupo, sin nombres. Un lector de pantalla lee los números de paso como texto suelto («1», «2», …) sin indicación de cuál es el actual, así que la posición tiene que decirse en el texto propio del host: una línea junto a la barra como «Step 2 of 5: Review» es el arreglo portable.
- Nada de la barra es enfocable y nada es clicable, así que no añade parada al orden de tabulación ni da ruta de teclado a un paso. Moverse entre pasos es contenido del host y asunto del host.
- El estado lo transportan solo los nombres de clase `hk-step-*` y el tono del círculo; no hay icono ni etiqueta visualmente oculta que distinga hecho de próximo, así que el color es el único canal: mantenga la prosa que lo acompaña explícita en lugar de confiar en el tinte.
- `Steps` renderiza exactamente la barra que renderiza `Stepper`, así que hereda todos los puntos anteriores; el `title` / `status` por paso que acepta nunca se muestra, y por lo tanto tampoco puede transportar el significado.

## Componentes relacionados

- `HkStepFlow` — el asistente de Vue: la lista de pasos más el cuerpo que cambia entre pasos.
- `ProgressBar` — la lectura de ratio cuando una única pista rellena dice más que una fila numerada.
- `Section` — el bloque que suele contener el contenido de un paso junto a la barra.
- [Layout](./layout.md) — el marco de página heredado, cuando una barra de pasos encabeza una página de formulario.
