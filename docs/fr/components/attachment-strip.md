---
title: Bande de pièces jointes
icon: paperclip
component:
  layer: layer2
  group: fields
  order: 140
  vue: HkAttachmentStrip
  rust: AttachmentStrip
---

# Bande de pièces jointes

`HkAttachmentStrip` est la rangée de pièces jointes du composeur, sous forme de composant purement présentatif : des tuiles multimédias pour les images et les vidéos, des puces compactes pour tout le reste, une superposition de progression d’envoi et une rangée d’actions centrée sur voile sombre (œil de prévisualisation + X de retrait) qui apparaît au survol, au focus clavier ou à un clic épinglé.

L’hôte possède chaque élément et l’envoi lui-même. La bande rend la liste qu’on lui donne et ne demande que deux choses par événements : `preview` signale l’appui sur l’œil (uniquement quand l’élément est prêt) et `remove` signale l’appui sur le X (toujours). Elle n’envoie rien, ne modifie rien et ne supprime rien.

- À utiliser partout où le composeur accepte des fichiers et où l’état d’envoi vit chez l’hôte — discussion, courrier, formulaire de rapport — pour que la rangée de tuiles, la progression et les actions restent une seule pièce standard au lieu d’une rangée dessinée à la main par produit.
- Pour une image unique et durable avec états de chargement et d’erreur, utilisez [HkImagePreview](./image-preview.md) ; pour la visionneuse plein cadre qu’ouvre une prévisualisation, utilisez [HkImageViewer](./image-viewer.md).
- Pour les commandes elles-mêmes, cette pièce s’appuie sur [HkIconButton](./icon-button.md) pour la paire d’actions et sur [HkProgressRing](./progress-ring.md) pour la progression d’envoi.

## Importer

```tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // AttachmentStrip, AttachmentStripItem
use hikari_components::prelude::*; // rsx!, VNode, EventHandler
```

La forme Rust est une fonction simple, `AttachmentStrip(AttachmentStripProps { ... })`. Chaque prop peut être omise dans `rsx!` ; `items` vaut par défaut la bande vide, si bien qu’un hôte peut la rendre sans rien configurer.

## Pour commencer

Fournissez la liste depuis l’état de l’hôte. L’œil ne fait que signaler ; l’hôte décide de ce que signifie « prévisualiser ». Le X signale l’identifiant, et un hôte qui veut supprimer filtre sa propre liste.

```hikari tsx
import { HkAttachmentStrip, type HkAttachmentStripItem } from "@celestia-island/hikari";
import { ref } from "vue";

const previewed = ref("");

export default {
  setup() {
    const items = ref<HkAttachmentStripItem[]>([
      { id: "photo", name: "photo.png", mediaType: "image/png", size: 1536, preview: "/photo.png" },
      { id: "clip", name: "clip.mp4", mediaType: "video/mp4", size: 2621440, preview: "/clip.mp4" },
      { id: "draft", name: "draft.png", mediaType: "image/png", size: 4096, preview: "/draft.png", progress: 40 },
      { id: "report", name: "report.pdf", mediaType: "application/pdf", size: 3221225472 },
    ]);

    return () => (
      <div style={{ display: "grid", gap: "12px", maxWidth: "560px" }}>
        <HkAttachmentStrip
          items={items.value}
          onPreview={(item: HkAttachmentStripItem) => { previewed.value = item.name; }}
          onRemove={(id: string) => { items.value = items.value.filter((entry) => entry.id !== id); }}
        />
        <p style={{ margin: 0, fontSize: "12px" }}>
          {previewed.value ? "Previewing " + previewed.value : "Click a tile to pin its actions, then press the eye."}
        </p>
      </div>
    );
  },
};
```

Quel que soit l’ordre de la liste, la rangée d’actions rend d’abord toutes les tuiles multimédias, puis les puces de fichier. La bande d’images reste ainsi stable et les fichiers se remplissent derrière elle.

## Tuiles multimédias et puces de fichier

Un élément prend une tuile multimédia quand son `mediaType` commence par `image/` ou `video/` ET qu’il porte une URL `preview`. Tout le reste — y compris un type MIME multimédia sans prévisualisation — prend la puce de fichier compacte.

