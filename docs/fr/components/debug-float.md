---
title: Fenêtre de débogage
icon: wrench
component:
  layer: layer3
  group: window-desktop
  order: 470
  vue: HkDebugFloat
---

# DebugFloat Fenêtre de débogage

`HkDebugFloat` est le logement amont, indépendant des panneaux, des lectures de débogage — FPS, compteurs de ticks, statistiques de cache — qui sinon fuient dans l'habillage du produit. C'est une fenêtre fixée à la fenêtre d'affichage qu'un hôte monte **une fois** et alimente d'un contenu arbitraire par le slot par défaut, téléportée directement dans `<body>`.

Cette cible de téléportation est délibérée : la fenêtre va dans `document.body`, **pas** dans `#hk-overlay-root`. Une surcouche de débogage n'est pas un popup fonctionnel — elle ne doit pas rejoindre les bandes du gestionnaire de popups, le verrou de défilement ni l'espace d'empilement clos — si bien qu'elle se peint à `--hk-z-debug-float` (80000 par défaut), au-dessus de chaque échelon de l'habillage de contenu et strictement sous la racine de surcouche à 90000. Chaque dialogue modal, notification et infobulle qu'ouvre un utilisateur l'emporte encore sur elle.

- **DebugFloat n'existe qu'en Vue.** Il n'y a pas de jumeau Rust : `packages/components/src` ne livre aucun `#[component]` `DebugFloat` et le prelude n'a aucun `DebugFloatProps`. Un hôte wasip2 qui veut un HUD de débogage bâtit son propre panneau fixe — tout l'intérêt du composant est un comportement de pointeur et de fenêtre (glisser, effacement au survol, clic traversant) qu'une capture côté serveur ne peut pas exprimer.
- Un popup **fonctionnel** qui doit porter un rôle, un fil d'Ariane et un verrou de défilement est `Popover` / `Modal` ; ceux-là appartiennent à `#hk-overlay-root`.
- Un ancrage au-dessus d'une page ou d'un canevas qui fait partie de l'habillage du produit est `DockBar` ; une lecture de débogage doit pouvoir disparaître entièrement.
- Les journaux longs appartiennent à [LogWindow](./log-window.md) ; cette fenêtre est pour une poignée de chiffres vivants.

## Importation

```tsx
import { HkDebugFloat, type HkDebugFloatCorner, type HkDebugFloatSection } from "@celestia-island/hikari";
```

Le barillet exporte le composant comme `HkDebugFloat` plus les trois types qu'il consomme : `HkDebugFloatCorner` (le coin d'ancrage), `HkDebugFloatSection` (`{ key, label }`) et `HkDebugFloatPersisted` (l'enregistrement localStorage). Il n'y a pas de ligne `rust` sur cette page parce qu'il n'y a rien à importer côté Rust.

## Habillage, coins et largeur

`chrome` choisit la peau de la fenêtre. `"header"` (par défaut) est la barre de titre classique : une poignée de glisser avec un span de titre et, sauf si `closable={false}`, une croix de fermeture. `"none"` est un HUD nu — aucune barre de titre, tout le corps est la poignée de glisser, et le contrôle de fermeture ainsi que les puces de section passent dans une surcouche révélée au survol, épinglée au coin de la fenêtre.

`position` ancre la fenêtre à un coin de la fenêtre d'affichage (`bottom-right` par défaut) avec `offset` px d'air, et `width` est soit un nombre de px (280 par défaut), soit la chaîne `"auto"`, qui dimensionne la fenêtre sur son contenu par `max-content` avec une garde de fenêtre pour que les longues lignes monospace — chaînes d'adaptateur GPU, listes complètes de percentiles — ne soient jamais rognées par le siège.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <HkDebugFloat title="DEBUG" position="top-left">
    <p>60 FPS</p>
  </HkDebugFloat>
);
```

La fenêtre est téléportée dans `<body>`, donc l'aperçu la montre épinglée au coin de la fenêtre d'affichage du *cadre d'aperçu* plutôt qu'en ligne dans la carte — c'est le composant qui fonctionne comme prévu, pas une rupture de mise en page. Fermez-la et elle disparaît avec son enregistrement persistant si un `persistKey` était posé.

## Effacement au survol, glisser et verrou de clic traversant

Survoler la fenêtre la fait passer à `hoverOpacity` (0,45 par défaut, une transition d'opacité seule d'environ 150 ms) pour que la page dessous reste lisible ; la quitter rétablit l'opacité pleine. Pendant un glisser, elle reste opaque — s'effacer en pleine prise cacherait ce que la main tient. Le fondu vit sur la carte intérieure `[data-el="fade"]`, pas sur la racine, pour que l'habillage de survol hors de ce sous-arbre reste lisible pendant que le contenu s'atténue.

Le glisser capture le pointeur et est borné à la fenêtre d'affichage (`clampDebugFloatPosition`), et les pressions sur `button`, `a`, `input`, `select` ou `textarea` ne déclenchent jamais de glisser. Une position prise persiste dans le style propre à la fenêtre et supplante entièrement l'ancrage au coin.

`interactive={false}` est le verrou de clic traversant : la fenêtre suspend **toutes** ses affordances de pointeur — effacement au survol, glisser, fermeture, révélation de surcouche — et peint `pointer-events: none`, si bien que les pointeurs passent à travers vers la page qu'elle mesure. Un sous-arbre que l'hôte marque `data-hk-debug-float-pointer` garde `pointer-events: auto`, ce qui est la façon dont exactement un contrôle de déverrouillage reste vivant dans un HUD verrouillé.

```hikari tsx
import { HkDebugFloat } from "@celestia-island/hikari";

