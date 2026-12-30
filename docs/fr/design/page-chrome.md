# Chrome de page : la grammaire de la barre d'actions

Les pages d'administration et de console partagent UN contrat d'en-tête : la
page possède le cluster d'actions en haut à droite via des slots à objet
déclaré, et c'est dans ce cluster — pas dans le corps de la page — que vivent
ses affordances principales.

## Les slots canoniques

Chaque enregistrement déclare un OBJET ; le cluster rend les slots canoniques
par rang, indépendamment de l'ordre d'enregistrement des vues :

```text
[créer | principal][filtrer][rechercher][fenêtre]
```

Le slot rafraîchir est RETIRÉ (2026-12-03) : plus aucune page n'embarque de
bouton de rafraîchissement, donc rien ne se rend à ce rang. Un enregistrement
qui nomme encore Refresh est un reliquat — il se rend dans la zone
personnalisée.

Les enregistrements dont l'objet n'est pas un slot canonique sont des
personnalisés : ils se rendent APRÈS la zone canonique, tassés de droite à
gauche en ordre d'enregistrement inverse — la zone canonique ne bouge jamais.

## La règle de création

L'action de création principale d'une page — celle qui crée une nouvelle
entité de premier niveau (un fournisseur, un canal, un groupe, une règle
d'accès, un thème sur la ligne partagée) — est un **bouton plein et libellé**
(`HkButton` en `primary`, `sm` : glyphe plus et titre visible) au **bord gauche
du cluster en haut à droite**. Ce n'est jamais une icône plus nue, et jamais un
bouton isolé dans le corps de la page.

Le libellé visible est le nom du bouton, et il reste le nom accessible de la
forme repliée ; la page continue de posséder sa propre boîte de dialogue de
création.

Sous 640 px, le libellé se replie en carré d'icône (`collapseLabel`), et le nom
accessible garde la même chaîne.

**Les ajouts contextuels restent hors de la barre d'actions de la page.** Un plus qui ajoute une ligne à une
sous-liste dans un éditeur, une boîte de dialogue, un assistant ou une carte
(« ajouter une ligne de modèle », « ajouter un membre », « ajouter un montage »)
fait partie de la grammaire locale, pas de l'action de création de la page. Sa forme standard est le verbe d'ajout de l'en-tête de section : un `HkSectionHeader`
au-dessus de la liste avec `add` — un bouton icône plus fantôme de 24 px au bord final du titre de la section, dont le nom accessible prend par défaut le titre, qui émet `add`. Quand le déclencheur a besoin de plus que le verbe (le `aria-haspopup` / `aria-expanded` d'un menu ancré, une ancre span), garde le même bouton standard dans la fente `actions` avec ces attributs ; ne reviens jamais à un bouton étiqueté sous la liste.

## La règle de l'action principale

Quand l'entrée principale d'une page n'est PAS une création — elle connecte,
ouvre une session, lance quelque chose — cette action s'enregistre dans le
slot **principal** (`primary`) : un bouton solide et titré (`HkButton`, `primary`, `sm`)
portant le glyphe PROPRE de la page, assis au bord gauche du cluster
exactement comme une création (c'est le même siège : « l'entrée principale de
la page »). Le plus est la forme exclusive de la création ; une action
principale ne l'emprunte jamais, et elle ne vit jamais dans le corps de la
page non plus.

Une page déclare une création OU une action principale, jamais les deux :
elles partagent le rang 0, donc les déclarer toutes les deux les rend côte à
côte dans l'ordre d'enregistrement. Les cartes du corps de la page ne font
pas exception : une page qui déclare une action principale ne laisse pas ses
cartes déclarer une création.

Implémentation de référence : `usePagePrimaryAction` (le titre et le glyphe
sont des fonctions résolues à chaque rendu de l'en-tête ; `disabled` /
`loading` / `title` portent les verdicts de la page). `title` est le canal de raison du bouton ACTIF : un contrôle désactivé nativement absorbe son infobulle, donc une page qui doit expliquer un refus garde le bouton actif, écrit le verdict dans `title` et l'annonce par un toast au clic ; `disabled` sert à « rien à faire là ». Sous 640px, le titre se
replie sur le carré de l'icône, comme pour une création.

## Rester à jour (pas de bouton de rafraîchissement)

Aucune page de la famille n'embarque de bouton de rafraîchissement.

Une page de liste ou un tableau de bord se maintient à jour tout seul : elle
appelle `useAutoRefresh` avec `PAGE_POLL_INTERVAL_MS` (30 s), la valeur par
défaut de la famille. L'interrogation suit la visibilité de l'onglet — parquée
tant que l'onglet est masqué, une seule passe de rattrapage au retour — et un
tick est IGNORÉ pendant que le chargement de la page est `loading`, jamais
empilé par-dessus. Une page de formulaire, de réglages ou d'édition
**n'interroge jamais** : une interrogation effacerait ce que l'opérateur est en
train de saisir. Ces pages relisent après une reconnexion et après leurs
propres enregistrements.

Une interrogation qui échoue, qui dépasse son délai ou qui remonte le signal
d'erreur de la page fait passer **le voyant d'état en bas à gauche au jaune** —
alors que la liaison elle-même est intacte. Le popover qu'il ouvre nomme la
donnée en retard et l'heure de sa dernière mise à jour ; au rétablissement le
voyant repasse au vert de lui-même, avec un flash de récupération. Cliquer le voyant
jaune relance aussitôt les canaux de données en retard : le navigateur n'a
jamais besoin de recharger la page.

## Le centre du pied de page

Un **sélecteur de sujet** de niveau page — un seul contrôle segmenté, ou une
liste déroulante quand les options sont abondantes — est livré au slot central
du pied de page de la coque via `useActionBar().setFooterCenter`. Ce n'est
jamais une colonne ou une liste posée au-dessus du contenu qui le rendrait
ensuite à nouveau.

Le slot central de l'en-tête reste celui de la mise en page (sous-vues
sœurs) : un sélecteur de sujet de niveau page ne le dispute pas.

Aux largeurs téléphone, le contrôle garde sa forme adaptative
(`HkAdaptiveTabs`, ou `HkSelect` avec `sheetOnMobile`).

## Géométrie

Le cluster est une seule rangée de chrome : chaque bouton icône suit la même
échelle de tailles (`useChromeActionSize`), glyphes de 16 px. Un bouton à
taille figée entre des voisins à taille d'échelle se lit comme une autre
famille — assemblez le cluster avec les helpers partagés, jamais de tailles
clouées à la main.

Le bouton libellé de création ou d'action principale s'aligne sur la hauteur de ses voisins icônes —
même barreau de l'échelle (28 ou 32 px) — avec un glyphe de 16 px.

Le bouton libellé de création ou d'action principale s'aligne sur la hauteur de ses voisins icônes —
même barreau de l'échelle (28 ou 32 px) — avec un glyphe de 16 px.

## Implémentation de référence

hikari fournit le chrome : la rangée d'actions de `HkAdminHeader`,
`HkIconButton` et `useChromeActionSize`. Les hôtes s'enregistrent via la
paire de composables `provideActionBar` / `useActionBar`, qui rend les
slots ci-dessus ; c'est l'implémentation de référence de cette grammaire.

## Repli mobile

Un groupe de boutons ancré dans le slot central de l'en-tête ou du pied
de page se replie aux largeurs téléphone (<768, `useBreakpoint().isMobile`
— le seuil de la famille sheet) : la bande devient un déclencheur de
type sélecteur nommant l'élément ACTIF, et ses options s'ouvrent en
feuille inférieure (`HkSelectPanel` avec `sheetOnMobile`). Un seul
contrat de valeur pilote les deux formes — les liens profonds `?tab=`
survivent au point de rupture. `HkAdaptiveTabs` est l'implémentation
par défaut ; les commutateurs de listes de projets dynamiques avec des lignes
propres (le sélecteur de plateforme) sont le cas particulier exempté,
pas le modèle à copier.

## Feuilles de sélecteur et recherche épinglée

Une surface déroulante (`HkSelectPanel`, sous `HkSelect` / `HkMenu` / les
sélecteurs à pastille) a deux bandes de contenu, et la bande à laquelle
appartient un élément ne se négocie pas :

- **`default` défile.** Lignes, cartes, catalogues — tout ce qui peut
  dépasser la surface.
- **`pinnedHeader` ne défile pas.** Le chrome qui doit rester atteignable
  pendant que la liste défile : d'abord le champ de filtrage en direct. Il
  se rend hors de la zone de défilement sur les deux formes — une bande sous
  la ligne de titre de la feuille sur téléphone, la tête de la colonne du
  popout sur ordinateur (dont le corps porte alors l'unique barre de
  défilement). Un champ de recherche dans le contenu défilant part au premier
  geste ; c'est un défaut, pas un choix de style (2026-11-27).

Les feuilles téléphone de la famille sélecteur/menu épousent leur contenu
jusqu'à **80 % de la vue** ; au-delà, le contenu défile à l'intérieur. Un plafond
réglé pour le popout d'ordinateur (`maxHeight`, p. ex. `min(18rem, 45dvh)`)
n'atteint jamais la feuille. La feuille coupe aussi l'enchaînement du
défilement : un geste sur la poignée, la ligne de titre ou la bande épinglée ne
traîne jamais la page derrière elle.

## Mouvement des listes

Chaque fois que des éléments de liste changent — ajout, retrait, reclassement —
le déplacement passe par `HkListTransition` de hikari (un `TransitionGroup`
clé dont le FLIP est signalé au bus d'animation du runtime), jamais un tween
écrit à la main. Un seul défaut pour toute surface en forme de liste (lignes,
cartes, cascades) : la piste de déplacement dure 0,3 s, l'entrée et la sortie
0,15 s chacune et commencent en même temps que le déplacement. L'hôte
personnalise avec les props `duration` / `enterDuration` / `leaveDuration`
(temps CSS ; un `duration` seul dérive les deux moitiés). `surface` est la
seule exception (des lignes qui sont des fenêtres gardent les timings
d'entrée/sortie de la famille fenêtre).

Deux règles permanentes côté hôte : une liste qui vit directement dans un viewport de défilement garde `move` désactivé (le fantôme partant est épinglé à l'ancêtre positionné le plus proche, et un scrollport n'est pas la boîte visuelle de la liste) ; et une ligne de liste ne porte jamais `transition: all` — les pistes du primitif prennent en charge le `transition` de la ligne pendant la durée d'une seule chorégraphie, et une piste `all` y perdrait sa face de survol.

Un sélecteur multiple (`HkAffixPicker` en mode `multi`, `layout="rows"`) ne
construit rien devant la recherche pour sa sélection : les lignes cochées
portent la marque de coche de tête et remontent en tête dans l'ordre du
catalogue derrière un séparateur ; un toucher bascule la ligne et elle glisse
vers ou depuis son emplacement. `layout="tags"` est la forme éditeur de valeur
(une valeur saisie affichée par entrée) et garde la liste de pastilles
au-dessus de la recherche.

## Texte des coins de pied de page

Le texte dans l'un des six coins d'en-tête/pied de page (gauche/centre/droite
×2) passe par `HkCornerText` d'hikari : une instance = une voie de texte pour
un coin.

- `align` choisit le coin : `start` (coins gauches) / `center` (voie centrale)
  / `end` (coins droits) ; les lignes renvoyées restent collées au même bord —
  une voie de coin droit reste alignée à droite après retour à la ligne.
- Les entrées sont des atomes `nowrap` : la voie revient à la ligne ENTRE les
  entrées, jamais à l'intérieur (un numéro de déclaration ne doit pas se
  couper en plein milieu).
- Encre chrome atténuée par défaut (`text-2xs` + opacité 0.6) ; `muted: false`
  restaure l'encre pleine.
- Plusieurs lignes dans un coin (ligne d'identité au-dessus de la ligne des
  déclarations) : empiler les instances verticalement — la bande d'état fixe
  de 3rem contient deux lignes text-2xs.
- Une entrée de `items` est `{ key, text, href? }` : `key` est l'identité stable
  utilisée par le rendu de liste, `text` est la chaîne affichée (un numéro de
  déclaration, un nom de système, …) et `href` est facultatif — omis, l'entrée
  s'affiche comme un simple `<span>` ; fourni, comme un lien.
- Une entrée avec `href` s'ouvre toujours dans un nouvel onglet : `target="_blank"`
  plus `rel="noopener noreferrer"` (le même contrat que le numéro de
  déclaration — un site tiers ne doit jamais détenir de poignée sur la fenêtre de
  la page de connexion). C'est le comportement du composant : les hôtes ne
  doivent pas envelopper les entrées dans leur propre `<a>`.
- Les entrées-liens (déclarations) utilisent `items` + `as="nav"` +
  `ariaLabel` ; le contenu libre (pastille d'état) passe par le slot par
  défaut, après `items`.

Il est interdit aux hôtes d'écrire à la main des voies compressées
`flex-wrap: nowrap` ou de laisser le texte peindre hors d'une bande à hauteur
fixe. Implémentation de référence : `HkCornerText`.

## Débordement du groupe d'actions

Lorsque le groupe d'actions en haut à droite dépasserait son aile de l'en-tête équilibré partagé (deux ailes `1fr` égales, plancher min-content, autour d'une colonne centrale compressible), les actions de fin se replient dans UN déclencheur de débordement « … » au lieu de pousser l'emplacement central hors du milieu. `useActionCluster` mesure les pistes de grille résolues : il replie depuis la fin du groupe jusqu'à ce que la piste de fin ne soit plus plus large que la piste de début (un repli qui n'amincit pas la piste est annulé) et se déplie quand la place revient — ce n'est pas une règle mobile uniquement ; toute largeur à l'étroit se replie.

Les lignes du menu de débordement portent le glyphe propre à l'action quand le déclencheur l'expose (sa propre prop / slot d'icône ou une prop `icon` à valeur de composant) et la même étiquette localisée que son infobulle / aria-label utilise déjà (une action sans étiquette ne se replie jamais). Sur ordinateur, le menu s'ouvre comme le popout ancré habituel à côté du déclencheur ; sur téléphone, il s'ouvre en feuille inférieure (la famille sheet de `HkMenu`). L'ordre du menu est l'ordre de repli : l'action la plus à droite de l'en-tête s'affiche en premier. L'action créer / principale de la page est la dernière à se replier. Le chrome fixe ne se replie jamais — « fixe » désigne une POSITION, pas une liste : les VNodes d'action SANS étiquette en fin de cluster (la cloche de notifications, le groupe de réglages qu'un hôte passe en queue d'`actions`), l'arrêt d'urgence et l'emplacement de thème restent hors de la liste repliable car un VNode sans étiquette ne peut pas nommer une ligne de menu ; un VNode AVEC étiquette passé dans `actions` est par contrat une action de page et peut se replier.

Implémentation de référence : `useActionCluster` + `actionClusterItemFromVNode` (HkAdminHeader l'utilise directement ; un hôte avec son propre en-tête passe ses VNodes d'action et insère `renderOverflow()` après les éléments visibles).
