# Défilement : une portée, un arbitre

Une vue composée défile comme une seule surface, pas comme un tas de boîtes de défilement
indépendantes : le conteneur défilant sous le pointeur passe en premier, et un geste qui
dépasse sa fin atterrit dans la vue principale dans le même événement. hikari possède cet
arbitrage dans un seul contexte — `provideScrollScope` et son arbitre — et chaque région de
défilement d'une vue composée le rejoint au lieu de combattre la page avec son propre
`overflow-y: auto`. La décision primary-first supplantée (#1791) est morte : depuis le
2026-12-28, le panneau sous le pointeur reçoit le geste tant qu'il a de la plage.

## Le contexte

`provideScrollScope({ id?, root? })` est appelé une fois dans le setup de la vue qui possède
la surface de défilement (`HkFaceShell` l'appelle pour la racine de sa coquille en mode
document ; le mode stage ne fournit rien, car ses faces possèdent leur propre défilement).
Il fournit un `ScrollScope` : un registre en lecture seule de `HTMLElement -> role`, une ref
`primary` (remplie automatiquement par le dernier enregistrement primary vivant),
`register(el, role)` (désenregistré automatiquement quand la portée d'effet appelante meurt)
et un `debugState()` sérialisable. L'option `root` est un getter qui lit une ref :
l'écouteur de wheel en phase de capture et non passif est installé sur cet élément et le
suit, si bien qu'une ref de modèle peut se résoudre après le setup. `useScrollScope()`
renvoie la portée la plus proche ou `null` ; il n'avertit jamais hors d'une instance de
composant.

Trois rôles existent : `primary` est la vue de contenu principale de la vue et la cible du
relais, `panel` est une région latérale que le pointeur arbitre, et `overlay` est tout le
reste (popovers, sélecteurs, modales, tables) — enregistré automatiquement par le moteur de
barre de défilement en surcouche et jamais arbitré. `installScrollScopeArbitration(root, scope)`
est la fine enveloppe DOM ; `arbitrateWheel(registry, primary, event)` est la décision pure
sur l'instantané du registre et les nombres de l'événement, si bien que la table de décision
est testable en unité sans événements DOM. `wheelDeltaPixels(event, pagePx)` normalise les
deltas de wheel (le mode ligne multiplie par `SCROLL_WHEEL_LINE_PX`) et ne nourrit que la
distance de défilement, jamais une décision.

## La table de décision de l'arbitre

La première correspondance gagne, et chaque verdict natif laisse le navigateur intact :

- ctrl ou meta enfoncé → natif (accord de zoom du navigateur).
- `deltaY` vaut 0 ou `|deltaX|` domine `|deltaY|` → natif (intention horizontale ; seul un
  geste à dominante verticale est arbitré).
- aucun élément enregistré dans `composedPath()` → natif.
- le rôle de la correspondance la plus profonde n'est pas `panel` → natif (`primary` et
  `overlay` sont déjà la meilleure intention du pointeur).
- le panneau est épuisé vers le geste (au plus 0,5 px de course) → la distance convertie
  ENTIÈRE va au primary quand il a de la plage ; sans primary utilisable, le panneau garde
  l'événement nativement.
- le panneau a de la place → le panneau passe EN PREMIER, piloté par la distance du geste
  bornée à sa plage restante, et le résidu relaie au primary dans le MÊME événement.

## Le moteur en surcouche, les fenêtres de défilement et les registrars

`HkScrollContainer` est la manière standard de construire un conteneur défilant, et sa prop
`scopeRole` transmet le rôle à l'attache du moteur en surcouche : `HkFaceShell` passe
`primary` pour sa vue de contenu en mode document, `HkSidebar` passe `panel`, et un
`scopeRole` omis vaut `overlay` par défaut. Une vue qui ignore la portée est sans risque :
`attachOverlayScrollbars` enregistre chaque vue à laquelle il s'attache comme `overlay`,
donc toute région de défilement pend en principe au contexte même quand elle n'est jamais
arbitrée.

La fenêtre de défilement est le contexte de virtualisation de `HkScrollContainer mode="windowed"` :
il appelle `provideScrollWindow(viewportRef, overscanScreens)` pour son sous-arbre, et
`HkWindowedItem` l'injecte via `useScrollWindow()` (qui renvoie `null` hors d'un conteneur
fenêtré). Les deux fonctions vivent dans `@celestia-island/hikari/runtime`, pas dans le
barillet racine. Le registrar de progression de défilement est le troisième contexte de
défilement : `HK_SCROLL_PROGRESS_REGISTRAR` est fourni par `HkScrollProgressDock` et
injecté par `HkTable` et `HkCardList` ; le dock injecte aussi la vue et
les clés d'hôte du conteneur, et `HkFaceShell` conditionne la fonctionnalité avec la clé
`ALLOWED` (sa prop `scrollProgress`).

## Un exemple en marche : une portée, deux scrollers

Cette carte fournit sa propre portée sur un élément enveloppe et place un panneau et un
primary à l'intérieur. Placez le pointeur sur le volet de gauche et faites défiler : le
panneau consomme le geste tant qu'il a de la plage, et le même geste continue dans le
primary dès que le panneau atteint sa fin — aucun cran supplémentaire n'est perdu à la
frontière.

