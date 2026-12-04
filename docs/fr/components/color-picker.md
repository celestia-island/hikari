---
title: ColorPicker Sélecteur de couleur
icon: pipette
component:
  layer: layer1
  group: choice-controls
  order: 60
  vue: HkColorPicker
  rust: ColorPicker
---

# ColorPicker Sélecteur de couleur

`HkColorPicker` est une pastille de couleur pour une valeur qui est déjà une couleur : le déclencheur montre la couleur et son nom, et le presser ouvre un petit panneau avec un curseur par canal RVB, un champ hexadécimal et — quand la surface déclare des bandes sûres — l'arc des teintes que l'hôte acceptera. Il rapporte une couleur ; il n'en possède pas, donc le panneau est une vue sur `r` / `g` / `b` que votre état garde.

- Une couleur qui arrive comme l'une d'une palette fixe se lit mieux comme une rangée de [HkRadio](./radio.md) ou une grille de pastilles à vous — le sélecteur est pour la couleur libre, pas pour des choix nommés.
- Pour une valeur sur une piste continue (opacité, niveau de zoom), utilisez [HkSlider](./slider.md).
- Un champ de formulaire avec une légende et une ligne de validation, enveloppant ce déclencheur, est un [HkFormField](./form-field.md).

## Importation

```tsx
import { HkColorPicker } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ColorPicker, ColorPickerLayout, ColorHueClamp, ColorRgb
use hikari_components::prelude::*; // rsx!, VNode, Icon, MdiIcon, EventHandler
```

La forme Rust est une fonction ordinaire, `ColorPicker(ColorPickerProps { … })`. Chaque prop peut être omise dans `rsx!`, et une prop omise prend sa valeur par défaut. La forme Vue prend les trois canaux comme props obligatoires (`r`, `g`, `b`) et émet `change` ; la forme Rust est une image fixe, donc ses exemples passent la couleur que le champ détient.

## Couleur et disposition du déclencheur

Une couleur est trois canaux, chacun `0..=255`, plus le `label` sous (ou à côté de) la pastille. `layout` décide de la lecture du déclencheur : `stack` (par défaut) place la pastille au-dessus d'un nom centré, ce qui convient à un dialogue à une poignée de couleurs ; `row` place une pastille de 18 px à gauche et le nom sur une seule ligne à sa droite, tronqué avec des points de suspension — la forme dont a besoin une grille dense quand les noms complets doivent rester lisibles.

Le panneau est un dépliant : le déclencheur seul est ce que montre une capture. La section suivante montre le panneau ouvert.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };
const row: CSSProperties = { display: "grid", gap: "8px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={18} g={52} b={86} label="Ink" />
    <HkColorPicker r={209} g={56} b={56} label="Signal" />
    <div style={row}>
      <HkColorPicker r={46} g={160} b={67} label="Surface accent" layout="row" />
      <HkColorPicker r={255} g={255} b={255} label="Paper" layout="row" />
    </div>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 18, g: 52, b: 86, label: "Ink".to_string() }
        ColorPicker { r: 209, g: 56, b: 56, label: "Signal".to_string() }
        ColorPicker { r: 46, g: 160, b: 67, label: "Surface accent".to_string(), layout: ColorPickerLayout::Row }
        ColorPicker { r: 255, g: 255, b: 255, label: "Paper".to_string(), layout: ColorPickerLayout::Row }
    }
}
```

## Le panneau

Le panneau ouvert est un corps à quatre parties. Les trois rangées de canal portent chacune la lettre (`R` / `G` / `B`), une piste dont le dégradé prévisualise ce canal à ses deux extrêmes, et l'octet courant ; glisser la piste règle le canal et chaque valeur émise est bornée dans `0..=255`. La rangée hexadécimale est l'[Input](./input.md) partagé avec un affixe `#` : tapez six chiffres hexadécimaux et le panneau émet la couleur, tout ce qui est plus court attendant que le sixième chiffre arrive. Les bandes — un arc de teinte et une légende comme `S 20–80% · L 30–90%` — apparaissent quand l'hôte passe `hueClamp` / `sRange` / `lRange`.

