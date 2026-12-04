---
title: InfiniteTail Défilement infini
icon: infinity
component:
  layer: layer2
  group: tables-lists
  order: 70
  vue: HkInfiniteTail
  rust: InfiniteTail
---

# InfiniteTail Défilement infini

`HkInfiniteTail` est la moitié DOM de l'échafaudage de liste infinie : ce que vous montez directement après le corps de la liste (dans la fenêtre de défilement que votre page possède déjà — il n'en crée jamais) pour que la liste ait un bas qui dise soit « la fenêtre suivante arrive », soit « il y en a encore, faites défiler », soit « c'était tout ». Il rend l'une de quatre affordances choisies par état et par mode : des lignes squelettes substituts, une sentinelle invisible qu'une page peut observer, le bouton explicite de chargement, ou la note de fin portant le compte.

- Ce composant n'est que la queue. La machine à états de la page — quelle page est en vol, si le parcours est épuisé, comment un échec est retenté — est à vous. Le contrat du composant est que vous dérivez `state` de vos drapeaux avec la règle exacte documentée ci-dessous.
- La bande à laquelle il délègue en mode manuel et dans l'état de fin est [LoadMore](./load-more.md) : le bouton, la transformation en indicateur, le compteur `shown / total` et la phrase de fin appartiennent tous à ce composant. Cette page décrit la machine à états autour ; cette page-là décrit l'habillage à l'intérieur.
- Les lignes substituts sont [SkeletonList](./skeleton-list.md), bâties sur l'atome [Skeleton](./skeleton.md). Alignez `skeletonItemHeight` sur la hauteur réelle de vos lignes, sinon la liste saute quand les vraies lignes arrivent.
- Quand les données sont fenêtrées plutôt qu'ajoutées — une liste virtualisée qui garde une longueur de défilement fixe et échange des lignes —, l'enveloppe d'élément est [WindowedItem](./windowed-item.md), et il n'y a pas de queue du tout : c'est la position de défilement, pas une requête, qui décide de ce qui est dessiné.
- **La capture est une image fixe.** Les deux formes rendent l'une des quatre branches et rien d'autre ; l'observateur de la sentinelle, la revérification de remplissage automatique et les émissions `loadMore` sont un comportement d'exécution qu'un rendu statique n'accomplit pas. Voir la section à ce sujet ci-dessous.

## Importation

```tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // InfiniteTail, InfiniteTailState, infinite_tail_state
use hikari_components::prelude::*; // InfiniteTailProps, rsx!, VNode, EventHandler
```

La forme Rust est une fonction ordinaire, `InfiniteTail(InfiniteTailProps { … })` ; dans `rsx!`, la forme élément est `InfiniteTail { … }` et chaque prop peut être omise. La chaîne `state` de Vue est l'énumération `InfiniteTailState` — `Idle` (par défaut), `Loading`, `End` — et l'émission `loadMore` de Vue est `on_load_more`. Construisez l'état avec `infinite_tail_state(exhausted, loading, loading_more)` plutôt qu'à la main : cette fonction est la dérivation documentée, portée mot pour mot.

## Dériver l'état

Liez exactement ceci, dans cet ordre :

```
state = exhausted ? "end" : (loading || loadingMore) ? "loading" : "idle"
```

`exhausted` l'emporte sur tout drapeau en vol. `loading` est la première page et `loadingMore` chaque page suivante ; les deux doivent atterrir sur `loading`, parce qu'une première page qui rapporte `idle` rend une sentinelle au-dessus d'une liste vide et qu'une première page courte ne se remplit jamais automatiquement. Le miroir exporte la même règle comme `infinite_tail_state`, si bien qu'un hôte qui compose sa propre machine de page ne peut pas dériver des branches de la queue.

Le miroir exporte aussi la matrice état-affordance comme `infinite_tail_affordance(state, auto)` — les quatre mêmes branches que prend la fonction de rendu Vue — plus `infinite_tail_should_load(state, in_view)`, qui est la garde `maybeLoad` de Vue.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const stack: CSSProperties = { display: "grid", gap: "24px", width: "440px" };

