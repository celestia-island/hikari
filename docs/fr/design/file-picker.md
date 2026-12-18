# Le sélecteur de fichiers : une seule surface pour la famille

La famille du sélecteur de fichiers n\u2019a qu\u2019UNE surface de navigation : `HkFilePicker`.
L\u2019hôte fournit un `RemoteFsAdapter` et tout le navigateur — à la façon d\u2019un gestionnaire de
fichiers du système — est rendu dans le langage UI de hikari lui-même : le fil d\u2019Ariane, les
puces de liens rapides, la barre d\u2019outils presse-papiers/renommage sur la strip d\u2019icônes
standard, le commutateur liste/grille segmenté et les actions du pied. Aucun sélect, bouton,
curseur ou input natif de l\u2019hôte n\u2019apparaît dans la surface.

## La frontière de l\u2019adaptateur

Le composant est agnostique du transport : `adapter.list(path)` est la seule méthode requise,
`mkdir` / `rename` / `copy` / `move` sont optionnelles. Chaque opération de la barre d\u2019outils
sans son gestionnaire est masquée ou désactivée — un hôte en lecture seule obtient un
navigateur en lecture seule. Rien dans la surface ne va chercher des données ailleurs :
l\u2019adaptateur est l\u2019UNIQUE source de données.

`HkFileBrowserDialog` est l\u2019export de compatibilité du même composant : chaque prop, événement
et slot de l\u2019ancien dialogue fonctionne à l\u2019identique, et le nouveau code importe
`HkFilePicker`. `HkFilePickerField` monte le composant canonique pour son backend `remote`.

## Liste et grille : la grammaire segmentée

Le commutateur de mise en page est le contrôle segmenté standard (HkTabs,
`variant="segmented"`) — la même famille de composants que le groupe mode-couleur du panneau
de thème. Le mode de vue est contrôlé ou non : l\u2019hôte peut posséder `viewMode` ou simplement
écouter `update:viewMode` pour persister la préférence.

## L\u2019échelle discrète de taille de grille

Quand la GRILLE est active, l\u2019option grille porte une action ⋯ plus révélée au survol, exactement
comme l\u2019option AUTO du panneau de thème. L\u2019action ouvre un vrai popover (une feuille inférieure
sur mobile) hébergeant un curseur qui conduit la taille de grille sur une échelle DISCRÈTE —
jamais une valeur en pixels arbitraire :

```text
small → medium → large → xlarge   (FILE_PICKER_GRID_SIZES)
```

Le curseur est indexé dans cette échelle (min = 0, max = arrêts − 1, step = 1, un tick par
arrêt) : chaque valeur émise est un arrêt valide, et le composant rapporte le NOM de l\u2019arrêt
vers `update:gridSize` pour que l\u2019hôte la persiste. L\u2019arrêt choisi atterrit en
`data-grid-size` sur la racine de la surface ; la feuille de style le résout en trois propriétés
personnalisées de tokens de design (largeur de tuile, hauteur de tuile, échelle d\u2019icône). La
grammaire de colonnes reste un auto-fill responsive : aucun arrêt ne peut déborder le cadre
mobile le plus étroit.

Fermer le popover, repasser en liste ou fermer le dialogue démolit la surface via le gestionnaire
de popups — aucun popover orphelin ne survit à son ancre.

## Le contrat en une ligne

L\u2019hôte branche un adaptateur et (optionnellement) persiste deux préférences — le mode de vue et
l\u2019arrêt de taille de grille ; hikari possède tout le reste.