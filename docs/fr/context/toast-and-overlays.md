# Notifications et surcouches : les contextes de retour

La famille de retour est quatre contextes à portée de module partageant un même journal et un
même registre d'empilement : le store de notifications, la porte de la notification bloquante,
la bande d'alerte d'urgence et le journal du centre de notifications enregistrent ce qui a été
montré, tandis que le gestionnaire de popups et le registre de surcouches décident comment
chaque popup s'empile et se ferme. Un hôte monte chaque moitié visuelle une fois et les pilote
toutes via les fonctions exportées ; aucune surface ne possède une copie privée de la pile,
de l'ordre z ni du journal.

## La famille des notifications

`useToast()` renvoie la liste réactive de slots `toasts` plus `show`, `error`, `success`,
`warning`, `info`, `loading` et `remove`. Les poussées s'agrègent par type (ou par une `key`
explicite) en un seul slot, plafonnent à cinq messages empilés, replient un message consécutif
identique et redémarrent l'horloge d'extinction automatique (`TOAST_DURATION` : erreur et
avertissement 30 s, succès et info 3 s, chargement jamais ; les minuteurs tournent sur
`cronBus`). Les slots d'erreur et d'avertissement s'inscrivent au journal par défaut ;
`copyable`, `action` et `journal` sont des propriétés par slot. `useBlockingToast()` renvoie
`queue` et `show` ; `showBlockingToast(message, options)` se résout à `true` sur confirmation
et à `false` sur annulation ou expiration, et `resolveBlockingToast(id, value)` /
`clearBlockingToasts()` règlent les invites en attente. `useEmergencyAlert()` renvoie
`alerts`, `raise`, `clear` et `snooze` ; `raiseEmergencyAlert({ id, severity, title, ... })`
relève à nouveau en place sans ressusciter un report, et les ids reportés persistent dans
sessionStorage. `useNotificationCenter()` renvoie le journal (`entries`, `record`, `setState`,
`forget`, `markAllRead`, `reset`) ; il conserve 100 entrées dans sessionStorage, et ouvrir la
cloche vaut acquittement de lecture. Les moitiés visuelles sont `HToast`, `HBlockingToast` et
`HEmergencyAlert` ; montez chacune une fois au niveau de la coquille. La conception des
notifications (ce qui s'inscrit au journal, la rétention, la lecture et le placement) vit dans
[Centre de notifications : la grammaire du rejet](../design/notification-center.md) ; cette
page n'énonce que la forme de l'API.

## Les contextes de surcouche et de popup

- **Gestionnaire de popups** — `usePopupManager()` renvoie `registry` (carte en lecture seule),
  `register(kind, locksScroll?, title?, blocking?, requestClose?)` renvoyant `{ id, zIndex }`,
  `setTitle`, `setBlocking`, `unregister`, `isOpen` et `closeAbove`. Les bandes viennent de
  `POPUP_Z_BANDS` et avancent de `POPUP_Z_STEP` ; les refs dérivées `hasLiveWindow` et
  `topWindowZ` sont ce que le chrome de boîte de dialogue lit, et le gestionnaire publie
  `data-hk-window-open` sur `<html>` tant qu'une fenêtre est vivante.
- **Registre des surcouches** — `useOverlay({ name, group?, onCloseRequested? })` renvoie
  `{ isOpen, open, close, toggle, onUpdate }` et s'enregistre tant qu'il est ouvert ;
  `closeAll()` ferme chaque surface enregistrée et `isOverlayOpen(name)` les interroge. Les
  entrées sont indexées par instance, donc deux sélecteurs de même nom ne peuvent pas s'écraser
  l'un l'autre.
- **Racines de surcouche et bornes de popup** — Les Teleports visent `ensureOverlayRoot()`
  (`OVERLAY_ROOT_SELECTOR`, `OVERLAY_Z`) ; les couches HUD chevauchent `#hk-hud-root`.
  `configurePopupInsets({ top, right, bottom, left } | null)` depuis `/runtime` réduit la
  région que les popups positionnés en JS peuvent occuper, reflète `--hk-popup-inset-*` et
  nourrit `popupViewportRect()`.
- **Le slot global de popup** — `HkPopupSelect` est une seule instance active à portée de
  module ; `isAnyPopupOpen()` et `closeAllPopups()` l'inspectent et le ferment.
- **Messagerie** — `useMessaging()`, `registerTransport(transport)` et
  `registerNativeBridge()` routent le retour vers les transports intégrés `toast` et `browser`
  plus ceux enregistrés par l'hôte ; le transport de notification pousse par le store de
  notifications.
- **Identification d'écran et dialogue de progression** —
  `showScreenIdentify({ number, name?, durationMs? })` et `useScreenIdentify()` pilotent
  `HkScreenIdentifyHost` ; `showProgressDialog({ title })` depuis `/runtime` renvoie un handle
  pour `HkProgressDialog`. Les deux se déclarent au registre du runtime.

## Un exemple en marche : notification, journal et cloche

La carte pousse une notification d'erreur (qui s'inscrit au journal par défaut), une
notification de succès (sans journal) et une entrée journalisée par l'hôte, puis monte la pile
de notifications et la cloche. La notification d'erreur et l'entrée de l'hôte atterrissent dans
la cloche ; la notification de succès jamais.