- La tuile multimédia est un cadre de 72 par 48 pixels, bord arrondi et débordement coupé. Les images sont rendues en `<img>` ; les vidéos en `<video muted playsinline preload="metadata">` sous un voile noir centré de 25 % portant un glyphe de lecture de 16px.
- La puce de fichier est une ligne en interne : le nom (tronqué à 140px) puis la taille formatée en police à chasse fixe. Sa hauteur minimale de 24px est exactement ce dont le palier d’icône 16px a besoin pour son anneau de focus.
- Les tailles viennent de l’utilitaire partagé `formatBytes` : une puce affiche `1.5 KiB`, `2.5 MiB`, `3.0 GiB` comme le reste du kit de discussion.

## Progression et état prêt

`progress` va de 0 à 100 ; absent ou 100 signifie prêt. Pendant l’envoi d’un élément :

- la tuile multimédia couvre l’image d’un voile noir de 30 % et d’un anneau de progression centré de 20px (trait 2) ;
- la puce de fichier affiche un anneau en ligne de 14px avant le nom ;
- l’œil est désactivé et n’émet jamais `preview` ;
- le X de retrait reste actif et continue d’émettre `remove`.

L’état prêt est un simple seuil, pas une machine à états : `(item.progress ?? 100) >= 100`. Un hôte qui veut un état d’erreur doit peindre sa propre indication et laisser la rangée hors de cette logique.

## La rangée d’actions

Chaque tuile porte une rangée d’actions : une superposition pleine tuile (`position: absolute` et `inset: 0`) peinte d’un voile noir à 55 %, avec les deux boutons centrés sur les deux axes et un écart d’un demi-rem. La paire est toujours la même :

1. l’œil de prévisualisation (bouton d’icône fantôme), puis
2. le X de retrait (bouton d’icône fantôme).

Le palier vient de l’échelle hikari, jamais du siège : 24 sur la tuile multimédia de 48px et 16 sur la puce de fichier. La feuille du siège ne surcharge que l’ENCRE et le VOILE (`--hi-icon-button-icon-color`, `--hi-icon-button-icon-color-active`, `--hi-icon-button-bg-hover`, `--hi-icon-button-bg-active`), car la rangée est un voile sombre. La boîte, le glyphe et l’anneau de focus restent ceux du bouton d’icône standard, qui ne se redimensionne jamais dans une tuile.

## Révélation et épinglage

Au repos, la rangée est à `opacity: 0` avec `pointer-events: none`. Elle devient visible et interactive par :

- le survol de la tuile (appareils à pointeur) ;
- `:focus-within` (le focus clavier atteint le bouton de retrait même quand la rangée est transparente) ;
- le clic épinglé `.is-revealed` (les appareils tactiles n’ont pas de survol).

Un clic sur une tuile l’épingle ; un second clic la désépingle ; cliquer une autre tuile déplace l’épingle. Un clic n’importe où hors du composant l’efface, et le retrait de l’élément épinglé aussi. Un clic qui atterrit sur la rangée d’actions elle-même ne doit pas rebondir vers l’épingle : un bouton désactivé est en `pointer-events: none`, son appui vise donc la rangée, et le gestionnaire de tuile ignore tout ce qui est dans `.hk-attachment-strip-actions`.

## Le miroir Rust

`AttachmentStrip` est le miroir statique : mêmes tuiles, même ordre médias d’abord, même paire d’actions et mêmes superpositions de progression, sans envoi ni état. Il rend le cliché au repos par défaut ; passez `force_revealed` pour rendre chaque tuile avec `.is-revealed` (le cliché révélé), pour la documentation, les captures et les surfaces tactiles uniquement.

