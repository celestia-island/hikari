---
title: File Upload (legacy) Téléversement de fichier
icon: upload
component:
  layer: layer2
  group: fields
  order: 100
  rust: FileUpload
---

# File Upload (legacy) Téléversement de fichier

`FileUpload` est une surface Rust héritée : une boîte de dépôt en pointillés autour d'un `<input type="file">` natif transparent, avec un grand glyphe de téléversement, une ligne de texte et une liste facultative des noms choisis. Il est conservé pour que les pages Rust existantes continuent de compiler — le nouveau code devrait recourir à [HkFileField](./file-field.md), qui a un pendant Vue et tout l'habillage de champ.

- Recourez-y seulement pendant la migration d'une page Rust qui dessine déjà cette forme. Sur une nouvelle surface, utilisez [HkFileField](./file-field.md) : une légende, une ligne de message, un bouton d'effacement et le même input natif caché, avec un comportement documenté des deux côtés.
- Il n'a **aucun pendant Vue** : aucun `HkFileUpload` n'existe dans le barillet Vue, donc il n'y a pas d'exemple TSX en direct sur cette page et pas de moitié Vue à laquelle comparer le composant Rust.
- L'affordance dit « Click or drag file to upload », mais seule la moitié clic est réelle aujourd'hui — voir la note sur le dépôt ci-dessous.
- Pour une chaîne de chemin plutôt qu'un fichier, utilisez [HkFilePickerField](./file-picker-field.md).

## Importation

```rust
use hikari_components::*;          // FileUpload, FileUploadStatus
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

Le composant est une fonction ordinaire, `FileUpload(FileUploadProps { … })`, et chaque champ peut être omis dans `rsx!`. Il ne prend ni `id`, ni `label`, ni ligne de message — le texte dans la boîte est `upload_text`, et les seuls canaux de rapport sont `on_files` et `on_error`.

## La boîte, le texte et la liste d'aperçu

La boîte est `.hk-file-upload` (une bordure en pointillés de 2 px, 2 rem de marge intérieure, contenu centré) dans une `.hk-file-upload-wrapper` qui prend toute la largeur ; `class` et `style` sont ajoutées à cette enveloppe, pas à la boîte. Le contenu est un `Icon { MdiIcon::Upload }` à 32, la ligne `upload_text`, et — tant que `show_preview` est actif et que des fichiers ont été enregistrés — une ligne `.hk-file-upload-file` par nom.

`accept` est une chaîne ordinaire sur l'input natif (vide par défaut, donc aucun filtre), `multiple` est transmis à l'input, et `max_size` (10 Mo par défaut) est déclaré sur les props mais jamais lu : rien dans le composant ne compare de taille. Les noms de l'aperçu sont exactement ce que contenait la valeur `change` de l'input, découpée sur les virgules.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            accept: ".csv,.json".to_string(),
            multiple: true,
            show_preview: true,
            upload_text: "Click or drag a CSV export".to_string(),
        }
    }
}
```

La carte est une image fixe, donc la liste d'aperçu est absente : les noms sont enregistrés par le gestionnaire de changement, et une capture n'en exécute jamais. Ce que la carte montre, c'est la phrase que produit le texte.

## L'énumération d'état et le canal de rapport

`FileUploadStatus` a cinq variantes — `Idle` (par défaut), `Dragging`, `Uploading`, `Success`, `Error` — et chacune correspond à une classe modificatrice sur la boîte (`.hk-file-upload-dragging`, `-uploading`, `-success`, `-error`). Une seule d'entre elles est jamais atteinte par le composant lui-même : un changement non vide pose `Success`. `Uploading`, `Error` et l'`on_error` de la ressource sont de la surface déclarée qu'aucun chemin de code n'écrit, donc traitez-les comme inatteignables tant que quelque chose ne les pose pas.

`[D]` **La moitié dépôt est délibérément retirée sur cet hôte.** La zone liait autrefois `dragover` / `dragleave` / `drop`, mais la colle du navigateur route chaque événement `drag*` par le canal générique, dont la charge utile ne porte que la chaîne de type — les gestionnaires typés ne s'exécutaient jamais, et `DataTransfer.files`, seule source des noms déposés, n'est pas sur ce canal. Le retirer a été la décision : une mise en avant qui invite à un dépôt qu'elle ne peut pas honorer annonce une affordance que le composant ne peut pas satisfaire, et le défaut du navigateur (naviguer vers le fichier déposé) est au moins honnête. C'est pourquoi `FileUploadStatus::Dragging` et la règle `.hk-file-upload-dragging` sont inatteignables, et pourquoi le texte par défaut dit encore « Click or drag file to upload ».

