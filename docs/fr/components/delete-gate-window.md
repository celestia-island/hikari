---
title: Fenêtre de garde de suppression
icon: trash
component:
  layer: layer3
  group: status-feedback
  order: 610
  vue: HkDeleteGateWindow
---

# DeleteGateWindow Fenêtre de garde de suppression

- la surface de confirmation est une fenêtre ordinaire ([HkModal](./modal.md) en dessous) — titre, corps, fermeture ; la garde n'invente pas une nouvelle surcouche ;
- le contrôle de confirmation est [HkSerpentineUnlock](./serpentine-unlock.md), monté dans la teinte `danger`, qui possède la voie, la poignée, le chemin clavier et le retour en arrière ;
- le slot de message est destiné à être rempli de puces [HkDeleteFact](./delete-fact.md), une par fait clé, pour que l'acte nomme visiblement sa cible au lieu de gesticuler vers un blob anonyme.

- Recourez-y sur toute action de la classe suppression dont le coût se mesure en données d'autrui : un espace de travail, un jeu de dépôts, un compte avec pièces jointes.
- La RÈGLE MAISON pour le slot fait partie du contrat, pas d'une suggestion de style : le texte doit porter le nom de la chose (et l'alias par locale quand il en existe un), son propriétaire, sa taille ou ses compteurs, et les noms de tout ce qui lui est attaché — chacun enveloppé dans une puce de fait.
- Une confirmation qui n'a besoin que d'un bouton est un [HkConfirmDialog](./confirm-dialog.md) ; cette fenêtre coûte à l'utilisateur une vraie attention motrice, et c'est précisément pourquoi elle est réservée aux actes irréversibles.

## Importation

```tsx
import { HkDeleteGateWindow } from "@celestia-island/hikari";
```

`HkDeleteGateWindow` n'existe qu'en Vue : `packages/components/src` n'a ni `delete_gate_window.rs` ni `pub fn DeleteGateWindow`, donc le côté Rust de cette page n'a pas de pendant dans cette vague. Le composant est une composition fine — il rend `HkModal` autour de `HkSerpentineUnlock` et transmet le slot de message — donc un hôte Rust qui a besoin de la même garde compose le dialogue modal miré avec son propre contrôle de confirmation.

## La fenêtre et son message

`open` est la visibilité de la fenêtre (`v-model:open`), `title` est le titre de la fenêtre, et le slot par défaut est la zone de message — la fenêtre rend l'enveloppe autour, si bien que les puces y entrent sans connaître aucun nom de classe. Fermer la fenêtre abandonne l'action : `update:open` passe à faux et rien d'autre ne se produit. `confirm` se déclenche exactement une fois, après un parcours complet relâché sur l'objectif ; c'est le parent qui y fait la suppression réelle.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete workspace"
    label="this workspace"
    grabHint="Hold the handle and follow the lane"
    trackingHint="Keep going"
    seed={7}
  >
    <HkDeleteFact label="Name" value="ml-lab" />
    <HkDeleteFact label="Owner" value="demiurge" />
    <HkDeleteFact label="Repositories" value="7" />
    <HkDeleteFact label="Attached" value="ci-cache, datasets, checkpoints" />
  </HkDeleteGateWindow>
);
```

`label` est ce que l'utilisateur qui confirme est sur le point de supprimer (« this workspace ») : il nomme le parcours dans la ligne d'indication propre à la garde et dans son nom accessible, donc gardez-le comme un groupe nominal qui s'insère dans une phrase. `grabHint` est l'instruction avant que la poignée ne soit prise et `trackingHint` celle pendant qu'on la suit.

## Le parcours, sa teinte et son coût

`turns` est l'intervalle de nombre de virages `[min, max]`, bornes incluses ; le compte réel est un tirage amorcé à l'intérieur de cet intervalle, ramené à une valeur impaire constructible — le dernier segment de la voie est structurel, donc une demande paire est ramenée vers le bas et un intervalle omis garde le défaut `[3, 5]`. Les suppressions à plus fort enjeu demandent plus de virages, ce qui est le seul réglage qui ajuste le coût du geste.

`seed` rend la voie reproductible. La production l'omet et un labyrinthe aléatoire frais est généré à chaque montage ; les tests et la revue de conception passent une graine fixe. `disabled` coupe la garde pendant que l'appel RPC de suppression est en vol. La voie est générée une fois par montage, donc rouvrir la même fenêtre ne dessine pas un nouveau labyrinthe — un appelant qui a besoin d'une voie fraîche pour une seconde cible remonte la fenêtre (un `key` changeant), parce que le `resetKey` propre au composant de garde n'est pas transmis par cette enveloppe.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";

export default () => (
  <HkDeleteGateWindow
    open
    title="Delete account"
    label="this account"
    grabHint="Hold the handle and trace the whole lane"
    trackingHint="Keep going — release only at the end"
    turns={[5, 7]}
    seed={11}
  >
    <HkDeleteFact label="Name" value="ada" />
    <HkDeleteFact label="Owner" value="ada" />
    <HkDeleteFact label="Workspaces" value="2" />
  </HkDeleteGateWindow>
);
```

