# Le presse-papiers : un seul contexte pour la famille

Une écriture dans le presse-papiers aboutit ou n'aboutit pas — et le retour doit dire
laquelle. La famille n'a qu'UN seul contexte de presse-papiers : le hub du presse-papiers
de hikari. Tout chemin de copie — hooks Vue, coquilles de documentation déléguées au DOM,
runtimes embarqués — écrit par lui, partage son historique et ne réécrit jamais sa propre
séquence `navigator.clipboard` / `execCommand`.

## Le contrat d'écriture honnête

Une écriture ne rapporte le succès que lorsqu'elle a VÉRIFIABLEMENT abouti :

- `navigator.clipboard.writeText` est attendu ; une promesse tenue est la déclaration du
  navigateur lui-même : le presse-papiers contient désormais le texte.
- Hors contexte sécurisé, le repli textarea + `execCommand("copy")` prend le relais, et le
  FALSE renvoyé par `execCommand` est lu comme l'échec qu'il est.

Le défaut que ce contrat élimine — définitivement : les écritures fire-and-forget qui
n'attendent rien et renvoient true (`writeText(text).catch(() => {}); return true`), et les
replis qui ignorent le retour falsy. Les deux ont réellement été livrés — le
`lagrangeCopy` de lagrange a rapporté le succès d'écritures refusées pendant des mois, et
le repli de hikari lui-même en faisait autant jusqu'à #409. Un toast « Copié » pour un
presse-papiers inchangé est un mensonge sur lequel le lecteur agit ; il ne se livrera plus
jamais.

La limite du booléen synchrone : un slot dont la signature ne peut pas porter un résultat
différé (`ClipboardOps::copy_to_clipboard -> bool` à la frontière tairitsu) ne peut pas
être honnête sur l'écriture asynchrone — là, `true` signifie « remis au navigateur »,
et la documentation du slot le dit. Les nouveaux contrats prennent la forme asynchrone.

## L'unique contexte

`getClipboardHub()` est le singleton à portée de module que tout appelant du bundle
partage :

- `copy(text, { source, record })` — la séquence d'écriture unique, avec les options
  d'historique par appel.
- `history()` — les écritures confirmées, de la plus récente à la plus ancienne : un anneau
  (50 par défaut) de `{ text, at, source }`. Les doublons consécutifs se replient
  (l'horodatage le plus frais gagne) ; une écriture échouée n'est jamais enregistrée.
- `configureClipboardHub({ historyLimit, recordHistory })` — les boutons du niveau page.
  `recordHistory: false` coupe l'enregistrement tout court : sur une page dont le contenu du
  presse-papiers est trop sensible pour rester en mémoire, ce n'est pas à chaque écrivain de
  trancher seul. Un `historyLimit` à zéro est le même interrupteur global — un
  `record: true` ponctuel ne peut pas le contourner.
- `subscribe(listener)` — notifié à chaque écriture confirmée et à chaque purge, pour qu'un
  hôte expose une interface « ce qui a été copié » sans polling.
- `clearHistory()` — purge toutes les entrées enregistrées.
- `writeClipboardText(text)` — la séquence d'écriture brute, sans toucher à l'historique
  (exportée pour les tests et le rare appelant qui en a besoin).
- `clipboardHubConfig()` — une vue en lecture seule de la configuration active.

## Un exemple en marche

La voie des hooks est celle que chaque composant Vue utilise : `useClipboardWithToast`
enveloppe `useClipboard`, délègue l'écriture au hub et pousse la notification localisée de
succès ou d'échec. La carte ci-dessous copie une ligne ; la notification dit si l'écriture a
réellement abouti, dans la langue active.

```hikari tsx
import { ref } from "vue";
import { HToast, useClipboardWithToast, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const clipboard = useClipboardWithToast(toast);
    const copied = ref(false);

    async function write() {
      copied.value = await clipboard.copy("hikari copy contract", "Copied the sample line");
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <button type="button" onClick={() => { void write(); }}>
          Copy the sample line
        </button>
        <p>{copied.value ? "The write landed." : "Nothing written yet."}</p>
        <HToast />
      </div>
    );
  },
};
```

Rien dans la carte ne touche directement `navigator.clipboard` ou `execCommand` : le hub
effectue l'écriture, l'enregistre dans l'historique à l'échelle de la page et notifie les
abonnés. `useClipboardWithToast` fournit les deux messages depuis
`hikari::clipboard.copied` et `hikari::clipboard.copyFailed` sauf si le site d'appel les
remplace.

Les consommateurs hors Vue lisent la même instance. La carte suivante s'abonne à
`getClipboardHub()` et montre l'historique vivant et la configuration active sans changer
ni l'un ni l'autre ; `clipboardHubConfig()` est une copie en lecture seule des boutons du
niveau page.

```hikari tsx
import { onMounted, onUnmounted, ref } from "vue";
import { clipboardHubConfig, getClipboardHub } from "@celestia-island/hikari";

export default {
  setup() {
    const hub = getClipboardHub();
    const config = clipboardHubConfig();
    const history = ref(hub.history());
    let unsubscribe: (() => void) | null = null;

    onMounted(() => {
      unsubscribe = hub.subscribe(() => {
        history.value = hub.history();
      });
    });
    onUnmounted(() => {
      unsubscribe?.();
    });

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <p>{`Recorded writes: ${history.value.length} / limit ${config.historyLimit}`}</p>
        <ul>
          {history.value.slice(0, 5).map((entry) => (
            <li key={`${entry.at}-${entry.text}`}>{`${entry.source ?? "unattributed"} — ${entry.text.slice(0, 24)}`}</li>
          ))}
        </ul>
      </div>
    );
  },
};
```

La liste est l'anneau à l'échelle de la page, donc une copie faite depuis n'importe quelle
autre carte de la coquille de documentation y apparaît aussi. `history()` renvoie un
instantané des écritures confirmées, de la plus récente à la plus ancienne ; une écriture
qui a renvoyé `false` n'y figure jamais, et `clearHistory()` (un appel de l'hôte, pas de
cette carte) effacerait tout.

