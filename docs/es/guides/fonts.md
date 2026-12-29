# Pilas de fuentes

Hikari posee un único vocabulario tipográfico. Cada decisión de fuente que toma una aplicación
debe resolverse a uno de los tres tokens — nunca a una pila literal fabricada a mano.

## Los tokens

| Token | Constante (runtime) | Rol |
|---|---|---|
| `--font-sans` | `HIKARI_FONT_SANS` | Chrome de la UI, etiquetas, todo texto localizado |
| `--font-reading` | `HIKARI_FONT_READING` | superficies de lectura extensa |
| `--font-mono` | `HIKARI_FONT_MONO` | solo datos de máquina (véase la regla siguiente) |

Los tokens se declaran dos veces a propósito, y las copias deben permanecer idénticas byte a byte
(`src/theme/fontStacks.contract.test.ts` fija este punto):

- **Hoja estática** — `packages/vue/src/scale.scss` (vendorizada a
  `src/styles/theme/scale.scss` para instalaciones npm): la pintura previa al arranque y cualquier
  superficie que no monte el contexto runtime.
- **Contexto runtime** — `packages/vue/src/theme/fontContext.ts`: cada webui llama a
  `initFontContext()` en el arranque, que redeclara los tokens como variables CSS en línea sobre
  `<html>` (y respeta las sobrescrituras guardadas del usuario).

Cada fuente monoespaciada latina va seguida de fuentes CJK **sans de UI** (`PingFang SC`,
`Microsoft YaHei`, `Noto Sans CJK SC`) antes del genérico de último recurso `monospace`: los glifos
latinos se dibujan en mono, los glifos CJK se dibujan en la sans de UI. Ese orden ES el contrato de
seguridad CJK — el genérico de último recurso es donde vive la ruleta fontconfig de la plataforma, y
una fuente CJK en una pila mono que lo omita acaba en un mono del sistema arbitrario. Las fuentes
kai/serif están vetadas de toda pila.

## La regla: mono es para datos de máquina

`--font-mono` es para **datos de máquina**: identificadores, números de instancia, nombres de
modelo, código, marcas de tiempo, literales de protocolo — ASCII que el usuario lee como datos.

No es **nunca** para texto localizado o escrito por humanos. Un resultado de `t()`, un título de
informe, un nombre de estado — cualquier cosa que pueda llevar CJK (o cualquier escritura no
latina) — se dibuja en `--font-sans`. Las pilas mono no llevan glifos CJK; poner texto localizado en
mono hace caer cada glifo no latino sobre un respaldo del sistema dependiente de la plataforma que
desentona visiblemente con el resto de la UI (el incidente del topic-map del 2026-11-07:
«创建中» se dibujaba en un mono del sistema al azar en Linux).

Una píldora puede llevar ambas fuentes — dibujar la identidad en mono y el estado localizado en
sans (clase condicional / dos spans). Nunca una fuente mono uniforme sobre contenido mixto.

## Las capas utilitarias deben aliasar el token

Si una aplicación host envía clases utilitarias (temas de UnoCSS / Tailwind), sus entradas
`font-mono` / `font-sans` deben aliasar los tokens:

```ts
fontFamily: {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
}
```

Una pila literal en un utilitario esquiva ambas copias anteriores — no verá el contexto runtime, no
recibirá los arreglos de seguridad CJK y derivará (así es exactamente cómo un utilitario
`JetBrains Mono, Fira Code, …, mono` se envió aguas abajo sin cobertura CJK alguna). Las pilas
literales canónicas viven en exactamente dos lugares: `fontContext.ts` y `scale.scss`. Una copia de
respaldo en variable Sass (`src/components/_hikari-vars.scss`) refleja ambas pilas para los
respaldos `var(--font-*, …)` que usan las hojas de componentes — las cuatro copias están ancladas
entre sí por `fontStacks.contract.test.ts`, así que añadir una fuente en cualquier otro sitio
significa actualizar cada copia o hacer fallar la suite.