## Événements et le travail du parent

La fenêtre rapporte trois choses : `update:open` (la fenêtre a demandé à se fermer), `confirm` (le parcours est terminé) et `cancel(progress)` (un relâchement anticipé, portant jusqu'où la poignée a avancé sur la voie, `0..1` ; le parent peut le journaliser ou l'ignorer). Le travail du parent sur `confirm` est la suppression elle-même — et la garde reste occupée pendant qu'elle s'exécute, ce à quoi sert `disabled`.

```hikari tsx
import { HkDeleteGateWindow, HkDeleteFact } from "@celestia-island/hikari";
import { ref } from "vue";

const open = ref(true);
const deleting = ref(false);
const log = ref("");

function confirm(): void {
  deleting.value = true;
  log.value = "Deleting…";
}

export default () => (
  <div style={{ display: "grid", gap: "12px" }}>
    <HkDeleteGateWindow
      open={open.value}
      onUpdate:open={(value: boolean) => { open.value = value; }}
      title="Delete workspace"
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={deleting.value}
      seed={3}
      onConfirm={confirm}
      onCancel={(progress: number) => { log.value = `Released at ${Math.round(progress * 100)}%`; }}
    >
      <HkDeleteFact label="Name" value="ml-lab" />
      <HkDeleteFact label="Owner" value="demiurge" />
    </HkDeleteGateWindow>
    <p style={{ margin: 0, fontSize: "13px" }}>{log.value}</p>
  </div>
);
```

`onConfirm` ci-dessus bascule `disabled`, ce qui gèle la garde — la voie n'est pas réarmée par une seconde pression pendant que la suppression s'exécute. Un parent qui rouvre la fenêtre avec une nouvelle cible devrait aussi changer l'identité de la cible, parce que la voie elle-même n'est réamorcée que par `seed` ou par un remontage.

**Vue seulement.** Chaque exemple de cette page est TSX uniquement pour la raison donnée sous Importation : la composition n'a pas de jumeau Rust. Une page Rust parvient à la même forme en montant le dialogue modal miré avec sa propre surface de confirmation, et renvoie à [SerpentineUnlock](./serpentine-unlock.md) pour le contrat propre à la voie.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `open` | `Boolean` | `false` | — |
| `title` | `String` | — | ✓ |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `seed` | `Number` | `null` | — |
| `disabled` | `Boolean` | `false` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:open` | `boolean` |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accessibilité

- La fenêtre est la surface modale ordinaire : un titre `h1`, le slot de message et un chemin de fermeture. Échap et la surcouche suivent les règles de fermabilité propres au dialogue modal, donc la garde hérite du contrat de fermeture de la famille au lieu d'en inventer un.
- La garde elle-même est un `role="group"` nommé par `label` — un utilisateur de lecteur d'écran entend « this workspace, group » puis la ligne d'indication, qui est `aria-live="polite"` et change à mesure que la tentative progresse.
- La garde est focalisable (`tabindex="0"` quand elle est active, `-1` quand elle est `disabled`) et a un chemin clavier complet : maintenir `Space` pour saisir, diriger avec les flèches, presser `Enter` sur l'objectif, `Escape` annule. La garde n'est donc pas un contrôle réservé au pointeur.
- Tant que le parent agit sur un parcours terminé, la garde est `aria-busy` et sa ligne d'indication montre un indicateur plutôt qu'une marque de succès — la garde ne peut pas savoir si la suppression a réussi, et une coche y revendiquerait un achèvement qu'elle ne possède pas.
- Les puces de fait sont de simples spans avec un libellé et une valeur ; elles se lisent comme du texte dans le message, donc la structure de phrase autour d'elles est à écrire par le parent (« Deleting … created by … »).

## Composants associés

- [SerpentineUnlock](./serpentine-unlock.md) — le contrôle d'action délibérée que cette fenêtre monte comme unique chemin de confirmation.
