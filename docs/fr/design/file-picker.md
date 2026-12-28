# Le sélecteur de fichiers : une seule surface pour la famille

La famille du sélecteur de fichiers n’a qu’UNE surface de navigation : `HkFilePicker`.
L’hôte fournit un `RemoteFsAdapter` et tout le navigateur — à la façon d’un gestionnaire de
fichiers du système — est rendu dans le langage UI de hikari lui-même : le fil d’Ariane, les
puces de liens rapides, la barre d’outils presse-papiers/renommage sur la strip d’icônes
standard, le commutateur liste/grille en icônes seules et les actions du pied. Aucun sélect, bouton,
curseur ou input natif de l’hôte n’apparaît dans la surface.

## La frontière de l’adaptateur

Le composant est agnostique du transport : `adapter.list(path)` est la seule méthode requise,
`mkdir` / `rename` / `copy` / `move` sont optionnelles. Chaque opération de la barre d’outils
sans son gestionnaire est masquée ou désactivée — un hôte en lecture seule obtient un
navigateur en lecture seule. Rien dans la surface ne va chercher des données ailleurs :
l’adaptateur est l’UNIQUE source de données.

`HkFileBrowserDialog` est l’export de compatibilité du même composant : chaque prop, événement
et slot de l’ancien dialogue fonctionne à l’identique, et le nouveau code importe
`HkFilePicker`. `HkFilePickerField` monte le composant canonique pour son backend `remote`.

## Liste et grille : le commutateur en icônes seules

Le commutateur de mise en page est le sélecteur standard en icônes seules (HkIconButtonGroup,
mode single) : deux glyphes dont le nom est porté par des infobulles au survol plutôt que par
des libellés visibles (décision du 2026-12-28). Le mode de vue est contrôlé ou non : l’hôte
peut posséder `viewMode` ou simplement écouter `update:viewMode` pour persister la
préférence.

L’en-tête de liste se fixe : dans un long répertoire, l’en-tête Nom/Taille/Modifié reste
visible en défilant — il emprunte le contrat scroll-pin partagé, et la liste ne fait que
couper ses coins sans devenir un conteneur de défilement (signalement du 2026-12-28 : une
liste en `overflow: hidden` piégeait la fixation dans une boîte qui ne défile jamais, et
l’en-tête partait avec le contenu).

## L’échelle discrète de taille de grille

Un bouton ⋯ permanent se tient à droite du commutateur — HORS du groupe, qui ne se reflow donc
jamais sous le pointeur (décision du 2026-12-27 ; il a remplacé l’action ⋯ révélée au survol
portée par l’option grille, qui déformait le groupe au survol). Le bouton est pressable dans
les DEUX vues (décision du 2026-12-28) : en liste, il édite la taille que la grille utilisera
au retour. Il ouvre un vrai popover (une feuille inférieure sur mobile) hébergeant un curseur
qui conduit la taille de grille sur une échelle DISCRÈTE — jamais une valeur en pixels
arbitraire :

```text
small → medium → large → xlarge   (FILE_PICKER_GRID_SIZES)
```

Le curseur est indexé dans cette échelle (min = 0, max = arrêts − 1, step = 1, un tick par
arrêt) : chaque valeur émise est un arrêt valide, et le composant rapporte le NOM de l’arrêt
vers `update:gridSize` pour que l’hôte la persiste. L’arrêt choisi atterrit en
`data-grid-size` sur la racine de la surface ; la feuille de style le résout en trois propriétés
personnalisées de tokens de design (largeur de tuile, hauteur de tuile, échelle d’icône). La
grammaire de colonnes reste un auto-fill responsive : aucun arrêt ne peut déborder le cadre
mobile le plus étroit.

Fermer le popover ou fermer le dialogue démolit la surface via le gestionnaire de popups —
aucun popover orphelin ne survit à son ancre. L’ancre du ⋯ vit à travers les deux vues : un
changement de vue piloté par l’hôte conserve un popover ouvert, tandis qu’un clic sur le
commutateur lui-même le referme par le contrat standard du clic extérieur — ⋯ le rouvre
dans la nouvelle vue.

## Le contrat en une ligne

L’hôte branche un adaptateur et (optionnellement) persiste deux préférences — le mode de vue et
l’arrêt de taille de grille ; hikari possède tout le reste.