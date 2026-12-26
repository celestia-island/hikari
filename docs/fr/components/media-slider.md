---
title: Curseur multimédia
icon: audio-lines
component:
  layer: layer3
  group: media-viewer
  order: 622
  vue: HkMediaSlider
  rust: MediaSlider
  parent: media-player
---

# MediaSlider Curseur multimédia

- Recourez-y directement quand une valeur est une position dans le temps ou un niveau, et que la grammaire visuelle doit correspondre au lecteur : un curseur de navigation au-dessus d'un curseur de flux côté serveur, un aperçu à un ratio fixe, un remplissage en lecture seule.
- Pour un curseur numérique d'usage général avec libellé de formulaire et flèches clavier, la bibliothèque a son propre curseur ; cette piste est réglée pour le média — pas de rangée de libellé, pas de graduation, et une géométrie de rail bâtie autour d'un curseur de 12 px.
- La barre qui le compose est [MediaControlBar](./media-control-bar.md) ; le visualiseur qui repose au-dessus du lecteur audio est [MediaVisualizer](./media-visualizer.md).

## Importation

```tsx
import { HkMediaSlider } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // MediaSlider, MediaSliderSize
use hikari_components::prelude::*; // MediaSliderProps, rsx!, VNode
```

Vue exige `ratio` ; `ratioEnd`, `buffered`, `disabled`, `ariaLabel` et `size` sont facultatifs. La forme Rust est une fonction ordinaire, `MediaSlider(MediaSliderProps { … })`, où `size` est `MediaSliderSize::{Md, Sm}` (md par défaut) et `ratio` vaut `0.0` par défaut parce que chaque prop Rust doit être constructible sans argument.

## Le rail et les deux remplissages

Le rail dessinable est en retrait du rayon du curseur — 6 px, parce que le curseur fait 12 px à toutes les tailles — à chaque extrémité, par la variable en ligne `--hk-media-slider-rail-inset`. C'est ce qui fait reposer un curseur garé à 0 ou 1 **sur** le bout du rail au lieu de pendre au-delà ; les deux remplissages sont eux aussi des pilules aux deux bouts, assorties aux extrémités arrondies du rail.

Le remplissage et la voie tampon se dessinent en `calc(F% - Npx)` et le curseur en `calc(F% ± Npx)` — un développement linéaire de `inset + (100% - 2·inset)·f` qui garde la géométrie exacte sans lectures de mise en page.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.42} buffered={0.6} ariaLabel="Seek" />
    <HkMediaSlider ratio={0.42} ariaLabel="Seek" />
    <HkMediaSlider ratio={1} ariaLabel="Seek" />
    <HkMediaSlider ratio={0} ariaLabel="Seek" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.42, buffered: 0.6, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.42, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 1.0, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.0, aria_label: Some("Seek".to_string()) }
    }
}
```

Les quatre pistes ci-dessus sont les extrémités et un point intérieur : tamponné et joué, joué seul, garé à la fin, garé au début. Rien n'est borné au rendu — Vue peint `ratio * 100` % tel quel et laisse le bornage au chemin du pointeur et au lecteur qui possède la valeur — donc un ratio hors de `0..1` doit être corrigé par l'appelant, pas par ce composant.

## Taille, désactivation et valeur accessible

`size` vaut `"md"` (la hauteur de la barre de navigation) ou `"sm"` (celle de l'échelle de volume) ; il atterrit comme `data-size` sur la racine et la feuille fait le reste. `disabled` ajoute `is-disabled` et rend chaque gestionnaire de pointeur inerte. `ariaLabel` nomme la piste — la barre passe « Seek » ou « Volume » — et la valeur est toujours exposée en pourcentage : `aria-valuenow` vaut `Math.round(ratio * 100)` entre `aria-valuemin="0"` et `aria-valuemax="100"`.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "420px" };

export default () => (
  <div style={column}>
    <HkMediaSlider ratio={0.35} size="md" ariaLabel="Seek" />
    <HkMediaSlider ratio={0.35} size="sm" ariaLabel="Volume" />
    <HkMediaSlider ratio={0.35} disabled ariaLabel="Seek" />
    <HkMediaSlider ratio={0.5} ariaLabel="Stream position" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:420px",
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Md, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.35, size: MediaSliderSize::Sm, aria_label: Some("Volume".to_string()) }
        MediaSlider { ratio: 0.35, disabled: true, aria_label: Some("Seek".to_string()) }
        MediaSlider { ratio: 0.5, instance_key: "stream-position".to_string(), aria_label: Some("Stream position".to_string()) }
    }
}
```

