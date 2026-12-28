# Navigation douce : un seul contexte de routeur pour la famille

Un saut dans le site soit échange la page en place, soit c'est une navigation complète — et
tout échec doit atterrir sur la navigation complète, jamais sur une page morte. La famille
n'a qu'UN seul contexte de navigation douce : `runtime/softNavigation.ts` de hikari. Tout
hôte MPA qui veut des sauts sans flash blanc — la coquille de documentation lagrange
aujourd'hui, tout futur runtime d'hôte — l'installe, câble deux callbacks et ne réécrit
jamais sa propre séquence fetch/swap/repli.

## L'échelle des replis

La navigation douce est une optimisation, jamais une dépendance de correction. Tout échec
atterrit sur une navigation complète du navigateur (le chemin MPA ordinaire) :

- **Avant l'installation** — un `navigateTo` programmatique émis avant le démarrage de l'hôte
  passe par `location.assign`.
- **La porte** — une URL qui n'est pas un document de même origine (cross-origin,
  non-`.html`) passe par la navigation ordinaire à sa propre porte.
- **Échec de fetch/parse** — l'ancienne page est toujours vivante ; `location.assign`
  re-navigue.
- **Un échange raté après le démontage** (point de montage de la coquille disparu, callback
  de mise à jour qui lève et dont la reprise échoue aussi) — `location.assign` est la sortie
  honnête : la récupération au démarrage de la page cible s'exécute alors contre un document
  neuf.
- **Un échec de montage après l'échange** — également `location.assign`. L'ancien comportement
  (journaliser et continuer) laissait « URL avancée, page morte » : le contrat de démarrage
  avait déjà tourné sur un document incapable de le satisfaire, et rien ne le récupérerait
  jamais. Un chargement neuf rejoue tout le contrat.

## L'ordre de validation porte la charge

Sous une View Transition, le callback de mise à jour — et donc l'échange DOM — est DIFFÉRÉ.
Pousser l'historique et relancer le montage de l'hôte avant que `updateCallbackDone` ne se
règle hydrate l'ANCIEN markup : le lecteur voit le nouveau contenu sans rien de câblé,
strictement pire que le flash blanc que ce routeur supprime. Le pipeline attend
`updateCallbackDone` AVANT `pushState` + `rerun` (mesuré dans Chromium réel ; le défaut a
survécu à six tournées de revue toutes vertes dans lagrange #224 parce que happy-dom n'a pas
de View Transition).

Un `updateCallbackDone` RÉSOLU dit « le callback a tourné », pas « l'échange a atterri » — une
coquille disparue fait renvoyer false à l'échange au sein d'une transition parfaitement
résolue. Le verdict du callback traverse l'await, et une validation ratée repasse à l'échelle
des replis.

## L'unique contexte

`installSoftNavigation(host, options)` installe le pipeline une fois par page (une seconde
installation est un no-op bruyant : elle avertit et garde le PREMIER hôte enregistré) :

- `applyPayload(payload)` / `applyMarkup(markup)` — les deux écrivains de l'échange (les
  hôtes réels gardent le payload et le markup dans des nœuds différents). Renvoyer false
  signale un nœud disparu ; le routeur se replie plutôt que d'absorber l'échec en place.
- `unmountPage()` — démonte l'application vivante de la page sortante AVANT toute écriture de
  markup.
- `rerun()` — rend vivant le document échangé. Un rejet passe par l'échelle des replis.
- `select(doc)` — facultatif ; extrait les pièces du document récupéré. Le défaut lit
  `#lagrange-page-data` (payload) et `#app` (markup) — les formes de la coquille de
  documentation.
- `applyMeta(doc)` — facultatif ; le défaut écrit `document.title`, `<html lang>` et la méta
  description depuis le document récupéré. Une navigation douce qui laisse derrière elle le
  titre d'onglet et la langue de l'ancienne page est un défaut (le résidu de lagrange #224
  que ce défaut clôt).
- `onPush()` — facultatif ; le défaut fait défiler la vue tout en haut sur une navigation
  neuve (les entrées précédent/suivant restaurent leur propre défilement via le
  `scrollRestoration` du navigateur).
- `options.documentSuffix` — le suffixe de chemin navigable en douceur, `".html"` par défaut.

