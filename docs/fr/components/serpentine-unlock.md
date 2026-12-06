---
title: Déverrouillage serpentin
icon: spline
component:
  layer: layer3
  group: status-feedback
  order: 612
  vue: HkSerpentineUnlock
  parent: delete-gate-window
---

# SerpentineUnlock Déverrouillage serpentin

- Ce n'est **pas un captcha** : rien n'est vérifié côté serveur. Il existe pour qu'une action destructrice coûte assez d'attention motrice pour ne pas se produire par accident ou par mémoire musculaire.
- Recourez-y dans une fenêtre de suppression ([DeleteGateWindow](./delete-gate-window.md) le monte comme unique contrôle de confirmation) ; ne le montez directement que quand un hôte possède lui-même la confirmation environnante.
- Une confirmation qui n'a besoin que d'une décision est un [HkConfirmDialog](./confirm-dialog.md) ; le coût de ce contrôle est tout son intérêt, il appartient donc aux actes irréversibles.

## Importation

```tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
```

`HkSerpentineUnlock` n'existe qu'en Vue : `packages/components/src` n'a ni `serpentine_unlock.rs` ni `pub fn SerpentineUnlock`, donc le côté Rust de cette page n'a pas de pendant dans cette vague. Trois props de chaîne sont obligatoires — `label`, `grabHint`, `trackingHint` ; tout le reste (`seed`, `turns`, `tone`, `disabled`, `resetKey`) est du réglage facultatif, et `tone` vaut `"danger"` par défaut.

## La voie et la poignée

La voie est générée à chaque montage : une polyligne sur trois lignes qui part du bord gauche sur la ligne médiane verticale, fait 3 à 5 virages à 90° amorcés avec des segments strictement alternés horizontaux et verticaux, et se termine au bord droit revenu sur la ligne médiane par un dernier segment horizontal. `turns` est l'intervalle de nombre de virages `[min, max]` ; le compte dessiné est un tirage amorcé à l'intérieur, ramené à une valeur impaire constructible, si bien qu'une demande paire est bornée **vers le bas** et que le défaut est `[3, 5]`.

`seed` rend la voie reproductible — omettez-la en production (un labyrinthe frais par montage est le comportement voulu) et passez un nombre fixe pour les tests et la revue de conception. `label` nomme ce qui va se produire (« this workspace ») ; `grabHint` est l'instruction avant que la poignée ne soit prise et `trackingHint` celle pendant le parcours.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "24px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      seed={7}
    />
    <HkSerpentineUnlock
      label="this account"
      grabHint="Hold the handle and trace the whole lane"
      trackingHint="Keep going — release only at the end"
      turns={[5, 7]}
      tone="danger"
      seed={11}
    />
  </div>
);
```

`tone` vaut `"danger"` par défaut (l'emphase de la classe suppression) et `"default"` pour une garde neutre ; la classe modificatrice est `hk-serpentine--danger`. La voie elle-même est une simple polyligne SVG sous `aria-hidden`, avec une surcouche parcourue dessinée par `stroke-dashoffset` — la progression visuelle est une décoration, la progression *annoncée* est la ligne d'indication.

## Suivi, relâchement et retour en arrière

Une pression à moins de 24 px de la poignée au repos la saisit ; un clic égaré ailleurs sur la voie est d'abord ignoré, pour qu'une maladresse ne puisse pas tuer un retour en arrière en cours. Pendant le suivi, le pointeur est projeté sur la voie (point le plus proche) et la progression est la fraction d'arc projetée — l'arc de la voie est plus long que son étendue en x à cause des segments verticaux, donc atteindre le bord opposé atterrit exactement à 1. Le suivi est indulgent à dessein : à moins de 30 px de la voie la poignée suit, au-delà elle tient où elle est (un tremblement de doigt ne doit pas coûter le parcours), et il n'y a aucun état d'échec.

Un relâchement à 98 % ou plus confirme ; tout relâchement antérieur émet `cancel(progress)` et fait revenir la poignée d'un ressort. Sous `prefers-reduced-motion: reduce`, le ressort se réduit à une réinitialisation instantanée. `disabled` rend la garde inerte et la sort de l'ordre de tabulation ; `resetKey` ramène la poignée et efface un état confirmé après une annulation externe.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";
import { ref } from "vue";

const wrap: CSSProperties = { display: "grid", gap: "12px", width: "520px" };
const busy = ref(false);
const resetKey = ref(0);
const status = ref("Idle");

export default () => (
  <div style={wrap}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Hold the handle and follow the lane"
      trackingHint="Keep going"
      disabled={busy.value}
      resetKey={resetKey.value}
      seed={3}
      onConfirm={() => { busy.value = true; status.value = "Confirmed — deleting…"; }}
      onCancel={(progress: number) => { status.value = `Released at ${Math.round(progress * 100)}%`; }}
    />
    <button type="button" onClick={() => { busy.value = false; resetKey.value += 1; status.value = "Idle"; }}>
      Re-arm
    </button>
    <p style={{ margin: 0, fontSize: "13px" }}>{status.value}</p>
  </div>
);
```