export default () => (
  <div>
    <HkDebugFloat open chrome="none" position="bottom-left" width="auto">
      <p>tick 120,418 · cache 92%</p>
      <p>
        <button type="button" data-hk-debug-float-pointer="">Pin</button>
      </p>
    </HkDebugFloat>
  </div>
);
```

Le HUD sans en-tête ci-dessus montre les deux moitiés de l'idiome de verrou : la fenêtre elle-même est un corps nu (pas de barre de titre, glisser n'importe où), et l'unique `<button>` marqué `data-hk-debug-float-pointer` est le contrôle qui reste cliquable quand un hôte basculera plus tard `interactive` à faux depuis son propre état. `width="auto"` dimensionne le siège sur la ligne la plus longue.

## Sections, persistance et fermeture

Passer `sections` (`{ key, label }[]`) fait passer le corps du slot par défaut à un slot indexé par le même nom par section, et donne à chaque section une puce de bascule dans l'habillage de survol avec `aria-pressed`. Une section dont le slot est absent ne rend rien du tout — pas même une enveloppe vide — si bien que la liste des puces et la liste rendue peuvent différer. La visibilité se pilote par `visibleSections` (la liste des clés **visibles**) plus `update:visibleSections` ; non contrôlé, l'état interne est suivi comme les clés **cachées**, et la bascule le réécrit dans l'ordre des sections pour que la persistance reste déterministe.

Avec un `persistKey`, l'état ouvert, la position glissée et les sections cachées font l'aller-retour par `localStorage` sous `hk-debug-float:<persistKey>` et sont restaurés au remontage. L'enregistrement persistant stocke précisément les clés cachées pour qu'une section ajoutée plus tard à `sections` soit visible par défaut. `open` est `v-model:open`-able ; quand `defaultOpen` est utilisé, la valeur persistée l'emporte.

```hikari tsx
import { HkDebugFloat, type HkDebugFloatSection } from "@celestia-island/hikari";
import { ref } from "vue";

const sections: HkDebugFloatSection[] = [
  { key: "perf", label: "Perf" },
  { key: "cache", label: "Cache" },
];
const visible = ref(["perf"]);

