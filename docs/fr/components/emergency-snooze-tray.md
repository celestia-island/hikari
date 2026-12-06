---
title: Bandeau de report d'urgence
icon: alarm-clock-off
component:
  layer: layer3
  group: status-feedback
  order: 130
  vue: HkEmergencySnoozeTray
---

# EmergencySnoozeTray Bandeau de report d'urgence

`HkEmergencySnoozeTray` est là où va une alerte d'urgence reportée : « masquer pour l'instant » ne doit pas faire disparaître une alerte, donc la bande se réduit à une puce persistante dans le coin de queue de la barre d'habillage — la bande que partagent la barre de titre du bureau et l'en-tête du navigateur. L'hôte monte le bandeau là, à côté des contrôles de fenêtre.

C'est une **pure composition** de membres amont : les puces sont des `HkPersistentToast` (icône de teinte de gravité, libellé, et une carte de détail au survol ou épinglée) et la rangée est un `HkPersistentToastGroup` (les N premières visibles, le reste replié en compteur `+N`). Il n'y a ici aucun balisage de puce sur mesure.

- Recourez-y chaque fois que [EmergencyAlert](./emergency-alert.md) est monté : les deux sont les deux moitiés d'un même flux — la bande pour la condition permanente, le bandeau pour ce que l'utilisateur a masqué.
- Le bandeau ne rend **rien du tout** tant qu'aucune alerte n'est reportée, si bien qu'il ne coûte rien à la rangée d'habillage quand il n'y a rien à montrer.
- Ce composant est **Vue uniquement** — la crate Rust n'a ni bandeau ni contexte d'urgence.

## Importation

```tsx
import { HEmergencySnoozeTray, snoozeEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
```

`HEmergencySnoozeTray` a deux props, toutes deux liées à la largeur :