Le bouton de réarmement est celui de l'hôte : il efface `disabled` et incrémente `resetKey`, ce qui est exactement le chemin d'annulation externe pour lequel le prop existe. La garde lit `disabled` à chaque point d'entrée pointeur et clavier, si bien qu'un parent qui le bascule pendant que la suppression s'exécute gèle la garde plutôt que de la mettre en course.

## Le chemin clavier

La garde est focalisable et tout son travail est atteignable sans pointeur : la focaliser, maintenir `Space` pour saisir la poignée, diriger avec les flèches — chaque pression avance d'un des vingt pas le long de la voie — relâcher, et presser `Enter` sur l'objectif. `Escape` annule à la progression courante.

```hikari tsx
import { HkSerpentineUnlock } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const column: CSSProperties = { display: "grid", gap: "12px", width: "520px" };

export default () => (
  <div style={column}>
    <HkSerpentineUnlock
      label="this workspace"
      grabHint="Press Space to grab, then steer with the arrow keys"
      trackingHint="Keep going, then press Enter at the end"
      tone="default"
      seed={2}
    />
    <p style={{ margin: 0, fontSize: "13px" }}>
      Keyboard: Space grabs, the arrow keys walk, Enter confirms at the goal, Escape cancels.
    </p>
  </div>
);
```

La garde `tone="default"` ci-dessus est la variante neutre — le même parcours sans l'emphase danger, qui est la bonne forme pour un acte de style « transfer ownership » dont les conséquences sont réversibles.

**Vue seulement.** Il n'y a pas de jumeau Rust pour ce composant, donc chaque exemple de cette page est TSX uniquement ; la fenêtre de suppression qui l'héberge n'a pas non plus de composition Rust, et un hôte Rust qui a besoin d'une garde délibérée en bâtit une à côté du dialogue modal miré.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `label` | `String` | — | ✓ |
| `grabHint` | `String` | — | ✓ |
| `trackingHint` | `String` | — | ✓ |
| `seed` | `Number` | `null` | — |
| `turns` | `asPropType<[number, number]>(Array)` | `null` | — |
| `tone` | <code>String as PropType&lt;"default" &#124; "danger"&gt;</code> | `"danger"` | — |
| `disabled` | `Boolean` | `false` | — |
| `resetKey` | `Number` | `0` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `confirm` | — |
| `cancel` | `number` |

<!-- api:end -->

## Accessibilité

- La racine de la garde est un `role="group"` nommé par `label`, si bien que le groupe annonce ce qu'il va faire (« this workspace, group ») et contient le parcours.
- C'est une étape de tabulation (`tabindex="0"` quand elle est active, `-1` quand elle est `disabled`) avec un chemin clavier complet — `Space` pour saisir, les flèches pour diriger, `Enter` pour confirmer sur l'objectif, `Escape` pour annuler — donc le geste n'est jamais réservé au pointeur.
- La ligne d'indication est `aria-live="polite"` et rapporte la progression par bandes de 20 % (0, 20, 40, 60, 80, 100), recalculées dans les deux sens : le parcours donne à un utilisateur de lecteur d'écran les mêmes points de repère que la barre de progression visuelle donne à tout le monde.
- Le SVG de la voie et la poignée sont des décorations `aria-hidden` : rien de la polyligne n'est exposé, si bien que la géométrie peut changer d'un montage à l'autre sans qu'un lecteur d'écran ne rencontre jamais une forme dénuée de sens.
- Après un parcours terminé, tant que le parent agit dessus, la garde est `aria-busy` et la ligne d'indication montre un indicateur plutôt qu'une marque de succès — la garde ne sait pas si l'action du parent a réussi, et une coche revendiquerait un achèvement qu'elle ne possède pas. **Défaut de la source :** la racine de la garde ne rend `aria-busy="true"` que tant qu'une tentative est confirmée — l'état avant le parcours et pendant le parcours ne porte rien, et l'attribut n'est jamais apparié à la phase occupée que le parent possède réellement (l'indicateur de la ligne d'indication). Un lecteur d'écran entend donc le texte d'indication qui défile sans indication d'occupation sur le groupe pendant que la suppression s'exécute.
- `prefers-reduced-motion: reduce` remplace le ressort de retour par une réinitialisation instantanée ; le comportement de la garde est inchangé, seul le mouvement disparaît.

## Composants associés

- [DeleteGateWindow](./delete-gate-window.md) — la fenêtre de confirmation qui monte cette garde comme unique contrôle de confirmation, dans la teinte `danger`.
