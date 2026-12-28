# Hyperliens : un coordinateur pour la famille

Une activation de lien dans hikari n'appelle pas `window.open` et n'assigne pas
`location.href` : elle classe le href, laisse l'hôte le résoudre et le remet à un seul ouvreur
conscient de l'environnement — ce coordinateur à portée de module. La face navigateur ouvre les
URL externes dans un nouvel onglet et remet `mailto:`/`tel:`/les autres schémas à l'OS ; la
coquille native route les URL externes vers le navigateur système et refuse de faire naviguer
la webview sur sa propre origine applicative. Chaque surface d'ancre de la famille passe par
l'entrée unique.

## Le contexte

`openHyperlink(href, opts?)` est l'entrée unique : `classifyHyperlink(href)` renvoie l'un de
`external`, `mailto`, `tel`, `internal` ou `other` ; `useHyperlinkCoordinator()` renvoie la
paire active `{ resolve, open }` avec les surcharges de l'hôte ou les valeurs par défaut
intégrées remplies ; puis l'ouvreur s'exécute. La fonction se résout avec l'URL qui a réellement
ouvert (ou `null` quand l'activation a été avalée — un résolveur d'hôte renvoyant null, un lien
interne de même origine refusé dans la coquille, un schéma dangereux, ou un ouvreur en échec). Le
résolveur par défaut renvoie le href inchangé ; `provideHyperlinkCoordinator(coordinator | null)`
enregistre une fois la moitié de l'hôte au démarrage, et `null` la remet aux valeurs par défaut.

La classification reste stricte : tout ce qui n'a pas de schéma explicite (`#section`, chemins
relatifs ou racines) est `internal` ; `http`/`https` sont `external` ; `mailto` et `tel` sont
leurs propres genres ; tout autre schéma est `other`, si bien que les protocoles personnalisés
(`vscode:`, `zoommtg:`, …) atteignent le gestionnaire de l'OS. L'ouvreur applique une liste de
blocage des schémas dangereux à l'entrée unique avant toute navigation — un schéma capable de
script, y compris sous une orthographe obfusquée, n'atteint jamais un `open` fourni par l'hôte —
et le prédicat qui répond à ce contrôle est interne au module (`isDangerousHref` n'est pas un
export du barillet). `openExternalHyperlink(url)` est l'ouvreur de la coquille native : il
essaie l'ouvreur documenté `__TAURI__`, le pont shell hérité, l'IPC `plugin:opener|open_url`, et
retombe sur `window.open` en dernier.

Une activation porte un `source` facultatif (`markdown`, `about`, ou `host` par défaut) et un
tag opaque facultatif `linkContext`. Un résolveur d'hôte utilise le tag pour limiter la
résolution : chest étiquette ses documents de protocole intégrés `protocol` et résout leurs
liens relatifs vers le site de documentation, en laissant chaque autre lien intact. La moitié
de l'hôte est un enregistrement de démarrage, pas un souci de composant, donc elle vit dans un
bloc `ts` ordinaire plutôt que dans une carte vivante :

```ts
import { provideHyperlinkCoordinator } from "@celestia-island/hikari";

provideHyperlinkCoordinator({
  resolve(info) {
    if (info.linkContext === "protocol") {
      return new URL(info.href, "https://docs.celestia.world/meta/").href;
    }
    return info.href;
  },
});
```

Le résolveur renvoie l'URL à ouvrir, ou `null` pour avaler l'activation ; une moitié
`open(url, info)` facultative remplace l'ouvreur lui-même, et un verdict faux ou une erreur
levée est rapporté comme un lien refusé. Les cartes de démonstration ci-dessous n'appellent
jamais cet enregistrement : il est global à la page et appartient au démarrage de l'hôte.

## Un exemple en marche : classer des href

La carte classe cinq href d'échantillon avec la fonction pure `classifyHyperlink` et offre un
seul bouton d'ouverture vivant. Le bouton appelle `openHyperlink("https://example.com")`, ce
qui utilise l'ouvreur web intégré du coordinateur pour ouvrir un nouvel onglet et rapporte dans
la ligne de statut l'URL qu'il a remise ; la carte elle-même ne quitte jamais la page.

