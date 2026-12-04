---
title: LoadingVeil Voile de chargement
icon: loader-pinwheel
component:
  layer: layer1
  group: feedback
  order: 50
  vue: HkLoadingVeil
  rust: LoadingVeil
---

# LoadingVeil Voile de chargement

`HkLoadingVeil` est l'attente bloquante : un arrière-plan assombri et flouté sur toute la fenêtre, avec un indicateur de chargement et une ligne de texte au centre, qui avale tout événement de pointeur jusqu'à la fin du travail.

- Un indicateur de chargement dans une liste, une carte ou un champ de formulaire est un [HkSpinner](./spinner.md) — le reste de la surface reste utilisable, ce qui est le bon comportement pour un rechargement partiel.
- Une attente qui demande une réponse, un bouton d'annulation ou un piège de focus est un dialogue ; le voile ne possède rien de tout cela.
- Un travail dont la fraction est mesurable se lit mieux comme [HkProgressBar](./progress-bar.md) ou [HkProgressRing](./progress-ring.md) que comme un indicateur de chargement sans qualification.

## Importation

```tsx
import { HkLoadingVeil } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // LoadingVeil
use hikari_components::prelude::*; // rsx!, VNode
```

## Peinture et blocage

`active` est toute la commande : tant qu'elle vaut `true`, le voile se peint au-dessus de tout, y compris de la bande de notifications, et avale tous les événements de pointeur — pas de double appui, pas de défilement, pas d'interaction avec ce qui est en dessous. Quand elle repasse à `false`, le voile quitte l'arbre. Ne l'activez que pendant la durée d'une seule opération visible pour la personne : un voile qui survit à sa requête transforme la page en fenêtre verrouillée.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Opening the workspace" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Opening the workspace".to_string() }
}
```

## Le libellé

`label` est la ligne unique sous l'indicateur, déjà localisée par l'appelant. Nommer l'opération — « Connexion en cours », « Préparation de l'export » — est ce qui distingue une attente qui paraît intentionnelle d'une attente qui paraît bloquée. Sans libellé, le voile porte quand même un nom accessible (« loading »), donc il reste annonçable, mais rien à l'écran n'explique ce qui se passe.

```hikari tsx
import { HkLoadingVeil } from "@celestia-island/hikari";

export default () => <HkLoadingVeil active label="Signing in" />;
```

```hikari rust
rsx! {
    LoadingVeil { active: true, label: "Signing in".to_string() }
}
```

## Accessibilité

- La racine est une région live `status` avec `aria-live="polite"`, si bien que le libellé est annoncé quand le voile apparaît — l'indicateur lui-même est `aria-hidden`.
- Le voile n'est pas modal : il ne piège pas le focus, ne verrouille pas le défilement et ne se ferme pas sur Échap. Ce qui ne doit pas être atteignable pendant l'attente doit être désactivé ou retiré par l'appelant ; le voile ne bloque que le pointeur.
- Gardez le libellé court et précis. C'est la seule chose qu'un utilisateur de lecteur d'écran entend de l'attente.
- Annoncez la fin du travail ailleurs — retirer le voile est ce qui informe les personnes voyantes, mais le libellé qui quitte l'arbre est le seul événement que ce composant donne à un utilisateur de technologie d'assistance.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `active` | `Boolean` | `false` | — |
| `label` | `String` | `""` | — |

### Rust

**Propriétés** — `LoadingVeil`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `active` | `bool` | `false` | Paint + block while true. |
| `label` | `String` | `""` | One-line label under the spinner (already localized by the caller). |

<!-- api:end -->

## Composants associés

- [HkSpinner](./spinner.md) — l'indicateur non bloquant pour une région.
- [HkProgressBar](./progress-bar.md) — une attente qui peut dire où elle en est.
- [HkSkeleton](./skeleton.md) — des formes substituts quand la mise en page est connue avant les données.
- [HkEmptyState](./empty-state.md) — ce que la surface affiche quand le chargement se termine vide.
- [HkModal](./modal.md) — un dialogue qui possède vraiment le focus et Échap.