Le canal de rapport est un seul `ChangeEvent` : la valeur est découpée sur les virgules, rognée et filtrée, puis remise à `on_files` comme `Vec<String>` en même temps que la liste d'aperçu est stockée. Un changement à valeur vide sort tôt — rien n'est enregistré, rien n'est rapporté.

```hikari rust
rsx! {
    div { style: "max-width:420px",
        FileUpload {
            upload_text: "Attach the signed pages".to_string(),
            multiple: true,
            show_preview: false,
        }
    }
}
```

Avec `show_preview: false`, la boîte ne garde que le glyphe et la ligne, ce qui est la forme à utiliser quand votre propre liste vit hors du composant.

## Interaction et le remplacement

Il n'y a rien d'interactif à démontrer sur cette page — le composant n'a **aucune** moitié Vue, et une capture Rust n'exécute rien, donc une barrière TSX ici n'aurait rien contre quoi compiler. Le comportement à connaître est le chemin `change` : l'opérateur presse la boîte (l'input transparent la remplit), le navigateur ouvre son sélecteur, la valeur de changement arrive comme un faux chemin, et le composant rapporte ces chaînes brutes, pas des noms de feuille. `[D]` [HkFileField](./file-field.md) couvre mieux le même terrain : il récupère les noms de feuille depuis le faux chemin (`picked_files_from_change_value`), il dessine une légende et une ligne de message, il offre un bouton d'effacement et un résumé de sélection, et il est miré en Vue.

```hikari rust
rsx! {
    div { style: "display:grid;gap:16px;max-width:420px",
        FileUpload {
            upload_text: "Legacy zone".to_string(),
        }
        FileField {
            id: Some("replacement".to_string()),
            label: Some("Replacement".to_string()),
            hint: Some("The mirrored field: caption, message line, clear button.".to_string()),
            accept: Some(".csv,.json".to_string()),
        }
    }
}
```

La seconde boîte de la carte est le remplacement côte à côte — le même input natif caché sous un champ documenté.

## Accessibilité

- Le `<input type="file">` natif est l'élément interactif : il est positionné en absolu pour couvrir la boîte à `opacity: 0`, si bien qu'il est atteignable à la tabulation, à Entrée et à Espace avec la sémantique de sélecteur de fichiers du navigateur. Il n'y a aucun élément `label`, aucune légende et aucun `aria-label` dans le balisage — le texte visible est un `<p>` hors de l'input, et les technologies d'assistance n'en tirent aucun nom.
- La zone qu'il couvre est en `pointer-events: none`, ce qui garde le clic sur l'input ; le glyphe et le texte ne sont donc pas des cibles séparées.
- Le glyphe de téléversement est un `Icon` sans alternative textuelle, et les lignes d'aperçu sont de simples `div` sans sémantique de liste.
- Le texte promet un dépôt que le composant ne gère pas, ce qui est un problème de formulation autant que de comportement — passez votre propre `upload_text` si la promesse compte.
- Il n'y a aucune annonce d'erreur, d'indication ni d'occupation : `on_error`, `Uploading` et `Error` sont inatteignables, et rien n'écrit d'`aria-live`.

## Composants associés

- [HkFileField](./file-field.md) — le remplacement : miré, avec légende, ligne de message et bouton d'effacement.
- [HkFilePickerField](./file-picker-field.md) — quand la valeur est un chemin plutôt qu'un fichier.
- [HkFileBrowserDialog](./file-browser-dialog.md) — quand le fichier vit sur un système de fichiers distant.
- [HkInput](./input.md) — le champ textuel ordinaire, quand rien n'est téléversé.

<!-- api:start -->
## API

### Rust

**Propriétés** — `FileUpload`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `multiple` | `bool` | `false` | — |
| `accept` | `String` | `""` | — |
| `max_size` | `usize` | `10485760` | — |
| `show_preview` | `bool` | `true` | — |
| `upload_text` | `String` | `"Click or drag file to upload".to_string()` | — |
| `class` | `String` | `""` | — |
| `style` | `String` | `""` | — |
| `on_files` | `Option<EventHandler<Vec<String>>>` | `None` | — |
| `on_error` | `Option<EventHandler<String>>` | `None` | — |

<!-- api:end -->