En Vue, le panneau est un popover ancré sous le déclencheur (une feuille basse sur téléphone) ; il se ferme sur Échap, sur une pression extérieure et sur le `closeAll()` propre à la surcouche. En Rust, le panneau est un bloc en ligne avec `open` comme prop, donc un hôte qui veut l'ouvrir dans une image fixe passe `open: true` — c'est ainsi que l'exemple ci-dessous le montre.

```hikari tsx
import { defineComponent, ref, type VNode } from "vue";
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "260px" };

export default defineComponent({
  setup() {
    const ink = ref({ r: 18, g: 52, b: 86 });

    // The trigger is the only disclosure control the component exposes, so a
    // still takes its opened state by pressing that button after mount.
    const openOnMount = (vnode: VNode) => {
      const root = vnode.el as HTMLElement | null;
      const trigger = root?.querySelector(".hk-color-picker-swatch-btn");
      (trigger as HTMLButtonElement | null)?.click();
    };

    return () => (
      <div style={column}>
        <HkColorPicker
          r={ink.value.r}
          g={ink.value.g}
          b={ink.value.b}
          label="Line colour"
          onChange={(next: { r: number; g: number; b: number }) => {
            ink.value = next;
          }}
          onVnodeMounted={openOnMount}
        />
      </div>
    );
  },
});
```

```hikari rust
// `open` is a prop here, so the panel shows without a press.
let ink = use_signal(|| ColorRgb { r: 18, g: 52, b: 86 });
let ink_open = use_signal(|| true);
let ink_sink = ink.clone();
let ink_open_sink = ink_open.clone();
rsx! {
    ColorPicker {
        r: ink.read().r,
        g: ink.read().g,
        b: ink.read().b,
        label: "Line colour".to_string(),
        open: ink_open.read(),
        on_open_change: Some(event_handler(move |open: bool| ink_open_sink.set(open))),
        // Every value the panel produces, already band-clamped: the host
        // stores it and hands it back through r / g / b.
        on_change: Some(event_handler(move |next: ColorRgb| ink_sink.set(next))),
    }
}
```

## Bandes sûres

Un hôte qui n'imprime qu'une portion de la roue peut le dire : `hueClamp` verrouille la teinte à `center ± range` degrés (circulaire), et `sRange` / `lRange` sont des bandes sûres de saturation et de luminosité dans `0..1`. Le panneau ne refuse jamais une entrée — il borne chaque couleur émise dans ces bandes avant que l'hôte ne la voie, si bien qu'un glissement sur les curseurs ne peut pas livrer une couleur que le chemin de sauvegarde devrait corriger. `hueClamp` dessine aussi l'arc autorisé, avec un curseur à la place de la teinte courante, ce qui rend la restriction visible au lieu de surprenante. Seule la légende est dessinée quand les bandes de saturation et de luminosité sont données sans arc de teinte.

```hikari tsx
import { HkColorPicker } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "16px", maxWidth: "200px" };

export default () => (
  <div style={column}>
    <HkColorPicker r={46} g={160} b={67} label="Foliage" />
    <HkColorPicker
      r={46}
      g={160}
      b={67}
      label="Foliage, safe band"
      hueClamp={{ center: 120, range: 40 }}
      sRange={[0.2, 0.8]}
      lRange={[0.3, 0.9]}
      onChange={(next: { r: number; g: number; b: number }) => {
        console.log("safe colour", next);
      }}
    />
  </div>
);
```

