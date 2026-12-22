---
title: Chiffre de compte à rebours
icon: timer
component:
  layer: layer1
  group: data-display
  order: 120
  vue: HkCountdownDigit
  rust: CountdownDigit
---

# CountdownDigit Chiffre de compte à rebours

`HkCountdownDigit` est une cellule de compte à rebours roulante unique — `5s`, `4s`, `3s` — qui fait basculer le chiffre sortant vers le haut et hors de vue pendant que le chiffre entrant glisse depuis le bas. Chaque changement recrée la paire de bascule, ce qui redémarre les deux images clés à zéro, si bien que le roulement se lit comme un battement plutôt que comme un re-rendu. Il est autonome : les deux images clés voyagent dans l'élément `<style>` en ligne propre au composant, donc le chiffre fonctionne partout sans importer de feuille de style.

- C'est une *cellule*, pas une horloge : un compte à rebours `HH:MM:SS` complet est une rangée de ces cellules, une par chiffre, chacune pilotée par sa propre valeur. Passez `unit={null}` à toutes les cellules sauf la dernière pour que la rangée se lise comme une seule durée au lieu de répéter l'unité.
- L'unité `s` de queue est peinte à 0,75 em et 60 % d'opacité, pour que la cellule se lise comme une durée sans concurrencer le chiffre.
- Quand le temps restant doit être lu exactement plutôt que ressenti, placez à côté une lecture en texte nu — le roulement est une décoration par-dessus un nombre que l'hôte connaît déjà.

## Importation

```tsx
import { HkCountdownDigit } from "@celestia-island/hikari";
```

```rust
use hikari_components::*;          // CountdownDigit
use hikari_components::prelude::*; // rsx!, VNode
```

## Paliers statiques

La cellule rend `String(value)` — un entier, un décimal simple, `0`. L'exemple Vue ci-dessous est actif : il décompte depuis 5 une fois par seconde et roule à chaque changement. La barrière Rust rend les mêmes valeurs en rangée fixe, parce que la capture fige une image et ne peut pas porter la bascule de 0,3 s ; chaque cellule y montre son chiffre au repos.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownDigit } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const remaining = ref(5);
const timer = setInterval(() => {
  remaining.value = remaining.value > 0 ? remaining.value - 1 : 0;
}, 1000);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={remaining.value} />
    <span>until the next retry</span>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 5.0, instance_key: "step-5".to_string() }
        CountdownDigit { value: 4.0, instance_key: "step-4".to_string() }
        CountdownDigit { value: 3.0, instance_key: "step-3".to_string() }
        CountdownDigit { value: 0.0, instance_key: "step-0".to_string() }
    }
}
```

## Une image d'un roulement

Une image est une paire : la tranche sortante (`hk-flip-out`, animée vers le haut et dehors) et la tranche entrante (`hk-flip-in`, en absolu dans la fenêtre `1ch` et animée depuis le bas). Le premier rendu apparie la valeur avec elle-même, donc rien ne bouge ; un changement fait sortir le libellé précédent et incrémente la génération du slot ; une valeur répétée ne fait rien. Le miroir Rust indexe le slot par cette génération, ce qui est l'incrément `:key` de Vue exprimé par le diff d'enfants indexés.

En Rust, la mémoire de bascule vit dans un registre par fil indexé par `instance_key`, parce que le miroir n'a pas d'état de composant par instance — deux chiffres sur un même écran ont besoin de deux clés distinctes. L'exemple Vue ci-dessous est actif (une pression redémarre le roulement en changeant la valeur) ; la barrière Rust rend la valeur avec une clé distincte et, la barrière ne la rendant qu'une fois, montre l'image au repos.

```hikari tsx
import { ref } from "vue";
import { HkCountdownDigit, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const step = ref(3);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownDigit value={step.value} />
    <HkButton onClick={() => { step.value = step.value > 0 ? step.value - 1 : 3; }}>Next</HkButton>
  </div>
);
```

```hikari rust
rsx! {
    div { style: "display:flex;align-items:center;gap:12px;font-size:28px",
        CountdownDigit { value: 3.0, instance_key: "retry-cell".to_string() }
        span { style: "font-size:0.5em", "Every change restarts the roll." }
    }
}
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | `Number` | `0` | — |
| `unit` | <code>String as PropType&lt;string &#124; null&gt;</code> | `"s"` | — |

### Rust

**Propriétés** — `CountdownDigit`

| Propriété | Type | Défaut | Description |
| --- | --- | --- | --- |
| `value` | `f64` | `0.0` | The countdown value (Vue: `value`, Number, default 0). |
| `instance_key` | `String` | `""` | Mirror-only: instance identity for the flip registry (see the header state note). |

<!-- api:end -->

## Accessibilité

- La cellule est un `span` de texte : le chiffre et l'unité `s` sont tous deux lus, dans cet ordre. Rien n'est caché aux technologies d'assistance et rien n'est annoncé poliment — la cellule ne déclare aucune région live.
- Un compte à rebours qui bat chaque seconde submergera un lecteur d'écran si vous l'enveloppez dans une région live. Annoncez plutôt l'*échéance* (une phrase hors de la cellule) ou une étape grossière, et laissez la cellule roulante comme retour visuel silencieux.
- La bascule n'est qu'animation ; un lecteur qui arrête les animations (`prefers-reduced-motion`) voit encore le chiffre au repos, qui est la même valeur que celle sur laquelle le mouvement se termine.
- Le miroir garde sa mémoire de bascule pendant toute la durée de vie du fil, sans accroche de démontage, si bien qu'une instance remontée réutilise son slot plutôt que d'en partir d'un neuf. C'est invisible pour un lecteur, mais c'est pourquoi deux cellules sur un même écran ne doivent pas partager un `instance_key`.

## Composants associés

- [HkDateTag](./date-tag.md) — un instant fixe, formaté pour la locale active, plutôt qu'une durée qui s'écoule.
- [HkStatusPill](./status-pill.md) — la lecture compacte à côté d'un compte à rebours quand un état de service compte plus que les secondes.
- [HkSpinner](./spinner.md) — l'indicateur d'attente indéfinie, quand il n'y a aucun nombre à décompter.
