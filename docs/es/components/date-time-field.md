---
title: Campo de fecha y hora
icon: calendar-clock
component:
  layer: layer2
  group: fields
  order: 150
  vue: HkDateTimeField
---

# DateTimeField

`HkDateTimeField` combina `HkDatePicker` y `HkTimePicker` en una fila con etiqueta y guarda una sola cadena en hora local. Su `modelValue` es `YYYY-MM-DDTHH:mm`, o `""` cuando no se elige nada o se limpia el valor.

El campo convive con `HkDateTimePicker` sin cambiar su API obligatoria de Date: los hosts que guardan una cadena obtienen aquí un contrato de cadena.

- Elegir solo la fecha o solo la hora conserva un borrador local y no emite ningún valor.
- El primer par completo de fecha y hora emite una cadena completa, y cambiar cualquiera de las mitades después conserva la otra.
- Los ayudantes puros `parseLocalDateTime` y `formatLocalDateTime` separan y reconstruyen la misma cadena sin tocar el DOM.

## Importación

```tsx
import {
  HkDateTimeField,
  HDateTimeField,
  formatLocalDateTime,
  parseLocalDateTime,
  type LocalDateTimeParts,
} from "@celestia-island/hikari";
```

El componente es solo para Vue (sin contraparte Rust), y la misma entrada del paquete también exporta el alias `HDateTimeField`, los dos ayudantes puros y el tipo `LocalDateTimeParts`.

## Uso

```hikari tsx
import { HkDateTimeField } from "@celestia-island/hikari";

const value = "2026-05-06T14:07";

export default () => (
  <HkDateTimeField
    label="Start time"
    modelValue={value}
  />
);
```

Pasar `""` muestra un campo vacío, `clearable={false}` oculta el botón de borrar del campo, y `disabled` bloquea ambas mitades.

<!-- api:start -->
## API

### Vue

**Propiedades**

| Nombre | Tipo | Predeterminado | Obligatorio |
| --- | --- | --- | --- |
| `modelValue` | `String` | `""` | — |
| `label` | `String` | `undefined` | — |
| `disabled` | `Boolean` | `false` | — |
| `clearable` | `Boolean` | `true` | — |

**Eventos**

| Evento | Argumento |
| --- | --- |
| `update:modelValue` | `string` |

<!-- api:end -->

## Accesibilidad

- La raíz es un grupo etiquetado: con `label` la leyenda visible lo nombra mediante `aria-labelledby`, y sin `label` el grupo usa un `aria-label` localizado.
- Cada selector nombra su disparador como la mitad de fecha o de hora del campo, y el botón de borrar usa el nombre localizado de `hikari::dateTimeField.clear`.
- Los dos selectores internos ocultan sus propios botones de borrar, así el campo expone una acción de borrado predecible y el estado deshabilitado llega a ambos disparadores.

## Componentes relacionados

- [File Field](./file-field.md) sigue el mismo patrón de campo con una leyenda sobre un control con borde.
- [Input](./input.md) es el campo de texto normal para valores que no son una fecha y hora local.