## Qui le consomme

- **Hôtes Vue** — `useClipboard` / `useClipboardWithToast` délèguent au hub en interne ; la
  surface publique des hooks ne change pas, si bien que les consommateurs existants héritent
  de l'historique et de l'écriture honnête sans la moindre modification.
- **Consommateurs hors Vue** — importez `getClipboardHub` directement et vous détenez la
  même instance que chaque hook Vue de la page : un historique, une séquence d'écriture.
  (Les gestionnaires délégués au DOM de la coquille de documentation lagrange atteignent le
  même singleton via le hook `useClipboardWithToast` — le hub le porte — ; un hôte peut
  passer par l'une ou l'autre porte.)
- **Runtimes vanilla embarqués** (scripts en ligne incapables d'importer un bundle) —
  embarquent la même séquence d'écriture avec le même contrat, et la divergence est
  documentée des deux côtés (voir `src/comments/clipboard.ts` chez lagrange).
- **Le menu contextuel** — `clipboardContextMenuDefault` est la contribution par défaut à
  portée de module pour les champs porteurs de presse-papiers ; voir
  [ContextMenuProvider](../components/context-menu-provider.md).

## Ce qui n'a pas sa place ici

Un hôte qui importe directement `navigator.clipboard.writeText` ou
`document.execCommand("copy")` est une bifurcation du chemin d'écriture : il réapprend les
caprices du navigateur que le hub gère déjà, contourne l'historique et réarme le défaut de
faux succès à chaque nouvel appelant. L'exception est une frontière d'hôte qui ne peut pas
atteindre le bundle du tout (le cas du runtime embarqué ci-dessus) — et celle-là recopie le
contrat, bruyamment.

## Pages associées

- [ContextMenuProvider](../components/context-menu-provider.md) — la contribution par défaut
  du menu contextuel du presse-papiers.
- [Toast](../components/toast.md) — le moteur de rendu dans lequel atterrit le retour de
  copie.
- [CopyBadge](../components/copy-badge.md) — un contrôle de copie prêt à l'emploi qui
  s'appuie déjà sur ce contexte.
- [Navigation douce : un seul contexte de routeur pour la famille](./soft-navigation.md) — le
  contexte MPA frère migré dans cette section en même temps.