export default () => (
  <div style={stack}>
    <HkInfiniteTail state="loading" auto skeletonCount={3} skeletonItemHeight="48px" />
    <HkInfiniteTail state="loading" auto={false} shown={3} total={19} />
    <HkInfiniteTail state="idle" auto={false} shown={3} total={19} onLoadMore={() => {}} />
    <HkInfiniteTail state="end" shown={19} total={19} />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:grid;gap:24px;width:440px",
        InfiniteTail { state: InfiniteTailState::Loading, auto: true, skeleton_count: 3, skeleton_item_height: "48px".to_string() }
        InfiniteTail { state: InfiniteTailState::Loading, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::Idle, auto: false, shown: Some(3), total: Some(19) }
        InfiniteTail { state: InfiniteTailState::End, shown: Some(19), total: Some(19) }
    }
}
```

Les quatre cartes sont toute la matrice. La première est automatique plus chargement : lignes substituts, aucun contrôle, aucun texte. La seconde est manuelle plus chargement : le bouton de chargement portant déjà son indicateur, pour que l'affordance ne disparaisse jamais en pleine requête. La troisième est manuelle plus inactive : le bouton. La quatrième est la note de fin, identique dans les deux modes.

## Mode automatique : la sentinelle, son avance et sa revérification

Avec `auto` (par défaut) et `idle`, la queue rend une sentinelle invisible `aria-hidden` — une lamelle de mise en page de 1 px avec un rect stable — et un `IntersectionObserver` l'observe dans la fenêtre d'affichage du navigateur, pas dans un élément de défilement particulier. C'est ce qui lui permet de fonctionner sous un défileur imbriqué sans savoir quel ancêtre défile.

`lookahead` règle la piste avant que la sentinelle n'atteigne la fenêtre, en pixels : le `rootMargin` de l'observateur devient `lookahead px 0px lookahead px 0px`, si bien que la zone s'étend au-dessus **et** en dessous de la fenêtre — un retour rapide vers le haut dans la zone compte aussi. La valeur par défaut est 480, environ un demi-écran. La changer en direct réobserve avec la nouvelle marge.

L'intersection seule manque le cas où une page atterrit pendant que la queue est encore à l'écran : l'observateur ne se redéclenche pas sans changement de géométrie. Donc chaque transition **vers** `idle` revérifie le rect de la sentinelle à l'image d'animation suivante et continue de demander jusqu'à ce que la queue quitte réellement la fenêtre. C'est le contrat de remplissage automatique pour les premiers écrans courts, et c'est la raison pour laquelle une queue fraîche sur une liste vide se remplit sans que l'utilisateur fasse défiler.

```hikari tsx
import { HkInfiniteTail } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const viewport: CSSProperties = {
  width: "440px",
  height: "240px",
  overflow: "auto",
  border: "1px solid rgba(127,127,127,0.3)",
  borderRadius: "8px",
};
const filler: CSSProperties = { height: "220px", margin: "0 16px" };