`navigateTo(href)` est l'entrée programmatique (liens de la barre latérale, sélecteurs de
langue) : avant l'installation, il passe par `location.assign` ; après l'installation, il
exécute le même pipeline qu'un clic. L'interception exclut les clics modifiés, les boutons
non primaires, `target` != `_self`, les liens `download`, **toute cible de fragment** — un
commit par pushState ne peut pas produire le défilement vers le fragment (le saut de hash du
navigateur ne s'exécute que sur une vraie navigation), donc les liens à fragment prennent la
navigation complète, qui gère le défilement nativement — et les href cross-origin /
non-document.

Le pipeline se déclare au registre du runtime (`readHkRuntime("softNavigation")`) à
l'installation et émet une impulsion à chaque navigation douce et à chaque repli vers une
navigation complète, pour que les occurrences en production soient comptables.

## Un exemple en marche

Les formes par défaut sont exportées pour qu'un hôte puisse les réutiliser au lieu de
réécrire les sélecteurs de la coquille de documentation. La carte analyse un petit document
d'échantillon au montage et montre ce que `defaultSelect` extrait : le JSON de payload depuis
`#lagrange-page-data` et le markup à l'intérieur de `#app`.

```hikari tsx
import { onMounted, ref } from "vue";
import { defaultSelect } from "@celestia-island/hikari/runtime";

const sampleHtml = `<!doctype html>
<html lang="en">
  <head><title>Components — Button</title></head>
  <body>
    <script id="lagrange-page-data" type="application/json">{"page":"button"}</script>
    <div id="app"><main>Button page body</main></div>
  </body>
</html>`;

export default {
  setup() {
    const payload = ref<string | null>(null);
    const markup = ref<string | null>(null);

    onMounted(() => {
      const doc = new DOMParser().parseFromString(sampleHtml, "text/html");
      const selected = defaultSelect(doc);
      payload.value = selected ? selected.payload : null;
      markup.value = selected ? selected.markup : null;
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`payload: ${payload.value ?? "not read yet"}`}</p>
        <p>{`markup: ${markup.value ?? "not read yet"}`}</p>
      </div>
    );
  },
};
```

Un document sans l'un ou l'autre nœud fait renvoyer `null` à `defaultSelect`, et le pipeline
traite cela comme un hôte incapable de rendre la page et remet la navigation au repli de
navigation complète. L'argument `doc` est le document cible analysé que le pipeline a déjà
récupéré — le callback ne récupère jamais rien.

La coquille documentée installe le pipeline au démarrage ; une carte vivante ne doit pas
rappeler `installSoftNavigation` (une seconde installation avertit et garde le premier hôte).
`navigateTo` est l'entrée programmatique que la coquille installée expose, et le bouton
ci-dessous utilise l'installation propre de la coquille de documentation pour sauter vers une
autre page sur place.

```hikari tsx
import { navigateTo } from "@celestia-island/hikari/runtime";

export default () => (
  <div style={{ display: "grid", gap: "8px" }}>
    <button
      type="button"
      onClick={() => { void navigateTo("../components/button.html"); }}
    >
      Open the Button page through soft navigation
    </button>
    <p>Clicking leaves this page without a white flash; the docs shell swaps it in place.</p>
  </div>
);
```

Cliquer quitte cette page : la coquille de documentation a déjà installé le contexte, donc
`navigateTo` suit son fetch, son échange et son ordre de validation au lieu d'assigner
`location`. Dans un hôte qui n'a pas encore installé le routeur, le même appel retombe sur
`location.assign`, qui est le premier barreau de l'échelle ci-dessus.

## Qui le consomme

- **La coquille de documentation lagrange** — câble `applyPayload`/`applyMarkup` sur sa
  balise script `#lagrange-page-data` et son point de montage `#app`, `rerun` sur sa mise en
  place de page, et importe `navigateTo` pour la barre latérale et le sélecteur de langue.
  Elle ne détient aucun code de fetch/swap à elle.
- **Tout futur hôte MPA** — importe le même pipeline à portée de module et détient la même
  échelle de replis, le même ordre de validation et la même porte d'interception.

## Ce qui n'a pas sa place ici

Un hôte qui importe `fetch` + échange `innerHTML` + `history.pushState` pour les sauts dans le
site est une bifurcation du routeur : il réapprend l'ordre VT, les abandons de navigation
périmée et l'échelle de replis que le runtime gère déjà, et réarme le défaut de page morte à
chaque nouvel appelant. L'exception est une frontière d'hôte qui ne peut pas atteindre le
bundle du tout — et celle-là recopie le contrat, bruyamment.

## Pages associées

- [Vue d'ensemble](./overview.md) — la carte de la section et la liste de contrôle de l'ordre
  de démarrage.
- [Le presse-papiers : un seul contexte pour la famille](./clipboard.md) — le contexte MPA
  frère migré dans la même étape.
- [FaceShell](../components/face-shell.md) — la coquille dont le point de montage est échangé
  par un select d'hôte.
- [Chrome de page : la grammaire de la barre d'actions](../design/page-chrome.md) — le chrome
  de page qu'une navigation douce doit garder cohérent.
