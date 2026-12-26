---
title: Nombre de compte à rebours
icon: hash
component:
  layer: layer1
  group: data-display
  order: 125
  vue: HkCountdownNumber
---

# CountdownNumber Nombre de compte à rebours

`HkCountdownNumber` rend une chaîne numérique déjà formatée — `147`, `1.2k`, `9.8s`, `15`, `12,345` — comme une rangée de cellules à bascule : chaque chiffre reçoit sa propre cellule de compteur `1ch`, et tout autre caractère (`k`, `.`, `s`, `,`, `:`, `%`, une espace) reste du texte statique. Une valeur numérique est convertie en chaîne telle quelle ; le composant n'applique aucun formatage.

- Un changement ne fait basculer que les cellules numériques dont le caractère a changé, avec les mêmes images clés `hk-flip-out` / `hk-flip-in` que [HkCountdownDigit](./countdown-digit.md) (l'ancien chiffre sort vers le haut, le nouveau entre par le bas, 300 ms). Chaque nouvelle bascule re-clé la cellule pour que les images clés repartent de 0 %.
- Un changement de longueur de chaîne reconstruit toute la rangée — les chiffres ne sont jamais alignés par position entre deux longueurs : `99` vers `100` donne une rangée neuve plutôt qu'un décalage d'anciens chiffres.
- La graisse et la taille sont héritées du texte environnant : aucune surcharge en gras et aucune taille em fixe ne sont portées par le composant. Les cellules numériques utilisent des chiffres tabulaires, une largeur `1ch`, une hauteur de ligne `1em` et un débordement coupé.
- `[D]` Vue uniquement : ce composant n'a pas de miroir Rust.

## Importation

```tsx
import { HkCountdownNumber } from "@celestia-island/hikari";
```

## Paliers statiques

Le premier rendu aligne une cellule par chiffre et un span statique par séparateur, sans aucune bascule. L'exemple ci-dessous saute toutes les 800 ms — une valeur décimale formatée — et seul le chiffre modifié roule.

```hikari tsx
import { onUnmounted, ref } from "vue";
import { HkCountdownNumber } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const processed = ref(147);
const timer = setInterval(() => {
  processed.value = processed.value > 0 ? processed.value - 1 : 147;
}, 800);
onUnmounted(() => clearInterval(timer));

const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={processed.value} label={`${processed.value} rows processed`} />
    <span>rows processed</span>
  </div>
);
```

## Une image d'un roulement

Une image de bascule est une paire dans la cellule numérique modifiée : le chiffre sortant (`hk-flip-out`, animé vers le haut et sortant) et le chiffre entrant (`hk-flip-in`, en absolu dans la fenêtre `1ch` et animé depuis le bas). Les cellules numériques inchangées gardent leur nœud DOM et ne s'animent pas ; une valeur identique ne fait rien. Quand la longueur de chaîne change, toutes les cellules sont reconstruites au repos à la place.

L'exemple ci-dessous parcourt des durées formatées de même longueur que peut porter une bande de statistiques de journal de tâches : seuls les chiffres modifiés basculent, tandis que les séparateurs et l'unité finale restent fixes. Un changement de longueur de chaîne reconstruirait toute la rangée à la place.

```hikari tsx
import { ref } from "vue";
import { HkCountdownNumber, HkButton } from "@celestia-island/hikari";
import type { CSSProperties } from "vue";

const samples = ["9.1s", "9.2s", "9.3s", "9.4s"];
const index = ref(0);
const row: CSSProperties = { display: "flex", alignItems: "center", gap: "12px", fontSize: "28px" };

export default () => (
  <div style={row}>
    <HkCountdownNumber value={samples[index.value]} />
    <HkButton onClick={() => { index.value = (index.value + 1) % samples.length; }}>Next</HkButton>
  </div>
);
```

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `value` | <code>[String, Number] as PropType&lt;string &#124; number&gt;</code> | — | ✓ |
| `label` | `String` | `undefined` | — |

<!-- api:end -->

## Accessibilité

- La racine est un `span` avec `role="img"` et un nom accessible : `label` lorsqu'il est fourni, sinon le texte de la valeur courante (`12,345`).
- Chaque cellule numérique porte `aria-hidden="true"` : pendant une bascule elle contient à la fois l'ancien et le nouveau chiffre, et les technologies d'assistance doivent lire le seul nom de la racine plutôt que les deux chiffres.
- Passez `label` quand la chaîne formatée brute manque de contexte — `147 rows processed` plutôt que `147` — car le lecteur d'écran n'annonce que ce libellé.
- Une lecture qui change toutes les 200 ms à 1 s ne doit pas être entourée d'une live region. Annoncez les jalons ou la phrase environnante et laissez le compteur qui roule comme retour visuel silencieux.
- La bascule n'est qu'une animation. Quand les animations sont en pause (`prefers-reduced-motion` ou `html[data-css-animations="0"]`), un repli cronBus par cellule fixe la bascule sur le nouveau chiffre 350 ms après le changement, si bien que l'ancien chiffre ne peut pas traîner.

## Composants associés

- [HkCountdownDigit](./countdown-digit.md) — une cellule de compte à rebours roulante unique avec unité finale.
- [HkRollingNumber](./rolling-number.md) — une lecture par caractère avec un roulement glissant de 100 ms.
- [HkStatusPill](./status-pill.md) — une lecture compacte à côté du nombre quand un état de service prime.