export default () => (
  <div style={viewport}>
    <p style={filler}>Rows the page already delivered. Scroll inside this box; the sentinel sits under the text.</p>
    <HkInfiniteTail
      state="idle"
      lookahead={480}
      label="end of delivered rows"
      onLoadMore={() => {}}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:440px",
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: true,
            lookahead: 480.0,
            label: Some("end of delivered rows".to_string()),
        }
    }
}
```

`label` est une accroche de diagnostic, pas un nom accessible : il est apposé comme `data-label` sur la sentinelle pour les tests et l'inspection du DOM, et la sentinelle reste `aria-hidden` parce qu'elle est une géométrie invisible. Le miroir ajoute un second attribut du même genre, `data-lookahead`, pour qu'un hôte ou un test DOM puisse lire le seuil qu'il est censé observer — **[D]** cet attribut n'a pas de pendant en Vue.

## Mode manuel, note de fin et `loadMore` émis

`auto={false}` abandonne entièrement la sentinelle et rend le bouton explicite à la place — l'affordance *est* le contrôle, et rien ne se déclenche au défilement. La note de fin se rend dans les deux modes.

`loadMore` se déclenche depuis deux endroits en Vue : l'observateur et la revérification appellent la même garde, et le bouton manuel l'appelle aussi. La garde est stricte — la queue doit être `idle` et, sur le chemin géométrique, dans la vue — ce qui vous donne une non-fonctionnalité documentée : **il n'y a pas de nouvelle tentative automatique après une page échouée.** Une page échouée terminalise le parcours de la machine ; la queue continue d'émettre `loadMore` à mesure que la sentinelle revient dans la vue, et chaque émission ne fait rien tant que l'hôte n'appelle pas son propre verbe de rechargement, les lignes livrées restant à l'écran sous la bannière périmée que la page dessine. Retenter automatiquement depuis la queue se redéclencherait sur une géométrie fixe sans temporisation, une requête par aller-retour, ce qui verrouille un budget de débit partagé — donc c'est refusé par conception plutôt que laissé au hasard.

Dans le miroir Rust, l'observateur et la revérification n'existent pas (voir ci-dessous), donc `on_load_more` ne se déclenche que sur le clic du bouton manuel, exactement comme l'émission propre à [LoadMore](./load-more.md).

```hikari tsx
import { HkCardList, HkListRow, HkInfiniteTail } from "@celestia-island/hikari";
import { ref } from "vue";
import type { CSSProperties } from "vue";

const frame: CSSProperties = { width: "460px" };
const rows = ref(["api-prod-01", "api-prod-02"]);
const busy = ref(false);
const exhausted = ref(false);

function more() {
  if (busy.value || exhausted.value) return;
  busy.value = true;
  window.setTimeout(() => {
    rows.value = [...rows.value, `api-prod-${String(rows.value.length + 1).padStart(2, "0")}`];
    exhausted.value = rows.value.length >= 5;
    busy.value = false;
  }, 500);
}

