---
title: Cloche de notifications
icon: bell-dot
component:
  layer: layer3
  group: status-feedback
  order: 110
  vue: HkNotificationBell
---

# NotificationBell Cloche de notifications

`HkNotificationBell` est le déclencheur en forme de cloche et le panneau du centre de notifications comme **une seule composition**. C'est un bouton à icône d'échelon d'habillage portant le point de non-lu, plus un popover qui liste tout ce que le journal de notifications a enregistré — une notification écartée, une porte bloquante résolue, un épisode d'alerte d'urgence, une puce persistante enregistrée par l'hôte — avec par ligne une affordance de copie, d'écartement et de restauration, et un pied « Clear all ».

- Recourez-y une fois par coquille d'application, dans la rangée de boutons en haut à droite : c'est la surface qui répond à « ai-je raté quelque chose ».
- Le journal lui-même est `useNotificationCenter` — la moitié de stockage de la famille des notifications. La cloche n'en est qu'une vue, pas la source des enregistrements.
- Le placement appartient à l'hôte : l'emplacement de référence de la famille est une cloche dans le groupe d'actions en haut à droite, à gauche de l'engrenage des réglages, jamais un bouton du corps de page. Le travail propre au composant est le déclencheur, le point et le corps du panneau.
- Ce composant est **Vue uniquement** — il n'y a aucun miroir Rust de la cloche, du popover ni du journal dans la crate de composants.

## Importation

```tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
```

`HNotificationBell` n'a exactement qu'un prop, `aboveChrome` (`false` par défaut) : passez `isNative()` quand la cloche est montée **sur** la bande de légende de fenêtre de l'hôte, pour que le panneau se peigne dans la couche au-dessus de la barre de titre (`#hk-top-root` / `--hk-z-top-layer`) au lieu d'être enterré par la rangée à laquelle il pend. Une face navigateur n'a pas de bande de légende et garde le défaut.

## Sémantique de lecture : ouvrir le panneau est le reçu

Le point répond à « ai-je raté quelque chose », pas à « y a-t-il quelque chose à l'écran ». Ouvrir le panneau marque tout le journal comme lu, et c'est la seule chose qui efface le drapeau de non-lu — il n'y a pas de « marquer comme lu » par ligne ni de commande explicite. La cloche compose la marque dans le déclencheur lui-même : `dot` actif, `dotVariant="primary"`, et `dotLabel` (« Unread notifications ») présent seulement tant que le compte est au-dessus de zéro, si bien que le nom accessible du bouton grandit exactement quand la marque est réelle.

Le déclencheur est un bouton à icône ghost d'échelon d'habillage dimensionné par `useChromeActionSize()`, pour qu'il se lise comme une rangée avec les boutons de recherche et de réglages. Son nom accessible est « Notifications », il déclare `aria-haspopup="dialog"` et il tient `aria-expanded` synchronisé avec le panneau.

Les enregistrements sont **sans rejeu** : une entrée de journal est un enregistrement de ce qui a été montré, pas une nouvelle levée vivante. Les actions des notifications sont des fermetures de l'appelant et ne sont jamais rejouées. La seule exception est une alerte d'urgence reportée, dont l'entrée porte un vrai chemin `onResummon` — câblé par `useEmergencyAlert` et libellé avec le « Show again » propre à la famille d'urgence.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:sync", kind: "custom", tone: "success", title: "Workspace synced" });
recordNotification({ id: "demo:quota", kind: "custom", tone: "warning", title: "Quota almost spent", code: "QUOTA_80", detail: "82% of the monthly quota is used." });
recordNotification({ id: "demo:api", kind: "custom", tone: "error", title: "API request failed", code: "E_TIMEOUT", detail: "The member list answered after 30s." });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

L'exemple enregistre trois entrées au niveau du module pour que le panneau ait du contenu dès son ouverture ; `id`, `kind`, `tone` et `title` sont les seuls champs obligatoires d'un enregistrement, et chaque autre champ prend une valeur par défaut.

## Lignes : teinte, groupement et puce d'état

Le panneau trie du plus récent au plus ancien, et son corps a une ligne par **message distinct** plutôt qu'une par enregistrement. Les lignes sont groupées par teinte + titre + code + détail, et le membre le plus récent est la face du groupe — son heure, son état, ses actions. Un groupe de plus d'un enregistrement porte une pastille de décompte sur le glyphe de teinte.

La pastille de décompte vaut le coup d'œil, parce qu'elle est écrite pour les deux publics : le plafond visible est `99+` et il est `aria-hidden`, tandis qu'un second span réservé aux lecteurs d'écran dit le couple complet (« 3 msgs »). Les deux vivent hors de la boîte `aria-hidden` du glyphe.

Les mots d'état apparaissent comme une puce sœur après le titre : « Hidden » pour une entrée reportée, « Resolved » pour une entrée effacée. C'est une sœur plutôt qu'une partie du span de titre à dessein — les longs titres se tronquent, et une ellipse mangerait d'abord le mot d'état.

La ligne de détail rend `code` comme un `<code>` monospace et `detail` après lui ; chacun est facultatif. L'horodatage est un élément `<time>` dont le texte visible est `HH:mm` pour aujourd'hui et `MM-dd HH:mm` sinon, mis en forme par `Intl.DateTimeFormat` avec la locale active.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";