```hikari rust
// The same colour with the same bands; only the emitted colour is clamped,
// the trigger keeps painting what the host passes, so the two stages below
// look alike by design.
rsx! {
    div { style: "display:grid;gap:16px;max-width:200px",
        ColorPicker { r: 46, g: 160, b: 67, label: "Foliage".to_string() }
        ColorPicker {
            r: 46,
            g: 160,
            b: 67,
            label: "Foliage, safe band".to_string(),
            hue_clamp: Some(ColorHueClamp {
                center: 120.0,
                range: 40.0,
            }),
            s_range: Some((0.2, 0.8)),
            l_range: Some((0.3, 0.9)),
        }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `r` | `Number` | — | ✓ |
| `g` | `Number` | — | ✓ |
| `b` | `Number` | — | ✓ |
| `label` | `String` | `""` | — |
| `layout` | <code>String as PropType&lt;"stack" &#124; "row"&gt;</code> | `"stack"` | — |
| `hueClamp` | `Object as PropType<HueClamp>` | `undefined` | — |
| `sRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |
| `lRange` | `asPropType<[number, number]>(Array)` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `change` | `{ r: number; g: number; b: number }` |

### Rust

**Propriétés** — `ColorPicker`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `r` | `u8` | `0` | Red channel (Vue marks it required; a Rust prop needs a `Default`). |
| `g` | `u8` | `0` | Green channel. |
| `b` | `u8` | `0` | Blue channel. |
| `label` | `String` | `""` | Trigger label (Vue: `label`, default `""`). |
| `layout` | `ColorPickerLayout` | `ColorPickerLayout::Stack` | — |
| `hue_clamp` | `Option<ColorHueClamp>` | `None` | Optional physical-color clamp: hue locked to `center ± range` degrees. |
| `s_range` | `Option<(f64, f64)>` | `None` | Optional saturation safe band, `0..=1`. |
| `l_range` | `Option<(f64, f64)>` | `None` | Optional lightness safe band, `0..=1`. |
| `open` | `bool` | `false` | The panel's disclosure state (Vue owns this internally; the mirror is controlled — see the header delta). |
| `on_open_change` | `Option<EventHandler<bool>>` | `None` | Fired with the requested disclosure state when the trigger is pressed. |
| `on_change` | `Option<EventHandler<ColorRgb>>` | `None` | Vue's `change`: every value the panel produces, already band-clamped. |
| `class` | `String` | `""` | Host classes, appended to the root. |
| `style` | `String` | `""` | Host style, applied to the root. |

<!-- api:end -->

## Accessibilité

- Le déclencheur est un vrai `<button type="button">` et il est focalisable seul ; la feuille de style rétablit un indicateur clavier avec l'anneau de focus maison, puisque le bouton retire le contour.
- En Vue, la sémantique de dépliant vit dans le popover — le panneau est annoncé comme dialogue avec le `label` du déclencheur comme nom (ou le « Pick a color » localisé quand le libellé est vide). Donnez un `label` à chaque sélecteur, sinon deux sélecteurs sur une même surface sont indiscernables.
- Dans la forme Rust, le déclencheur lui-même porte `aria-haspopup="dialog"`, `aria-expanded` et un `aria-label` construit à partir de `label` plus l'hexadécimal, si bien que la couleur courante est annoncée même quand le panneau est fermé.
- Les curseurs de canal sont des surfaces de pointeur avec une lecture numérique visible, pas des widgets `role="slider"` — un utilisateur au clavier ne peut pas les glisser. Le champ hexadécimal est le chemin accessible vers une couleur exacte, et il a besoin des six chiffres complets avant d'émettre.
- Les bandes sûres sont montrées comme un arc et une légende (`S 20–80% · L 30–90%`) ; la légende est du texte ordinaire, donc elle se lit avec le panneau.

## Composants associés

- [HkRadio](./radio.md) — une couleur nommée d'un ensemble fixe.
- [HkCheckbox](./checkbox.md) — plusieurs interrupteurs indépendants sur une même surface.
- [HkSlider](./slider.md) — une valeur continue avec une piste visible.
- [HkInput](./input.md) — le champ dont la rangée hexadécimale est faite.
- [HkFormField](./form-field.md) — légende, contrôle et ligne de message autour d'un sélecteur.
- [HkSelect](./select.md) — une valeur choisie dans une liste plutôt que composée.