```hikari tsx
import { defineComponent, ref, type CSSProperties } from "vue";
import { HkScrollContainer, provideScrollScope } from "@celestia-island/hikari";

const rows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default defineComponent({
  name: "ScrollScopeDemo",
  setup() {
    const root = ref<HTMLElement | null>(null);
    provideScrollScope({ id: "docs-scroll-demo", root: () => root.value });
    return () => (
      <div ref={root} style={{ display: "flex", gap: "12px", height: "220px" }}>
        <div style={{ width: "40%", height: "100%" }}>
          <HkScrollContainer scopeRole="panel" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={row}>{`Panel ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
        <div style={{ width: "60%", height: "100%" }}>
          <HkScrollContainer scopeRole="primary" style={pane}>
            <div style={{ display: "grid", gap: "8px" }}>
              {rows.map((row) => (
                <p key={`p-${row}`}>{`Primary ${row}`}</p>
              ))}
            </div>
          </HkScrollContainer>
        </div>
      </div>
    );
  },
});
```

Chaque volet garde sa propre barre de défilement en surcouche et son propre défilement
clavier ; l'arbitre ne change que l'endroit où atterrit un événement de wheel. La portée lit
`primary` depuis le dernier enregistrement primary vivant, si bien que les deux rôles ne
sont jamais liés à un ordre DOM.

## Un exemple en marche : des lignes fenêtrées

Le même conteneur en mode `windowed` fournit le contexte de fenêtre de défilement ; chaque
`HkWindowedItem` ne rend du contenu réel que dans la vue plus le tampon d'overscan, et un
espace réservé mesuré ailleurs. Deux cents lignes restent bon marché parce que les lignes
lointaines sont des espaces réservés, pas du contenu absent.

```hikari tsx
import { type CSSProperties } from "vue";
import { HkScrollContainer, HkWindowedItem } from "@celestia-island/hikari";

const items = Array.from({ length: 200 }, (_, index) => `Windowed row ${index + 1}`);
const pane: CSSProperties = { height: "200px", width: "100%" };

export default () => (
  <HkScrollContainer mode="windowed" overscanScreens={1} style={pane}>
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item) => (
        <HkWindowedItem key={item} overscanScreens={1} estimatedHeight={64}>
          <p>{item}</p>
        </HkWindowedItem>
      ))}
    </div>
  </HkScrollContainer>
);
```

Les lignes situées hors de la fenêtre rendent un espace réservé de la hauteur estimée
jusqu'à ce qu'elles aient été mesurées une fois ; le conteneur apprend leurs hauteurs réelles
via `onceFrame` après la mesure plutôt que via un minuteur.

## Qui le consomme

- **Coquilles** — `HkFaceShell` fournit la portée en mode document et installe l'arbitre sur
  la racine de la coquille ; `HkAdminShell` la compose et hérite du même contexte.
- **Composants défilants** — `HkScrollContainer`, `HkSidebar`, `HkModal`, `HkDrawer`,
  `HkPopover`, `HkSelectPanel`, `HkTable`, `HkMasterDetail`, `HkNotificationBell`,
  `HkSearchTrigger`, `HkMarkdownEditor`, `HkMarkdownRenderer`, `HkTemplateField` et
  `HkErrorLanding` lisent `useScrollScope`.
- **La famille fenêtrée** — `HkWindowedItem` injecte la fenêtre de défilement ; la fenêtre
  elle-même est fournie par `HkScrollContainer` en mode `windowed`.
- **Le dock de progression de défilement** — `HkScrollProgressDock` fournit le registrar ;
  `HkTable` et `HkCardList` l'injectent et rapportent la géométrie de leurs lignes.
- **Les hôtes en aval** — lagrange et chest héritent la portée via `HkFaceShell` sans appeler
  `useScrollScope` directement.

## Ce qui n'a pas sa place ici

Un hôte qui ajoute son propre écouteur de wheel au niveau du document pour décider quel volet
défile est une bifurcation de l'arbitre : il réapprend la décision pointer-first, le test de
plage à epsilon et le relais dans le même événement, et deux arbitres sur une page se
combattent. Un volet qui ne doit pas être arbitré reste simplement `overlay` — la barre de
défilement en surcouche l'enregistre déjà. Il n'y a pas encore de miroir Rust de ce contexte :
le `face_shell.rs` Rust déclare explicitement la portée de défilement Vue-only, et un miroir
réclame le travail sur le registre et le hook wheel de tairitsu ; ne promettez pas de barrière
Rust avant que cela n'atterrisse.

## Pages associées

- [ScrollContainer](../components/scroll-container.md) — la surface du composant de la
  portée, avec `scopeRole`, `mode` et le chrome en surcouche.
- [WindowedItem](../components/windowed-item.md) — une ligne du contexte fenêtré.
- [ScrollProgressDock](../components/scroll-progress-dock.md) — le fournisseur du registrar
  et sa surface de saut.
- [Sidebar](../components/sidebar.md) — l'enregistrement `panel`.
- [FaceShell](../components/face-shell.md) — le propriétaire du document qui fournit la
  portée et installe l'arbitre.
- [Chrome de page : la grammaire de la barre d'actions](../design/page-chrome.md) — la
  grammaire de coquille dans laquelle vit le contexte de défilement.