`[D]` La piste Rust ajoute un prop que Vue n'a pas : `instance_key` enregistre le glisser dans un ensemble au niveau du module, pour que deux curseurs d'une même page ne partagent jamais un glisser — un glisser de navigation qui passe sur la barre de volume ne doit pas émettre de ratios de volume. Vue n'en a pas besoin parce que chaque instance garde son propre drapeau dans une fermeture.

## Glisser, et où le pointeur peut aller

Vue capture le pointeur à la pression et suit `pointermove` / `pointerup` / `pointercancel` sur `window`, si bien qu'un glisser qui sort de la piste continue d'émettre jusqu'au relâchement. Le miroir lie la famille **souris** sur la racine (`mousedown` / `mousemove` / `mouseup`), parce qu'un composant là-bas ne peut pas posséder d'écouteurs de fenêtre ; les conséquences sont énoncées plutôt que cachées : un glisser qui quitte la piste cesse d'émettre jusqu'au retour du pointeur, un relâchement hors de la piste est récupéré depuis l'état du bouton (`buttons == 0` termine le glisser), et un écran tactile ne produit aucune séquence `mousemove`, donc **le glisser tactile n'est pas disponible** — un appui navigue encore.

Le ratio résultant se calcule depuis le rail mesuré, et non depuis le rapport à la largeur de l'élément : `ratioFrom(clientX)` en Vue, `media_slider_ratio_from_pointer` en Rust, les deux bornant dans `0..1` et les deux ne répondant rien pour un rail trop fin pour être mesuré au lieu d'inventer une position.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "420px" };
const position = ref(0.25);

export default () => (
  <div style={wrap}>
    <HkMediaSlider
      ratio={position.value}
      buffered={0.8}
      ariaLabel="Stream position"
      onUpdate:ratio={(ratio: number) => { position.value = ratio; }}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>{Math.round(position.value * 100)}%</p>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:12px;width:420px",
        MediaSlider {
            instance_key: "stream-position".to_string(),
            ratio: 0.25,
            buffered: 0.8,
            aria_label: Some("Stream position".to_string()),
            on_update_ratio: Some(event_handler(move |ratio: f64| { let _ = ratio; })),
        }
        p { style: "margin:0;font-size:13px", "25%" }
    }
}
```

`update:ratio` se déclenche sur la pression elle-même puis en continu pendant le glisser, pour que l'hôte puisse naviguer en direct. `ratio` est contrôlé dans les deux formes : le curseur ne déplace jamais son propre remplissage, il rapporte le ratio et l'hôte le réécrit — et c'est aussi pourquoi l'`on_update_ratio` du couple Rust ci-dessus est tout le contrat d'interaction.

**Limite de capture.** Une barrière Rust dessine l'image fixe du ratio qu'on lui a remis et n'exécute rien ; la fermeture `on_update_ratio` du couple ci-dessus n'est jamais invoquée, et une capture ne peut pas montrer un glisser en cours.

## Forme intervalle : deux poignées sur une plage

Passez `ratioEnd` et la piste devient un intervalle : une bande de sélection plus claire remplit le rôle du remplissage, et deux poignées focalisables — « début » et « fin » — apparaissent à `ratio` et `ratioEnd`. Glisser une poignée ne franchit jamais l'autre : le début s'arrête à la fin, la fin au début. Un appui sur la piste saisit l'extrémité la plus proche. Les flèches déplacent l'extrémité focalisée de 5 % (1 % avec Maj). Sans `ratioEnd`, le contrat à poignée unique ci-dessus reste intact.

```hikari tsx
import { HkMediaSlider } from "@celestia-island/hikari";
import { ref } from "vue";