export default () => (
  <HkDebugFloat
    title="DEBUG"
    sections={sections}
    v-model:visibleSections={visible.value}
    persistKey="docs-example"
  >
    {{
      perf: () => <p>60 FPS · 8.3 ms</p>,
      cache: () => <p>92% hit · 1,204 entries</p>,
    }}
  </HkDebugFloat>
);
```

Ici `visibleSections` est contrôlé et démarre à `["perf"]`, donc seule la puce Perf est pressée et seul son slot se peint ; presser « Cache » émet la prochaine liste dérivée plutôt que de muter le prop. Supprimez le `v-model` et les mêmes bascules persistent sous `hk-debug-float:docs-example` à la place.

<!-- api:start -->
## API

### Vue

**Propriétés**

| Nom | Type | Défaut | Obligatoire |
| --- | --- | --- | --- |
| `open` | `Boolean` | `undefined` | — |
| `title` | `String` | `undefined` | — |
| `chrome` | <code>String as PropType&lt;"header" &#124; "none"&gt;</code> | `"header"` | — |
| `position` | `String as PropType<HkDebugFloatCorner>` | `"bottom-right"` | — |
| `offset` | `Number` | `16` | — |
| `width` | <code>[Number, String] as PropType&lt;number &#124; "auto"&gt;</code> | `280` | — |
| `hoverOpacity` | `Number` | `0.45` | — |
| `closable` | `Boolean` | `true` | — |
| `interactive` | `Boolean` | `true` | — |
| `defaultOpen` | `Boolean` | `true` | — |
| `persistKey` | `String` | `undefined` | — |
| `sections` | `Array as PropType<HkDebugFloatSection[]>` | `undefined` | — |
| `visibleSections` | `Array as PropType<string[]>` | `undefined` | — |
| `zIndex` | `Number` | `HK_DEBUG_FLOAT_DOCUMENT_Z` | — |

**Événements**

| Événement | Argument |
| --- | --- |
| `update:open` | `boolean` |
| `update:visibleSections` | `string[]` |

<!-- api:end -->

## Accessibilité

- La fenêtre est un `role="group"` nommé par `aria-label`, qui est le prop `title` ou le repli localisé « DEBUG ». La garde porte sur `aria-label`, pas sur le rôle : un `title` vide laisse encore `role="group"` sur l'élément, si bien que la fenêtre devient un **groupe sans nom**. Un groupe n'est pas un repère et n'ajoute aucune étape de tabulation, donc le coût pratique est faible — mais passez quand même un titre ; « DEBUG » est un bon défaut et un nom vide n'est jamais meilleur.
- Les puces de section sont de vrais `<button type="button">` avec `aria-pressed={on}` ; l'état pressé n'est *pas* recopié dans le texte, si bien que les technologies d'assistance rapportent « Perf, toggle button, pressed » et qu'un hôte n'a pas besoin de dupliquer l'état dans le libellé.
- Le contrôle de fermeture est un `HIconButton` dont le seul nom est l'`aria-label` de la clé i18n `hikari::alert.close` (« Close »), et le glyphe est `aria-hidden`. La fermeture avec en-tête et celle sans en-tête partagent ce nom, si bien que deux fermetures n'apparaissent jamais à la fois et n'entrent jamais en collision.
- L'habillage de survol — les puces de section et la fermeture sans en-tête — est révélé au survol, pendant le glisser et au **focus interne au clavier**. Ce dernier cas est ce qui garde le HUD sans en-tête atteignable sans pointeur : tabuler dans la fenêtre fait monter la surcouche, et les contrôles qu'elle contient deviennent visibles et focalisables.
- La carte elle-même n'est ni région de défilement, ni repère, ni région live. Un chiffre qui change (un compteur de ticks) n'est annoncé que si l'hôte le marque ; le composant n'ajoute aucun `aria-live` nulle part.
- Le glisser n'est qu'au pointeur. La fenêtre n'expose ni déplacement ni redimensionnement au clavier, et une position persistée signifie que les utilisateurs au clavier démarrent là où le dernier glisser au pointeur l'a laissée — un hôte qui livre un HUD de débogage comme surface de première classe devrait aussi offrir un contrôle de réinitialisation ou de « retour au coin » dans le corps.
- Avec `interactive={false}`, toute la fenêtre sort de la portée du pointeur, mais pas de celle du clavier : le sous-arbre marqué `data-hk-debug-float-pointer` est encore tabulable. C'est le chemin de déverrouillage voulu, et c'est pourquoi le marqueur de verrou appartient à un vrai contrôle plutôt qu'à une enveloppe.

## Composants associés

- [LogWindow](./log-window.md) — la visionneuse de journaux à onglets, quand les données de débogage dépassent une poignée de chiffres vivants pour devenir des lignes ajoutées.