recordNotification({ id: "demo:same", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:same-2", kind: "custom", tone: "error", title: "Backup failed", code: "E_IO", detail: "Connection reset." });
recordNotification({ id: "demo:info", kind: "custom", tone: "info", title: "Policy updated" });

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px" }}>
    <HNotificationBell />
  </div>
);
```

Deux enregistrements identiques se replient en une ligne avec un décompte `2` ; le troisième est une ligne séparée dans une autre teinte.

## Actions par ligne, mouvement et panneau vide

Chaque ligne peut porter jusqu'à trois contrôles, dans cet ordre :

- **copie** — seulement pour les teintes que la famille des notifications juge copiables par défaut (error et warning). Elle écrit l'enregistrement **complet** (titre, code, détail, une ligne chacun) dans le presse-papiers, parce que la ligne elle-même tronque.
- **écartement** — un seul X oublie chaque membre écartable du groupe. Il est désactivé **d'office** pour un épisode d'urgence vivant, puisque cette entrée porte le seul descripteur de restauration.
- **restauration** — un bouton par membre restaurable (état `snoozed` avec un `onResummon`), pas seulement le premier : deux épisodes identiques sont deux épisodes, chacun avec sa propre fonction de rappel.

Les lignes entrent et sortent par la chorégraphie de liste propre à la bibliothèque (un fondu-pop qui se pose plus un déplacement FLIP, qui rapporte au bus d'animation et se replie sous le mouvement réduit, le drapeau de parcage du bus ou le commutateur global d'animation CSS). Pendant qu'une ligne sort, la liste tient sa hauteur d'avant le patch pendant la fenêtre de sortie (320 ms), pour que le fantôme le plus bas ne soit pas rogné par la fenêtre de défilement qui rétrécit ; la légende « No notifications yet » ne se monte qu'après cette fenêtre, pour qu'elle ne se peigne jamais sous une ligne qui s'efface.

Le pied « Clear all » ne se rend que tant qu'il y a des lignes. Un journal vide montre encore la cloche, pour que l'habillage de l'hôte ne se remette jamais en page au premier usage. C'est à ce moment un bouton à icône ghost ordinaire : rien du rendu ne change pour l'état vide, sinon que le point n'a aucun compte de non-lu à rapporter et que le corps du panneau montre la légende au lieu des lignes.

```hikari tsx
import { HNotificationBell, recordNotification } from "@celestia-island/hikari";
import { ref } from "vue";

const added = ref(false);

export default () => (
  <div style={{ display: "grid", gap: "8px", justifyContent: "end", padding: "12px" }}>
    <button
      type="button"
      onClick={() => {
        if (added.value) return;
        added.value = true;
        recordNotification({ id: "demo:late", kind: "custom", tone: "warning", title: "Disk almost full", detail: "92% of the export volume." });
      }}
    >
      Record an entry
    </button>
    <HNotificationBell />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `aboveChrome` | `Boolean` | `false` | — |

<!-- api:end -->

## Accessibilité

- Le nom accessible du déclencheur est « Notifications », venu du paquet, et `dotLabel` n'est présent que tant que le compte de non-lu est au-dessus de zéro, si bien que la marque existe comme fait accessible exactement quand il est vrai — et seulement quand l'hôte a câblé `dotLabel` (`HkNotificationBell` le fait ; un `HkIconButton` bâti à la main avec un `dot` seul n'obtient qu'une décoration et rien d'autre).
- `aria-haspopup="dialog"` sur le déclencheur décrit ce qui s'ouvre. La surface est `HkPopover` dans son mode `sheetOnMobile` — un panneau ancré sur les écrans larges, une feuille basse sur téléphone, sûre à traverser le point de rupture en direct — et elle porte le titre « Notifications » dans les deux modalités.
- La liste est un `ul` avec `role="list"`. Tandis que la légende vide porte le message, la liste sans lignes est `aria-hidden="true"`, pour qu'un lecteur d'écran n'entende pas une liste vide à côté.
- La pastille de décompte est scindée en deux : le `99+` visible est `aria-hidden`, et un span visuellement caché porte le texte non plafonné « N msgs ». Le mot d'état (« Hidden » / « Resolved ») est du texte ordinaire dans la ligne.
- Les contrôles par ligne sont des boutons à icône avec des `aria-label` (« Copy », « Dismiss », « Show again ») pris du paquet. Le bouton de copie porte en plus un `title` natif, parce que l'icône seule est toute l'affordance.
- L'horodatage d'une ligne est un `<time datetime="…">` avec le texte visible localisé, si bien que l'instant lisible par machine est disponible aux outils pendant qu'un lecteur entend la forme humaine.
- Le panneau est un révélateur, pas un flux de notifications : il montre ce qui a été enregistré, et rien dedans n'est marqué comme région live, si bien qu'une ligne qui arrive pendant que le panneau est ouvert n'est pas annoncée. Un hôte qui doit annoncer les arrivées a besoin de sa propre région live.

## Composants associés

- [BlockingToast](./blocking-toast.md) — une porte dont la résolution est journalisée ici.
- [EmergencyAlert](./emergency-alert.md) — la prise en main dont les épisodes reportés apparaissent dans ce panneau avec leur action de restauration.
- [EmergencySnoozeTray](./emergency-snooze-tray.md) — la barrette d'habillage qui tient les épisodes reportés tant que le panneau de la cloche est fermé.