export default () => {
  const from = ref(0.2);
  const to = ref(0.8);
  return (
    <div style={{ width: 320 }}>
      <HkMediaSlider
        ratio={from.value}
        ratioEnd={to.value}
        ariaLabel="Segment"
        onUpdate:ratio={(v) => (from.value = v)}
        onUpdate:ratioEnd={(v) => (to.value = v)}
      />
    </div>
  );
};
```

C'est la forme sur laquelle repose un segment média (une plage `from–to` avec une note) ; le lecteur expose l'horloge contre laquelle les deux extrémités se lisent — voir [MediaPlayer](./media-player.md).

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `ratio` | `Number` | — | ✓ |
| `ratioEnd` | `Number` | `undefined` | — |
| `buffered` | `Number` | `0` | — |
| `disabled` | `Boolean` | `false` | — |
| `ariaLabel` | `String` | `undefined` | — |
| `size` | <code>String as () =&gt; "md" &#124; "sm"</code> | `"md"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:ratio` | `number` |
| `update:ratioEnd` | `number` |

### Rust

**Propriétés** — `MediaSlider`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `instance_key` | `String` | `""` | Registry slot for the drag flag — one entry per slider instance (see the module header's state contract). |
| `ratio` | `f64` | `0.0` | Controlled position across the track, `0..1` (required upstream; `0.0` here because Rust props need a `Default`). |
| `buffered` | `f64` | `0.0` | Secondary (buffered) fill behind the played fill, `0..1`; the bar is only rendered above zero, exactly like Vue. |
| `ratio_end` | `Option<f64>` | `None` | The end of a selected range; `Some` turns the track into the range form (two thumbs and a selection band instead of the fill), exactly like Vue's `ratioEnd`. |
| `disabled` | `bool` | `false` | — |
| `aria_label` | `Option<String>` | `None` | `aria-label` (Vue: `ariaLabel`); omitted when `None`. |
| `size` | `MediaSliderSize` | `MediaSliderSize::Md` | — |
| `class` | `String` | `""` | Vue attribute fallthrough onto the root `<div>`: the control bar's `.hk-media-controls-seek` / `.hk-media-controls-vol` hooks ride here. |
| `on_update_ratio` | `Option<EventHandler<f64>>` | `None` | Emitted continuously while dragging (Vue: `update:ratio`). |
| `on_update_ratio_end` | `Option<EventHandler<f64>>` | `None` | Emitted while the END thumb of a range moves (Vue: `update:ratioEnd`). |

<!-- api:end -->

## Accessibilité

- La racine de la piste simple est `role="slider"` avec `aria-valuemin="0"`, `aria-valuemax="100"` et un `aria-valuenow` dérivé du ratio, nommée par `ariaLabel` quand il est passé et sans nom sinon — passez toujours un libellé. Sous la forme intervalle la racine est `role="group"` et les valeurs vivent sur les deux poignées.
- `tabindex` vaut `-1` sur la piste simple : la piste est une surface de pointeur, **pas** une étape de tabulation, et elle n'a aucun pas aux flèches. Sous la forme intervalle, les deux poignées SONT des étapes de tabulation (`tabindex="0"`, `role="slider"`) et prennent les flèches — sauf en `disabled`, qui les retire toutes deux. Un utilisateur au clavier atteint sinon la même intention par les boutons de la barre propriétaire, ou par les contrôles de l'hôte.
- `disabled` s'exprime par la classe `is-disabled` plus des gestionnaires inertes ; un `div` n'a pas d'état désactivé natif et le composant ne pose aucun `aria-disabled`, donc un lecteur d'écran entend la piste comme active — un hôte qui désactive une piste devrait aussi en expliquer la raison à côté.
- La voie tampon est décorative : elle ne porte ni texte, ni rôle, ni nom accessible, donc un lecteur d'écran n'entend que la position jouée — qui est la position que l'utilisateur contrôle.
- Sur la piste simple le curseur est une décoration dessinée par la feuille — sans rôle, sans nom, sans valeur (la piste les porte) ; la valeur que l'utilisateur entend est le pourcentage `aria-valuenow`, pas la géométrie en pixels. Sous la forme intervalle les deux poignées sont de vrais contrôles `role="slider"` avec leurs propres noms et valeurs.

## Composants associés

- [MediaControlBar](./media-control-bar.md) — les commandes qui montent cette piste deux fois, comme barre de navigation et comme échelle de volume.
