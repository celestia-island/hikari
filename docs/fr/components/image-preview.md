---
title: Image Preview Aperçu
icon: images
component:
  layer: layer2
  group: fields
  order: 130
  vue: HkImagePreview
  rust: ImagePreview
---

# Image Preview Aperçu

`HkImagePreview` est la tuile de vignette avec ses trois états intégrés : un substitut miroitant et indicateur pendant que l'image charge, l'image elle-même une fois chargée, et un panneau d'image cassée avec un bouton Réessayer quand elle échoue. Avec `zoomable` (actif par défaut), la tuile est un bouton qui ouvre la vue pleine taille, et la tuile entière ne porte l'affordance d'agrandissement qu'une fois les pixels réellement levés.

- Recourez-y partout où une vignette peut échouer — URL distantes, téléversements d'utilisateurs, fonds d'écran de thème — pour qu'une image cassée dégénère en panneau honnête plutôt qu'en boîte vide.
- Pour une image qui fait simplement partie de la mise en page (un avatar, un logo), utilisez [HkImage](./image.md) ; pour une visionneuse plein écran sur une galerie, utilisez [HkImageLightbox](./image-lightbox.md).
- Vue embarque sa propre visionneuse plein écran dans la tuile ; le miroir Rust rapporte la demande à la place — voir les notes `[D]` ci-dessous.

## Importation

```tsx
import { HkImagePreview, type ImagePreviewObjectFit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // ImagePreview, ImagePreviewStatus, ImagePreviewObjectFit
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `ImagePreview(ImagePreviewProps { … })`. Chaque prop peut être omise dans `rsx!` ; `src` et `alt` valent ici des chaînes vides par défaut, parce que les props Rust doivent être constructibles sans argument (Vue déclare `src` obligatoire).

`[D]` Les états sont contrôlés en Rust. Vue garde `status` et l'`attempt` de nouvelle tentative dans des refs ; tairitsu 0.5.22 n'a pas d'état de composant par instance, donc le miroir prend `status: ImagePreviewStatus` comme prop, rapporte les événements `load` / `error` propres à l'image par `on_load` / `on_error`, et laisse l'hôte le basculer.

## Chargement, chargée et erreur

L'état initial est `loading` : l'`<img>` est monté mais marqué `.is-pending` (atténué), et la surcouche montre le petit indicateur par-dessus le squelette que dessine la feuille. Sur `load`, la tuile passe à `loaded` — la classe en attente tombe et, avec `zoomable` actif, la tuile devient `role="button"` avec `tabindex="0"`. Sur `error`, l'`<img>` est entièrement retiré de l'arbre, pour qu'une nouvelle tentative ne puisse pas être un rejeu de l'élément cassé : le glyphe d'image cassée, le texte localisé « Couldn't load image » et un bouton Réessayer ghost le remplacent, et l'émission `error` se déclenche une fois par échec.

`ratio` est une valeur CSS d'`aspect-ratio` qui façonne la tuile (`16 / 9` par défaut) et `objectFit` vaut `cover` (par défaut) ou `contain`. Un changement de `src` remet l'état à `loading` ; une tuile à `zoomable` faux ne devient jamais un bouton et n'ouvre jamais rien.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", maxWidth: "560px" };

export default () => (
  <div style={row}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onError={() => {}}
      onOpen={() => {}}
    />
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Contained, not zoomable"
      ratio="1 / 1"
      objectFit="contain"
      zoomable={false}
    />
    <HkImagePreview src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="One transparent pixel" ratio="4 / 3" />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(3,1fr);gap:12px;max-width:560px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Atlas cover".to_string(),
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Contained, not zoomable".to_string(),
            ratio: "1 / 1".to_string(),
            object_fit: ImagePreviewObjectFit::Contain,
            zoomable: false,
            status: ImagePreviewStatus::Loaded,
        }
        ImagePreview {
            src: String::new(),
            alt: "Broken source".to_string(),
            ratio: "4 / 3".to_string(),
            status: ImagePreviewStatus::Error,
        }
    }
}
```