```hikari rust
let items = vec![
    AttachmentStripItem::new("photo", "photo.png", "image/png", 1536).preview("/photo.png"),
    AttachmentStripItem::new("clip", "clip.mp4", "video/mp4", 2621440).preview("/clip.mp4"),
    AttachmentStripItem::new("draft", "draft.png", "image/png", 4096)
        .preview("/draft.png")
        .progress(40.0),
    AttachmentStripItem::new("report", "report.pdf", "application/pdf", 3221225472),
];
rsx! {
    div { style: "display:grid;gap:12px;max-width:560px",
        AttachmentStrip {
            items: items.clone(),
            force_revealed: false,
            class: String::new(),
        }
        AttachmentStrip {
            items: items,
            force_revealed: true,
            class: String::new(),
        }
    }
}
```

Écarts par rapport à Vue (documentés, non accidentels) :

- `[D]` PAS DE MACHINE D’ÉPINGLAGE NI DE SURVOL. Vue possède `revealedId`, l’écouteur de clic sur le document et la chorégraphie clic/clic extérieur, et laisse le CSS révéler la rangée au survol et au focus. Le miroir n’a pas d’état par instance : il rend au repos ou avec `force_revealed` ; un hôte qui veut la rangée interactive pilote son propre état.
- `[D]` LE GLYPHE DE L’ŒIL EST UN BALISAGE INTERNE. hikari-icons n’a pas de membre Eye ; le miroir monte le même balisage lucide d’œil via `dangerous_inner_html` dans le slot du bouton d’icône (le précédent HkPasswordSurface).
- `[D]` LES TAILLES DE FICHIER suivent les chaînes `formatBytes` de Vue ; le formatage Rust arrondit les égalités décimales au pair, tandis que `toFixed` JavaScript arrondit loin de zéro (même texte pour toute entrée non litigieuse).
- `[D]` AUCUN PILOTAGE D’ÉLÉMENT MÉDIA. Le miroir écrit le balisage `<img>` et `<video>` sans jamais s’abonner aux événements de chargement ou de métadonnées : l’hôte possède les sources et l’envoi.

## Accessibilité

- Les deux boutons portent des noms localisés : `hikari::attachmentStrip.preview` (« Prévisualiser ») et `hikari::attachmentStrip.remove` (« Retirer »). L’œil est un vrai bouton `disabled` pendant l’envoi : les technologies d’assistance l’annoncent indisponible, et le bouton de retrait reste actif.
- Les utilisateurs du clavier atteignent la paire par `:focus-within`, qui révèle la rangée sans survol. Les boutons conservent l’anneau de focus du bouton d’icône standard.
- Le texte alternatif de l’image est le nom de l’élément. Le cadre vidéo est une parure de prévisualisation décorative : la paire d’actions porte les noms, et l’hôte fournit tout texte visible de durée ou d’état.
- Les anneaux de progression sont des `role="progressbar"` avec un `aria-valuenow` fourni par `HkProgressRing` : un élément en cours d’envoi annonce son pourcentage au lieu d’un voile muet.

## Composants associés

- [HkImagePreview](./image-preview.md) — la tuile d’image unique et durable avec états de chargement et d’erreur.
- [HkImageViewer](./image-viewer.md) — la surface plein cadre dans laquelle une prévisualisation peut s’ouvrir.
- [HkIconButton](./icon-button.md) — le bouton d’icône standard que porte la paire d’actions.
- [HkProgressRing](./progress-ring.md) — l’anneau derrière la superposition de progression d’envoi.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `items` | `Array as PropType<HkAttachmentStripItem[]>` | `() => []` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `preview` | `HkAttachmentStripItem` |
| `remove` | `string` |

### Rust

**Propriétés** — `AttachmentStrip`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `items` | `Vec<AttachmentStripItem>` | `[]` | Attachment rows — parent-owned upload state (Vue: `items`). |
| `force_revealed` | `bool` | `false` | Pin every tile action row open (Vue: hover / focus / the click pin; the mirror has no state, so this is the revealed snapshot). |
| `class` | `String` | `""` | Host class appended after `.hk-attachment-strip`. |
| `on_preview` | `Option<EventHandler<AttachmentStripItem>>` | `None` | The eye was pressed on a READY item (Vue: `preview` emit). |
| `on_remove` | `Option<EventHandler<String>>` | `None` | The X was pressed (Vue: `remove` emit; fires regardless of readiness). |

<!-- api:end -->
