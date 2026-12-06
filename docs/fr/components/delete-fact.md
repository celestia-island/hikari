---
title: Confirmation de suppression
icon: highlighter
component:
  layer: layer3
  group: status-feedback
  order: 611
  vue: HkDeleteFact
  parent: delete-gate-window
---

# DeleteFact Confirmation de suppression

- Utilisez une puce par fait dont le lecteur aurait besoin pour reconnaître sa cible : le nom (et l'alias quand il en existe un), le propriétaire, la taille ou les compteurs, et les noms des ressources attachées.
- La puce est délibérément minuscule et n'a aucun état : c'est une paire de `<span>` avec une partie libellé et une partie valeur, rien à focaliser, rien à écarter.
- La garde qui l'héberge est [DeleteGateWindow](./delete-gate-window.md) ; le contrôle qui confirme réellement la suppression est [SerpentineUnlock](./serpentine-unlock.md).

## Importation

```tsx
import { HkDeleteFact } from "@celestia-island/hikari";
```

`HkDeleteFact` n'existe qu'en Vue : `packages/components/src` n'a ni `delete_fact.rs` ni `pub fn DeleteFact`, donc le côté Rust de cette page n'a pas de pendant dans cette vague. Les deux props sont des chaînes obligatoires — `label` est le nom du fait (« Name », « Owner », « Repositories ») et `value` est ce qu'est ce fait (« ml-lab », « demiurge », « 7 »).

## Libellé et valeur

Le composant rend exactement deux spans dans sa propre enveloppe : `.hk-delete-fact-label` pour le nom du fait et `.hk-delete-fact-value` pour la valeur. Il n'y a ni séparateur, ni icône, ni slot — la séparation visuelle entre les deux relève de la feuille, si bien que la puce reste une locution de deux mots au milieu du message plutôt qu'une carte à elle seule.

```hikari tsx
import { HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const row: CSSProperties = { display: "flex", flexWrap: "wrap", gap: "8px" };

export default () => (
  <div style={row}>
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Alias" value="机器学习实验室" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
  </div>
);
```

Les deux valeurs ci-dessus sont des chaînes ordinaires, ce qui est toute la surface de props : une puce ne peut pas rendre de balisage, d'étiquette imbriquée ni de lien. Un fait dont la valeur est elle-même une liste (« ci-cache, datasets, checkpoints ») s'écrit comme une seule chaîne, et c'est la formulation du message lui-même qui fait le reste.

## Dans le message de la garde

La vraie place de la puce est le slot par défaut de la fenêtre de suppression. Cette fenêtre rend elle-même l'enveloppe du message, si bien que les puces y entrent directement — aucun nom de classe, aucune préoccupation de mise en page — et chacune devient une partie de la phrase que l'utilisateur lit avant de toucher la poignée.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={5}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

## Une puce par fait

La règle qui justifie un composant pour cette étiquette : une garde de suppression ne doit laisser rien d'anonyme. Un alias par lequel l'utilisateur connaît la cible, le propriétaire qui s'en apercevra, les compteurs qu'il peut vérifier d'un coup d'œil, et les noms des choses qui s'en vont avec elle — chaque fait a sa propre puce, parce qu'une puce est une chose sur laquelle l'œil peut se poser, et qu'un paragraphe de prose est une chose que l'œil saute en chemin vers le bouton.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", fontSize: "14px" };

export default () => (
  <div style={wrap}>
    <p style={{ margin: 0 }}>You are about to delete</p>
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </div>
    <p style={{ margin: 0 }}>
      <HkDeleteFact label="Repositories" value="7" /> and{" "}
      <HkDeleteFact label="Snapshots" value="12" /> will be removed with it.
    </p>
  </div>
);
```

Le second paragraphe montre l'étiquette faisant le travail pour lequel elle a été construite : les puces se trouvent *dans* une phrase, si bien que l'ordre de lecture est celui de la phrase, pas celui d'un tableau. **Vue seulement.** Il n'y a pas de jumeau Rust pour ce composant, donc chaque exemple de cette page est TSX uniquement ; une garde de suppression en Rust rend les mêmes faits en spans ordinaires à côté de son propre contrôle de confirmation.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `value` | `String` | — | ✓ |

<!-- api:end -->

## Accessibilité

- Une puce est deux `<span>` ordinaires dans un `<span>` d'enveloppe : il n'y a ni rôle, ni `aria-label`, ni partie focalisable, si bien qu'elle se lit comme le texte qu'elle est — « Name ml-lab » — dans la phrase environnante.
- Comme le libellé et la valeur sont séparés visuellement mais pas annoncés comme une paire, le libellé doit être un nom court (« Name », « Owner ») plutôt qu'une phrase entière ; un lecteur entend les deux mots bout à bout et l'enveloppe ne lui dit rien.
- Rien dans la puce n'est interactif, donc elle ne devient jamais une étape de tabulation, et elle ne peut pas voler une pression à la poignée de la garde qui se trouve en dessous.
- La puce ne porte aucun signal fait uniquement de couleur : l'emphase est typographique, et la distinction libellé/valeur survit en mode couleurs forcées parce que les deux restent du texte.
- Une puce n'est ni un titre ni un repère — une garde à plusieurs faits a encore une seule structure accessible, le titre de la fenêtre et le slot du message.

## Composants associés

- [DeleteGateWindow](./delete-gate-window.md) — la fenêtre de confirmation que cette puce existe pour remplir ; son slot de message est le seul logement prévu pour la puce.
