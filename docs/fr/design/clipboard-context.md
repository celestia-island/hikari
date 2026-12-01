# Le presse-papiers : un seul contexte pour la famille

Une écriture dans le presse-papiers aboutit ou n'aboutit pas — et le retour
doit dire laquelle. La famille n'a qu'UN seul contexte de presse-papiers :
le clipboard hub de hikari. Tout chemin de copie — hooks Vue, shells de
documentation délégués au DOM, runtimes embarqués — écrit par lui, partage
son historique et ne réécrit jamais sa propre séquence
`navigator.clipboard` / `execCommand`.

## Le contrat d'écriture honnête

Une écriture ne rapporte le succès que lorsqu'elle a VÉRIFIABLEMENT abouti :

- `navigator.clipboard.writeText` est attendu ; une promesse tenue est la
  déclaration du navigateur lui-même : le presse-papiers contient désormais
  le texte.
- Hors contexte sécurisé, le repli textarea + `execCommand("copy")` prend le
  relais, et le FALSE renvoyé par `execCommand` est lu comme l'échec qu'il
  est.

Le défaut que ce contrat élimine — définitivement : les écritures
fire-and-forget qui n'attendent rien et renvoient true
(`writeText(text).catch(() => {}); return true`), et les replis qui ignorent
le retour falsy. Les deux ont réellement été livrés — le `lagrangeCopy` de
lagrange a rapporté le succès d'écritures refusées pendant des mois, et le
repli de hikari lui-même en faisait autant jusqu'à #409. Un toast « Copié »
pour un presse-papiers inchangé est un mensonge sur lequel le lecteur agit ;
il ne se livrera plus jamais.

La limite du booléen synchrone : un slot dont la signature ne peut pas
porter un résultat différé (`ClipboardOps::copy_to_clipboard -> bool` à la
frontière tairitsu) ne peut pas être honnête sur l'écriture asynchrone — là,
`true` signifie « remis au navigateur », et la documentation du slot le dit.
Les nouveaux contrats prennent la forme asynchrone.

## L'unique contexte

`getClipboardHub()` est le singleton à portée de module que tout appelant du
bundle partage :

- `copy(text, { source, record })` — la séquence d'écriture unique, avec les
  options d'historique par appel.
- `history()` — les écritures confirmées, de la plus récente à la plus
  ancienne : un anneau (50 par défaut) de `{ text, at, source }`. Les
  doublons consécutifs se replient (l'horodatage le plus frais gagne) ; une
  écriture échouée n'est jamais enregistrée.
- `configureClipboardHub({ historyLimit, recordHistory })` — les boutons du
  niveau page. `recordHistory: false` coupe l'enregistrement tout court :
  quand le contenu du presse-papiers est trop sensible pour rester en
  mémoire, ce n'est pas à chaque écrivain de trancher seul.
  Un `historyLimit` à zéro est le même interrupteur global — un
  `record: true` ponctuel ne peut pas le contourner.
- `subscribe(listener)` — notifié à chaque écriture confirmée et à chaque
  purge, pour qu'un hôte expose une interface « ce qui a été copié » sans
  polling.
- `clearHistory()` — purge toutes les entrées enregistrées.
- `writeClipboardText(text)` — la séquence d'écriture brute, sans toucher à l'historique (exportée pour les tests et le rare appelant qui n'en a pas besoin).
- `clipboardHubConfig()` — une vue en lecture seule de la configuration active.

## Qui le consomme

- **Les hôtes Vue** — `useClipboard` / `useClipboardWithToast` délèguent au
  hub en interne ; la surface publique des hooks ne change pas, les
  consommateurs existants héritent de l'historique et de l'écriture honnête
  sans une ligne modifiée.
- **Les consommateurs hors Vue** — importent `getClipboardHub` directement
  et tiennent la même instance que chaque hook Vue de la page : un
  historique, une séquence d'écriture. (Les gestionnaires délégués au DOM du
  shell de documentation lagrange atteignent le même singleton via le hook
  `useClipboardWithToast` — le hub le porte — ; un hôte peut passer par
  l'une ou l'autre porte.)
- **Les runtimes vanilla embarqués** (scripts inline incapables d'importer un
  bundle) — embarquent la même séquence d'écriture avec le même contrat, et
  la divergence est documentée aux deux bouts (voir
  `src/comments/clipboard.ts` chez lagrange).

## Ce qui n'a pas sa place ici

Un hôte qui importe directement `navigator.clipboard.writeText` ou
`document.execCommand("copy")` est une bifurcation du chemin d'écriture : il
réapprend les caprices du navigateur que le hub gère déjà, contourne
l'historique et réarme le défaut de faux succès à chaque nouvel appelant.
L'exception : une frontière d'hôte qui ne peut tout simplement pas atteindre
le bundle (le cas du runtime embarqué ci-dessus) — et là encore, le contrat
se copie bruyamment.