```hikari tsx
import { ref } from "vue";
import { classifyHyperlink, openHyperlink } from "@celestia-island/hikari";

const samples = [
  "https://example.com/docs",
  "mailto:help@example.com",
  "tel:+12025550123",
  "./scroll.html",
  "vscode://file/example",
];

export default {
  setup() {
    const opened = ref<string | null>(null);

    function open() {
      void openHyperlink("https://example.com").then((url) => {
        opened.value = url;
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px" }}>
        <table>
          <thead>
            <tr>
              <th>href</th>
              <th>kind</th>
            </tr>
          </thead>
          <tbody>
            {samples.map((href) => (
              <tr key={href}>
                <td>{href}</td>
                <td>{classifyHyperlink(href)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={open}>Open https://example.com through the coordinator</button>
        <p>{`opened: ${opened.value ?? "nothing opened yet"}`}</p>
      </div>
    );
  },
};
```

`classifyHyperlink` est pur, si bien que le tableau est calculé à chaque rendu sans effets de
bord ; le bouton est le seul ouvreur vivant, et il ouvre `https://example.com` dans un nouvel
onglet du navigateur. `opened` montre l'URL que le coordinateur rapporte avoir remise à
l'ouvreur, ou reste sur le texte de remplacement quand le navigateur refuse la popup.

## Qui le consomme

- **`HkAboutModal`** — ses ancres appellent `openHyperlink(href, { source: "about" })` pour que
  l'environnement choisisse la destination au lieu que la webview navigue.
- **`HkMarkdownRenderer`** — son gestionnaire de clic délégué appelle
  `openHyperlink(href, { source: "markdown", linkContext })` ; la prop `linkContext` étiquette
  les ancres rendues et la modale de protocole de chest passe `protocol`.
- **Le service d'hôte de chest** — `services/hyperlinkCoordinator.ts` enregistre un résolveur
  pour les liens étiquetés `protocol` via `provideHyperlinkCoordinator({ resolve })` et route
  les liens externes impératifs via `openHyperlink`.
- **La coquille native** — l'ouvreur par défaut route les URL externes via
  `openExternalHyperlink`, qui essaie les ponts ouvreurs Tauri avant `window.open`.

## Ce qui n'a pas sa place ici

Un composant ou un hôte qui appelle `window.open` ou assigne `location.href` directement est une
bifurcation du coordinateur : il contourne la classification, le contrôle des schémas
dangereux et le refus de même origine de la coquille native, et rouvre le défaut de 404 de la
fenêtre de connexion. Un hôte qui a besoin de destinations différentes enregistre
`resolve`/`open` une fois au démarrage au lieu d'appeler `provideHyperlinkCoordinator` depuis un
composant — le coordinateur est un singleton de niveau page, et un second enregistrement
remplace silencieusement le premier.

Cette page possède le coordinateur du runtime ; la forme des props et des slots des surfaces
d'ancre vit sur leurs pages de composant. `isDangerousHref` est interne au module et n'est pas
un export public du barillet, donc il est documenté ici comme comportement, pas comme une API à
importer. Il n'y a pas de miroir Rust du coordinateur d'hyperliens, donc aucune barrière Rust
n'apparaît ici.

## Pages associées

- [AboutModal](../components/about-modal.md) — la surface d'ancre qui appelle le coordinateur
  avec `source: "about"`.
- [MarkdownRenderer](../components/markdown-renderer.md) — la surface à clic délégué avec la
  prop `linkContext`.
- [ProtocolModal](../components/protocol-modal.md) — la modale de document de protocole dont un
  hôte étiquette les liens `protocol`.
- [Notifications et surcouches : les contextes de retour](./toast-and-overlays.md) — les
  contextes de retour frères.
- [Vue d'ensemble](./overview.md) — l'index de la section et la liste de contrôle de l'ordre de
  démarrage.