- `iconOnly` (`false` par défaut) replie chaque puce en son icône de teinte. C'est l'hôte qui décide quand — `useBreakpoint().isMobile` est le pilote attendu — parce qu'un point de rupture relève du contexte de la barre d'habillage, pas du bandeau.
- `maxVisible` (`0` par défaut, c'est-à-dire « que le bandeau décide ») est le nombre de puces montrées avant que le compteur `+N` ne prenne le relais. `0` se résout en **1 quand `iconOnly`** et en **3 sinon**, ce qui est exactement la forme mobile à une icône plus un compte.

Il lit le contexte partagé d'alerte d'urgence (`useEmergencyAlert`), donc il n'a besoin d'aucun prop pour savoir quoi montrer.

## Puces : teinte, libellé et carte de détail

Chaque alerte reportée devient une puce dont la teinte suit sa gravité — les alertes `danger` se rendent dans la teinte d'erreur, les alertes `warning` dans la teinte d'avertissement — et dont le libellé est le titre de l'alerte. La puce se tronque plutôt que de passer à la ligne, ce qui est pourquoi la carte de détail existe : survoler ou focaliser une puce ouvre une carte épinglée montrant le texte d'origine (icône de teinte, titre, description).

Cette carte est toute l'histoire que raconte le bandeau. Le bouton « Show again » propre au bandeau a été **retiré** — restaurer une alerte reportée vit désormais dans le panneau [NotificationBell](./notification-bell.md), qui est la surface du journal. Une alerte masquée se retrouve donc à deux endroits, et seule la cloche peut la ramener.

Les puces ne portent aucune affordance de copie ni d'écartement : c'est une rangée de rappel, pas une surface de contrôle.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

raiseEmergencyAlert({
  id: "demo:quota",
  severity: "warning",
  title: "Export quota exhausted",
  description: "Exports resume in the next cycle.",
  code: "QUOTA_EXHAUSTED",
});
snoozeEmergencyAlert("demo:quota");

export default () => (
  <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", padding: "12px", gap: "12px" }}>
    <span>session</span>
    <HEmergencySnoozeTray />
  </div>
);
```

L'exemple lève et reporte au niveau du module pour que le bandeau ait une puce dès la première peinture ; sur une vraie page, les deux appels appartiennent au cycle de vie de la condition elle-même, pas à l'importation.

## Barres étroites et repli

Avec `iconOnly`, chaque puce abandonne son libellé et devient le glyphe de teinte seul — toujours un vrai bouton, toujours entièrement interactif par le slot de détail, et annoncé par son `aria-label` pris du texte du libellé. Le bandeau ne retire pas le libellé aux technologies d'assistance, seulement aux pixels.

Le groupe montre les `maxVisible` premières puces et rend un compteur `+N` pour le reste. Ce compteur est un simple span, pas un élément interactif, si bien qu'une très longue file d'alertes reportées ne peut pas être dépliée depuis le bandeau — le panneau de la cloche est la liste complète.

Parce que le bandeau est en `inline-flex` avec `min-width: 0`, il peut reposer dans une rangée d'habillage flex sans forcer la rangée à s'élargir ; le groupe replie le débordement au lieu de faire passer les puces sur une seconde ligne.

```hikari tsx
import { HEmergencySnoozeTray, raiseEmergencyAlert, snoozeEmergencyAlert } from "@celestia-island/hikari";

const ids = ["demo:a", "demo:b", "demo:c", "demo:d"];
for (const [index, id] of ids.entries()) {
  raiseEmergencyAlert({ id, severity: index % 2 === 0 ? "warning" : "danger", title: `Condition ${index + 1}` });
  snoozeEmergencyAlert(id);
}

export default () => (
  <div style={{ display: "grid", gap: "16px", justifyItems: "end", padding: "12px" }}>
    <HEmergencySnoozeTray />
    <HEmergencySnoozeTray maxVisible={2} />
    <HEmergencySnoozeTray iconOnly />
  </div>
);
```

Les trois rangées sont les mêmes quatre alertes reportées sous trois politiques : le défaut (trois puces plus un compteur), un `maxVisible={2}` explicite, et la forme mobile (une puce d'icône plus le compteur).

## Où il vit, et ce qu'il ne fait pas

Le bandeau appartient au coin de queue de la barre d'habillage, à côté des contrôles de fenêtre, et il est monté une fois — la même règle d'une fois par coquille que [EmergencyAlert](./emergency-alert.md) et [NotificationBell](./notification-bell.md). Sa feuille de style propre est volontairement petite : elle définit la rangée en ligne du bandeau et le bloc de contenu de la carte de détail, et rien d'autre. L'encre des puces vient des classes de teinte amont.

Il n'y a ni minuteur, ni scrutation, ni état propre : le bandeau se re-rend quand le contexte d'alerte change, et une alerte qui cesse d'être reportée (dé-reportée, effacée, ou relevée comme active) disparaît simplement de la rangée.

```hikari tsx
import { HEmergencySnoozeTray, HEmergencyAlert, raiseEmergencyAlert } from "@celestia-island/hikari";
import { ref } from "vue";

const bars = ref(true);

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <button
      type="button"
      onClick={() => {
        raiseEmergencyAlert({ id: "demo:relay", severity: "warning", title: "Relay degraded", description: "Latency above budget." });
      }}
    >
      Raise a warning (snooze it with the band's own button, or Escape)
    </button>
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", border: "1px dashed #ccc", padding: "8px" }}>
      <HEmergencySnoozeTray iconOnly={bars.value} />
      <button type="button" onClick={() => { bars.value = !bars.value; }}>toggle icon-only</button>
    </div>
    <HEmergencyAlert />
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `iconOnly` | `Boolean` | `false` | — |
| `maxVisible` | `Number` | `0` | — |

<!-- api:end -->

## Accessibilité

- Chaque puce est un vrai `<button>` avec un nom accessible pris du titre de l'alerte, même en mode `iconOnly` — le libellé passe des pixels à l'`aria-label`, il n'est pas abandonné. La teinte s'exprime par la classe de teinte et l'icône de la puce, pas par le nom, donc une puce d'avertissement et une puce de danger sont annoncées avec le même genre de nom.
- La carte de détail s'ouvre au survol **et au focus**, si bien que le texte complet d'un titre d'alerte tronqué est atteignable sans pointeur. Il n'y a aucun moyen de la garder ouverte au clavier au-delà du maintien du focus sur la puce, et rien n'annonce qu'une affordance de détails existe.
- Le compteur `+N` est du texte ordinaire sans rôle ni popup : un utilisateur de lecteur d'écran entend le compte mais ne peut pas atteindre les puces repliées depuis le bandeau. La liste complète — avec l'action de restauration — est dans le panneau de la cloche.
- Le bandeau ne rend rien quand rien n'est reporté, si bien que la rangée d'habillage n'a ni emplacement vide ni zone morte focalisable.
- Le bandeau n'est pas une région live : reporter une alerte pendant que le bandeau est à l'écran ajoute une puce en silence. C'est la bande assertive propre à l'alerte qui a annoncé la condition ; le bandeau ne fait que la garder visible.
- Les puces reposent dans le coin de queue de l'habillage dans l'ordre du DOM, donc l'ordre de lecture est l'ordre des alertes, pas l'ordre de gravité : le bandeau ne trie pas par teinte.

## Composants associés

- [EmergencyAlert](./emergency-alert.md) — la bande dont « Hide for now » envoie une alerte ici.
- [NotificationBell](./notification-bell.md) — le panneau qui liste les épisodes reportés avec une action « Show again ».
- [BlockingToast](./blocking-toast.md) — l'autre membre dont l'écartement est journalisé plutôt que perdu.