La carte Rust est peinte depuis les props que vous passez : les deux premières sont `Loaded` (la première est aussi un bouton, la seconde non), la troisième est `Error` et montre le panneau de nouvelle tentative sans aucun `<img>`. Rien n'est récupéré pendant le rendu et aucun gestionnaire ne s'exécute — ce qui est exactement ce qui rend la capture déterministe.

## Nouvelle tentative et le canal de rechargement

En Vue, Réessayer remet l'état à `loading` et incrémente un compteur interne `attempt` ; l'`<img>` est indexé par `src` plus ce compteur, si bien qu'il est détruit et recréé, ce qui fait redemander l'URL au navigateur au lieu de rejouer l'échec en cache. Ce détail compte : retenter après une panne réseau passagère ne fonctionne que parce que l'élément est neuf.

`[D]` tairitsu n'a pas de diff d'enfants indexés pour forcer cette recréation, donc le miroir prend `attempt` comme prop et ajoute un paramètre de requête `hk-retry` à l'URL — la même intention « va vraiment la rechercher », visible dans le DOM. Les URL opaques (`data:`, `blob:`, un fragment `#` nu) ne peuvent pas porter de requête et sont laissées intactes, si bien qu'une URL de données ne peut pas être retentée par ce canal. `on_retry` rapporte la pression ; l'hôte incrémente `attempt` et remet `status` à `loading`.

```hikari rust
rsx! {
    div { style: "display:grid;grid-template-columns:repeat(2,1fr);gap:12px;max-width:420px",
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "First attempt".to_string(),
            status: ImagePreviewStatus::Loaded,
            attempt: 0,
        }
        ImagePreview {
            src: "https://picsum.photos/seed/atlas/640/360".to_string(),
            alt: "Retried".to_string(),
            status: ImagePreviewStatus::Error,
            attempt: 2,
        }
    }
}
```

La seconde tuile montre le panneau d'erreur, et l'URL qu'elle *demanderait* est le `src` plus `&hk-retry=2` — l'état d'erreur cache l'`<img>`, donc le paramètre n'est visible qu'une fois que l'hôte remet `status`. `ratio` est passé comme valeur CSS brute, et une valeur vide omet entièrement l'attribut style (Vue ne rend aucune déclaration pour `aspect-ratio: ""`).

## Interaction

Cliquer une tuile chargée et zoomable ouvre la visionneuse plein écran embarquée de Vue et émet `open` ; Entrée et Espace font de même au clavier, et les deux appellent `preventDefault` d'abord. La carte ci-dessous garde l'état de zoom dans le parent pour que l'émission soit visible : la tuile elle-même ne fait que demander.

```hikari tsx
import { HkImagePreview } from "@celestia-island/hikari";
import { ref } from "vue";

const opened = ref(0);

export default () => (
  <div style={{ display: "grid", gap: "12px", maxWidth: "420px" }}>
    <HkImagePreview
      src="https://picsum.photos/seed/atlas/640/360"
      alt="Atlas cover"
      ratio="16 / 9"
      onOpen={() => { opened.value += 1; }}
      onError={() => {}}
    />
    <p style={{ margin: 0, fontSize: "12px" }}>Opened {opened.value} time(s) — click the tile, or focus it and press Enter.</p>
  </div>
);
```

`[D]` La tuile Rust ne monte pas de visionneuse plein écran : un miroir ne peut pas posséder l'état `lightboxOpen` que Vue garde à côté de la tuile. Les deux chemins gardés (clic et Entrée/Espace, chacun conditionné à `zoomable && status == Loaded`) rapportent par `on_open`, et c'est votre hôte qui monte [HkImageLightbox](./image-lightbox.md) avec son propre `open`. L'habillage propre à la tuile — curseur, `role`, `tabindex`, `aria-label`, anneau de focus — est inchangé.

## Accessibilité

