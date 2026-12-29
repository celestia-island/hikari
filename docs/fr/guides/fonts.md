# Piles de polices

Hikari possède un seul vocabulaire typographique. Chaque décision de police qu'une application
prend doit se résoudre en l'un des trois jetons — jamais une pile littérale fabriquée à la main.

## Les jetons

| Jeton | Constante (runtime) | Rôle |
|---|---|---|
| `--font-sans` | `HIKARI_FONT_SANS` | Chrome de l'UI, libellés, toute copie localisée |
| `--font-reading` | `HIKARI_FONT_READING` | surfaces de lecture longue |
| `--font-mono` | `HIKARI_FONT_MONO` | données machine uniquement (voir la règle ci-dessous) |

Les jetons sont déclarés deux fois à dessein, et les copies doivent rester identiques octet pour
octet (`src/theme/fontStacks.contract.test.ts` verrouille ce point) :

- **Feuille statique** — `packages/vue/src/scale.scss` (vendorisée vers
  `src/styles/theme/scale.scss` pour les installations npm) : la peinture d'avant-démarrage et
  toute surface qui ne monte pas le contexte runtime.
- **Contexte runtime** — `packages/vue/src/theme/fontContext.ts` : chaque webui appelle
  `initFontContext()` au démarrage, qui redéclare les jetons comme variables CSS en ligne sur
  `<html>` (et respecte les surcharges utilisateur enregistrées).

Chaque police mono latine est suivie de polices CJK **sans d'UI** (`PingFang SC`, `Microsoft YaHei`,
`Noto Sans CJK SC`) avant le rattrapage générique `monospace` : les glyphes latins s'affichent en
mono, les glyphes CJK dans le sans d'UI. Cet ordre EST le contrat de sécurité CJK — le rattrapage
générique est là où vit la roulette fontconfig de la plateforme, et une police CJK dans une pile
mono qui l'omet atterrit sur un mono système arbitraire. Les polices kai/serif sont bannies de
toutes les piles.

## La règle : mono est pour les données machine

`--font-mono` est réservé aux **données machine** : identifiants, numéros d'instance, noms de
modèle, code, horodatages, littéraux de protocole — de l'ASCII que l'utilisateur lit comme des
données.

Il n'est **jamais** destiné au texte localisé ou rédigé par un humain. Un résultat de `t()`, un
titre de rapport, un nom d'état — tout ce qui peut porter du CJK (ou n'importe quelle écriture non
latine) — s'affiche dans `--font-sans`. Les piles mono ne portent aucun glyphe CJK ; mettre de la
copie localisée en mono fait tomber chaque glyphe non latin sur un repli système dépendant de la
plateforme qui détonne visiblement avec le reste de l'UI (l'incident topic-map du 2026-11-07 :
«创建中» s'affichait dans un mono système aléatoire sous Linux).

Une seule pastille peut porter les deux polices — afficher l'identité en mono et le statut localisé
en sans (classe conditionnelle / deux spans). Jamais une police mono uniforme sur un contenu
mixte.

## Les couches utilitaires doivent aliaser le jeton

Si une application hôte livre des classes utilitaires (thèmes UnoCSS / Tailwind), leurs entrées
`font-mono` / `font-sans` doivent aliaser les jetons :

```ts
fontFamily: {
  sans: "var(--font-sans)",
  mono: "var(--font-mono)",
}
```

Une pile littérale dans un utilitaire contourne les deux copies ci-dessus — elle ne verra pas le
contexte runtime, ne recevra pas les correctifs de sécurité CJK et dérivera (c'est exactement ainsi
qu'un utilitaire `JetBrains Mono, Fira Code, …, mono` est parti en aval sans aucune couverture CJK).
Les piles littérales canoniques vivent à exactement deux endroits : `fontContext.ts` et
`scale.scss`. Une copie de repli en variable Sass (`src/components/_hikari-vars.scss`) reflète les
deux piles pour les replis `var(--font-*, …)` qu'utilisent les feuilles de composants — les quatre
copies sont épinglées les unes aux autres par `fontStacks.contract.test.ts`, si bien qu'ajouter une
police n'importe où ailleurs signifie mettre à jour chaque copie ou faire échouer la suite.