export default () => (
  <div style={frame}>
    <HkCardList>
      {rows.value.map((name) => (
        <HkListRow key={name} title={name} subtitle="Delivered rows stay on screen while the next window loads." />
      ))}
    </HkCardList>
    <HkInfiniteTail
      state={exhausted.value ? "end" : busy.value ? "loading" : "idle"}
      auto={false}
      shown={rows.value.length}
      total={5}
      onLoadMore={more}
    />
  </div>
);
```

```hikari rust
rsx! {
    div { style: "width:460px",
        CardList {
            has_rows: true,
            ListRow {
                title: Some("api-prod-01".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
            ListRow {
                title: Some("api-prod-02".to_string()),
                subtitle: Some("Delivered rows stay on screen while the next window loads.".to_string()),
            }
        }
        InfiniteTail {
            state: InfiniteTailState::Idle,
            auto: false,
            shown: Some(2),
            total: Some(5),
        }
    }
}
```

## L'image fixe, et ce que le miroir laisse à l'hôte

Un exemple rendu est une image d'une machine à états, et tout le travail de ce composant est de changer d'images. Dans les captures ci-dessus, la queue automatique montre soit trois lignes substituts soit une lamelle de 1 px ; rien n'observe rien, rien ne revérifie, et aucun `loadMore` ne quitte la page — le comportement du navigateur n'arrive que lorsque le composant est monté dans un document vivant.

Le miroir Rust ne peut pas davantage être monté dans ce document, et pour une raison plus forte : le vdom n'a pas de hooks de cycle de vie DOM. Il n'y a donc pas d'`IntersectionObserver`, pas de revérification à l'image d'animation et pas de mesure. À la place, le miroir exporte les prédicats purs dont un hôte a besoin pour faire tourner son propre observateur et parvenir au même verdict :

- `infinite_tail_root_margin(lookahead)` — la chaîne de `rootMargin`, avec la même piste au-dessus et en dessous.
- `infinite_tail_sentinel_in_view(…)` — l'arithmétique de rect derrière la revérification, y compris la sortie anticipée sur une zone de surface nulle.
- `infinite_tail_should_load(state, in_view)` — la garde, c'est-à-dire la règle « pas de nouvelle tentative automatique » en code.
- `infinite_tail_lookahead_px(lookahead)` — la normalisation : une piste négative ou non finie se lit `0` plutôt que d'inverser la zone.

Les chaînes ne sont pas dupliquées : la note de fin et les libellés de bouton du miroir viennent du miroir `LoadMore` sous la même famille i18n `components.hk.loadMore.*`, si bien que la queue n'ajoute aucune clé propre.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `state` | <code>String as PropType&lt;"idle" &#124; "loading" &#124; "end"&gt;</code> | `"idle" as const` | — |
| `auto` | `Boolean` | `true` | — |
| `shown` | `Number` | `undefined` | — |
| `total` | `Number` | `undefined` | — |
| `skeletonCount` | `Number` | `3` | — |
| `skeletonItemHeight` | `String` | `"40px"` | — |
| `lookahead` | `Number` | `480` | — |
| `label` | `String` | `undefined` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `loadMore` | — |

### Rust

**Propriétés** — `InfiniteTail`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `state` | `InfiniteTailState` | `InfiniteTailState::Idle` | The tail state (Vue `state`). |
| `auto` | `bool` | `true` | Auto-load on approach (default). |
| `shown` | `Option<u32>` | `None` | Delivered item count (with `total`, the progress counter). |
| `total` | `Option<u32>` | `None` | Match count behind the windowed list. |
| `skeleton_count` | `u32` | `3` | Skeleton placeholder rows while a later page is in flight. |
| `skeleton_item_height` | `String` | `"40px".to_string()` | Row height of the skeleton placeholders (match the host's row height so the tail does not jump when real rows land). |
| `lookahead` | `f64` | `480.0` | Viewport lookahead in px before the tail enters view (default 480). |
| `label` | `Option<String>` | `None` | Diagnostic hook rendered as `data-label` on the (aria-hidden) sentinel — for tests and DOM inspection, NOT an a11y name. |
| `on_load_more` | `Option<EventHandler<()>>` | `None` | The `loadMore` emit: fired by the manual affordance's click. |

<!-- api:end -->

## Accessibilité

- La queue squelette est une région `role="status"` avec `aria-live="polite"` enveloppant une liste `aria-hidden`, pour qu'un lecteur d'écran soit prévenu que la liste se remplit encore sans parcourir une colonne de lignes substituts vides. Donnez à la région son propre texte d'occupation sur la page (`aria-busy` sur le conteneur de liste) si le message doit être plus précis que « quelque chose charge ».
- La sentinelle est `aria-hidden` et inerte au pointeur : elle ne porte ni nom, ni rôle, ni étape. Son `data-label` est pour les tests et l'inspection du DOM et n'est jamais annoncé — ne l'utilisez pas pour transmettre quoi que ce soit à un utilisateur.
- La note de fin et le bouton manuel sont les éléments accessibles de [LoadMore](./load-more.md) : une phrase `role="status"` pour la première, un bouton nommé et `aria-busy` pour le second. La queue change lequel des deux existe, et les deux sont annoncés à leur apparition.
- Passer des lignes substituts à la note de fin échange le contenu de la région live plutôt que de l'allonger, si bien que l'annonce est « épuisé », pas une seconde copie de la liste.
- Rien dans la queue n'est une étape de tabulation en mode automatique, si bien que le chemin clavier vers plus de lignes est le défilement propre à la page ; en mode manuel, le bouton est la seule étape, ce qui est le compromis voulu entre les deux modes.

## Composants associés

- [LoadMore](./load-more.md) — la bande à laquelle cette queue délègue en mode manuel et dans l'état de fin, avec son compteur et sa phrase de fin.
- [SkeletonList](./skeleton-list.md) — les lignes substituts que la queue automatique dessine pendant qu'une page est en vol.
- [CardList](./card-list.md) — la surface de liste après laquelle la queue se monte, et la propriétaire de l'état vide.
- [WindowedItem](./windowed-item.md) — l'autre stratégie de longue liste : réserver la hauteur de chaque élément et échanger les contenus, sans queue.
- [Table](./table.md) — l'hôte tabulaire, quand les données fenêtrées sont des colonnes plutôt que des lignes.