- La tuile ne devient un bouton qu'une fois qu'elle peut réellement être agrandie : `role="button"`, `tabindex="0"` et le nom accessible de la clé i18n `hikari::imagePreview.enlarge` (« View larger ») sont présents dans l'état `loaded` avec `zoomable` actif, et absents sinon. Le miroir Rust les émet depuis la même garde, si bien qu'une tuile `zoomable: false` ne laisse ni rôle, ni étape de tabulation, ni nom derrière elle.
- Entrée et Espace sont gérés explicitement sur la tuile et tous deux font `preventDefault` avant d'ouvrir, pour que le navigateur ne fasse pas aussi défiler sur Espace.
- `alt` est l'alternative textuelle de l'image et doit être signifiant — le nom de la tuile est le libellé « View larger », mais l'`<img>` dedans porte encore `alt` pour les technologies d'assistance. Un `alt` vide rend l'image décorative et ne laisse que le nom du bouton.
- Les changements d'état sont visibles, pas parlés : l'indicateur et le panneau d'erreur ne portent aucun `aria-live`, donc un échec de chargement n'est annoncé que si l'utilisateur explore déjà la tuile. Annoncez vous-même les échecs (une notification ou une ligne de statut) quand ils comptent.
- Réessayer est un vrai bouton dans la tuile — atteignable à la tabulation une fois que la tuile montre l'état d'erreur, moment où la tuile elle-même n'est plus un bouton.

## Composants associés

- [HkImage](./image.md) — l'élément d'image simple, quand il n'y a aucun habillage de chargement ou d'erreur à posséder.
- [HkImageLightbox](./image-lightbox.md) — la visionneuse pleine taille à laquelle la tuile Rust remet son `on_open`.
- [HkFileField](./file-field.md) — le champ qui choisit le fichier qu'un aperçu d'image montre ensuite.
- [HkSkeleton](./skeleton.md) — la primitive de substitut derrière l'état de chargement.
- [HkSpinner](./spinner.md) — le petit indicateur que dessine la surcouche de chargement.
- [HkSliderField](./slider-field.md) — la ligne vivante de la famille des champs, quand l'aperçu repose à côté d'une valeur modifiable.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `src` | `String` | — | ✓ |
| `alt` | `String` | `""` | — |
| `ratio` | `String` | `"16 / 9"` | — |
| `zoomable` | `Boolean` | `true` | — |
| `objectFit` | `String as PropType<ImagePreviewObjectFit>` | `"cover"` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `open` | — |
| `error` | — |

### Rust

**Propriétés** — `ImagePreview`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `src` | `String` | `""` | Image URL (Vue: `src`, required there; empty string = unset). |
| `alt` | `String` | `""` | Alternate text (Vue default `""`). |
| `ratio` | `String` | `IMAGE_PREVIEW_DEFAULT_RATIO.to_string()` | CSS aspect-ratio value shaping the tile (Vue default `"16 / 9"`). |
| `zoomable` | `bool` | `true` | Click / Enter / Space open the enlarge affordance (Vue default true). |
| `object_fit` | `ImagePreviewObjectFit` | `ImagePreviewObjectFit::Cover` | `object-fit` for the thumbnail (Vue default `cover`). |
| `status` | `ImagePreviewStatus` | `ImagePreviewStatus::Loading` | Load state (Vue's internal `status` ref; controlled here). |
| `attempt` | `u32` | `0` | Retry counter (&#91;D&#93; reload channel): 0 requests `src` verbatim, later values append a `hk-retry` query parameter. |
| `class` | `String` | `""` | Host class appended after the `.hk-image-preview*` family. |
| `on_load` | `Option<EventHandler<()>>` | `None` | The image finished loading (the host flips `status` to loaded). |
| `on_error` | `Option<EventHandler<()>>` | `None` | The image failed (the host flips `status` to error). |
| `on_retry` | `Option<EventHandler<()>>` | `None` | Retry pressed (the host resets `status` and bumps `attempt`). |
| `on_open` | `Option<EventHandler<()>>` | `None` | The tile asked to enlarge (Vue's `open` emit; the host mounts the lightbox — see the header's &#91;D&#93;). |

<!-- api:end -->
- [HkFilePickerField](./file-picker-field.md) — une page sœur de la famille des champs à la même surface à deux faces.
- [HkFileBrowserDialog](./file-browser-dialog.md) — une page sœur de la famille des champs à la même surface à deux faces.