```hikari tsx
import { ref } from "vue";
import { HNotificationBell, HToast, recordNotification, useToast } from "@celestia-island/hikari";

export default {
  setup() {
    const toast = useToast();
    const uploads = ref(0);

    function pushError() {
      uploads.value += 1;
      toast.error(`Upload failed: 504 from storage (${uploads.value})`);
    }

    function pushSuccess() {
      toast.success("Config saved");
    }

    function recordEntry() {
      recordNotification({
        id: "docs-demo:quota",
        kind: "custom",
        tone: "warning",
        title: "Quota almost spent",
        code: "QUOTA_80",
        detail: "82% of the monthly quota is used.",
      });
    }

    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={pushError}>Push an error toast</button>
        <button type="button" onClick={pushSuccess}>Push a success toast</button>
        <button type="button" onClick={recordEntry}>Record a journal entry</button>
        <HToast />
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HNotificationBell />
        </div>
      </div>
    );
  },
};
```

L'erreur et l'entrée atterrissent dans la cloche ; la notification de succès ne vit que dans
la pile d'angle pendant trois secondes. Presser le bouton de copie sur l'erreur écrit par le
hub du presse-papiers, et ouvrir la cloche marque chaque entrée comme lue sans rien rejouer.

## Un exemple en marche : une modale dans le gestionnaire de popups

La modale s'enregistre auprès du gestionnaire de popups tant qu'elle est ouverte, et les refs
dérivées ci-dessous lisent la pile vivante : `hasLiveWindow` passe à vrai et `topWindowZ`
nomme le slot de bande que la fenêtre occupe. La carte n'appelle jamais elle-même
`usePopupManager().register` — `HModal` possède l'enregistrement.

```hikari tsx
import { ref } from "vue";
import { HModal, hasLiveWindow, topWindowZ } from "@celestia-island/hikari";

export default {
  setup() {
    const open = ref(false);
    return () => (
      <div style={{ display: "grid", gap: "8px", justifyContent: "start" }}>
        <button type="button" onClick={() => { open.value = true; }}>Open the modal</button>
        <p>{`hasLiveWindow=${String(hasLiveWindow.value)} topWindowZ=${String(topWindowZ.value)}`}</p>
        <HModal
          modelValue={open.value}
          title="Demo modal"
          onUpdate:modelValue={(value: boolean) => { open.value = value; }}
        >
          <p>This window is registered in the popup manager while it is open.</p>
        </HModal>
      </div>
    );
  },
};
```

Ouvrir la modale enregistre une entrée de fenêtre ; la ligne passe à `hasLiveWindow=true` et
`topWindowZ` rapporte son slot. La fermer par le ✕, le masque ou Échap retire l'entrée et la
ligne revient à `false` et `null`.

## Le côté Rust : use_toast et Toast

Le miroir Rust est le store de notifications thread-local : `use_toast()` renvoie un handle
`ToastStore` copiable avec `success`, `error`, `warning`, `info`, `loading`, `show`, `push`,
`remove`, `slots`, `displayed_message` et `clear` ; `Toast { on_copy }` rend la pile et
`ToastItemView` rend un slot. La barrière ci-dessous pousse deux messages et rend la pile sur
place — un slot d'erreur et un slot de succès.

```hikari rust
let toast = use_toast();
toast.error("Upload failed: 504 from storage");
toast.success("Config saved");
rsx! {
    Toast {}
}
```

> **Deltas Rust, déclarés dans la source.** Le `Toast` Rust rend sur place
> (`.hk-toast-container` est en `position: fixed`, donc il s'échappe de la mise en page) et
> perd la clôture d'empilement de la racine de surcouche ; la crate n'expose aucune opération
> de presse-papiers, donc `on_copy` est un `Callback<String>` d'hôte plutôt qu'un bouton de
> copie intégré. Le journal de notifications, les alertes d'urgence, les contextes de surcouche
> et de popup, les bornes de popup et la messagerie n'ont pas de miroir Rust dans la crate de
> composants.

## Ce qui n'a pas sa place ici

Cette page possède la forme de l'API des contextes de retour et de surcouche ; la grammaire de
conception des notifications, la rétention et les règles de placement vivent dans
[Centre de notifications : la grammaire du rejet](../design/notification-center.md), et les
props et slots de chaque surface vivent sur sa page de composant. Un hôte n'appelle pas
`usePopupManager().register` pour un composant qui s'enregistre déjà lui-même, ne monte pas un
second `<HToast />`, et n'appelle pas `closeAll()` quand il veut fermer son propre popup —
`closeAll()` est la sortie de secours globale.

## Pages associées

- [Centre de notifications : la grammaire du rejet](../design/notification-center.md) — le
  propriétaire de la conception du journal de notifications.
- [Toast](../components/toast.md) — la pile transitoire à côté de laquelle ces cartes
  s'assoient.
- [BlockingToast](../components/blocking-toast.md) — la porte qui bloque un flux.
- [EmergencyAlert](../components/emergency-alert.md) — la prise de contrôle plein écran.
- [Modal](../components/modal.md) — une des surfaces de fenêtre que le gestionnaire de popups
  empile.
- [FloatingLayer](../components/floating-layer.md) — le composant qui lit le registre et rend
  les popups à la bonne profondeur.
