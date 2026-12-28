import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick, ref, type App, type Ref } from "vue";

import HkAttachmentStrip, { type HkAttachmentStripItem } from "./HkAttachmentStrip";

const mounts: Array<{ app: App; container: HTMLElement }> = [];

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

const IMAGE: HkAttachmentStripItem = {
  id: "img",
  name: "photo.png",
  mediaType: "image/png",
  size: 1536,
  preview: "/photo.png",
};

const VIDEO: HkAttachmentStripItem = {
  id: "vid",
  name: "clip.mp4",
  mediaType: "video/mp4",
  size: 2621440,
  preview: "/clip.mp4",
};

const FILE: HkAttachmentStripItem = {
  id: "doc",
  name: "a-very-long-report-name-that-the-chip-must-clip.pdf",
  mediaType: "application/pdf",
  size: 3221225472,
};

const UPLOADING: HkAttachmentStripItem = {
  id: "up",
  name: "upload.png",
  mediaType: "image/png",
  size: 1234,
  preview: "/upload.png",
  progress: 40,
};

const UPLOADING_FILE: HkAttachmentStripItem = {
  id: "upfile",
  name: "draft.docx",
  mediaType: "application/pdf",
  size: 2048,
  progress: 12.5,
};

interface Setup {
  container: HTMLElement;
  items: Ref<HkAttachmentStripItem[]>;
  previews: HkAttachmentStripItem[];
  removed: string[];
  strip: () => HTMLElement;
  tiles: () => HTMLElement[];
}

function mountStrip(initial: HkAttachmentStripItem[] = [IMAGE, VIDEO, FILE]): Setup {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const items = ref<HkAttachmentStripItem[]>(initial);
  const previews: HkAttachmentStripItem[] = [];
  const removed: string[] = [];

  const Wrapper = defineComponent({
    setup() {
      return () =>
        h(HkAttachmentStrip, {
          items: items.value,
          onPreview: (item: HkAttachmentStripItem) => { previews.push(item); },
          onRemove: (id: string) => { removed.push(id); },
        });
    },
  });

  const app = createApp(Wrapper);
  app.mount(container);
  mounts.push({ app, container });

  return {
    container,
    items,
    previews,
    removed,
    strip: () => container.querySelector<HTMLElement>(".hk-attachment-strip")!,
    tiles: () => Array.from(container.querySelectorAll<HTMLElement>(".hk-attachment-tile")),
  };
}

/** Locate the tile for one item: media tiles by preview URL, chips by name. */
function tileFor(container: HTMLElement, item: HkAttachmentStripItem): HTMLElement {
  const found = Array.from(container.querySelectorAll<HTMLElement>(".hk-attachment-tile")).find((el) => {
    if (item.preview) {
      const media = el.querySelector("img, video");
      if (media?.getAttribute("src") === item.preview) return true;
    }
    return el.querySelector(".hk-attachment-tile-name")?.textContent === item.name;
  });
  if (!found) throw new Error("tile not rendered: " + item.id);
  return found;
}

function actionsOf(tile: HTMLElement): HTMLElement {
  const row = tile.querySelector<HTMLElement>(".hk-attachment-strip-actions");
  if (!row) throw new Error("actions row not rendered");
  return row;
}

function buttonsOf(tile: HTMLElement): HTMLButtonElement[] {
  return Array.from(tile.querySelectorAll<HTMLButtonElement>("button.hk-attachment-strip-action"));
}

describe("HkAttachmentStrip variants", () => {
  it("renders image and video media tiles plus file chips", () => {
    const s = mountStrip();
    const tiles = s.tiles();
    expect(tiles).toHaveLength(3);

    // Media tiles render first, then file chips (the reference order).
    expect(tiles.map((el) => el.getAttribute("data-variant"))).toEqual(["media", "media", "file"]);

    const image = tileFor(s.container, IMAGE);
    const img = image.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe("/photo.png");
    expect(img!.getAttribute("alt")).toBe("photo.png");

    const videoTile = tileFor(s.container, VIDEO);
    const video = videoTile.querySelector("video");
    expect(video).not.toBeNull();
    expect(video!.getAttribute("src")).toBe("/clip.mp4");
    expect(video!.hasAttribute("playsinline")).toBe(true);
    expect(video!.getAttribute("preload")).toBe("metadata");
    expect(video!.muted).toBe(true);
    // The centered Play chip rides the video poster frame.
    const play = videoTile.querySelector(".hk-attachment-tile-play");
    expect(play).not.toBeNull();
    expect(play!.querySelector(".hk-icon")).not.toBeNull();
    expect(videoTile.querySelector("img")).toBeNull();

    const file = tileFor(s.container, FILE);
    expect(file.querySelector("img")).toBeNull();
    expect(file.querySelector("video")).toBeNull();
    expect(file.querySelector(".hk-attachment-tile-name")!.getAttribute("title")).toBe(FILE.name);
    expect(file.querySelector(".hk-attachment-tile-size")!.textContent).toBe("3.0 GiB");
  });

  it("rides the file chip when a media type has no preview", () => {
    const noPreview = { ...IMAGE, id: "nopreview", preview: undefined };
    const s = mountStrip([noPreview]);
    const tiles = s.tiles();
    expect(tiles).toHaveLength(1);
    expect(tiles[0]!.getAttribute("data-variant")).toBe("file");
    expect(tiles[0]!.querySelector("img")).toBeNull();
    expect(tiles[0]!.textContent).toContain("photo.png");
  });

  it("shows the upload progress overlay on media tiles and the inline ring on chips", () => {
    const s = mountStrip([UPLOADING, UPLOADING_FILE]);
    const media = tileFor(s.container, UPLOADING);
    const overlay = media.querySelector(".hk-attachment-tile-progress");
    expect(overlay).not.toBeNull();
    expect(overlay!.querySelector(".hk-progress-ring")).not.toBeNull();
    expect(overlay!.querySelector(".hk-progress-ring")!.getAttribute("aria-valuenow")).toBe("40");

    const chip = tileFor(s.container, UPLOADING_FILE);
    expect(chip.querySelector(".hk-attachment-tile-chip .hk-progress-ring")).not.toBeNull();

    // Ready rows paint no progress ring at all.
    const ready = mountStrip([IMAGE]);
    expect(ready.container.querySelector(".hk-progress-ring")).toBeNull();
  });
});

describe("HkAttachmentStrip action row", () => {
  it("renders the preview-then-remove pair with localized names on both variants", () => {
    const s = mountStrip();
    for (const tile of s.tiles()) {
      const buttons = buttonsOf(tile);
      expect(buttons, tile.getAttribute("data-variant") + " tile action pair").toHaveLength(2);
      expect(buttons[0]!.getAttribute("aria-label")).toBe("Preview");
      expect(buttons[1]!.getAttribute("aria-label")).toBe("Remove");
      expect(buttons[0]!.classList.contains("hk-icon-button-ghost")).toBe(true);
      expect(buttons[1]!.classList.contains("hk-icon-button-ghost")).toBe(true);
    }

    // Ladder rungs: 24 on the media tile, 16 on the file chip.
    expect(buttonsOf(tileFor(s.container, IMAGE))[0]!.classList.contains("hk-icon-button-24")).toBe(true);
    expect(buttonsOf(tileFor(s.container, VIDEO))[0]!.classList.contains("hk-icon-button-24")).toBe(true);
    expect(buttonsOf(tileFor(s.container, FILE))[0]!.classList.contains("hk-icon-button-16")).toBe(true);
  });

  it("gates the eye on readiness and never emits preview while uploading", async () => {
    const s = mountStrip([UPLOADING]);
    const uploading = tileFor(s.container, UPLOADING);
    const [eye, remove] = buttonsOf(uploading);
    expect(eye!.disabled).toBe(true);
    eye!.click();
    await nextTick();
    expect(s.previews).toHaveLength(0);
    // Remove stays live while the upload is still running.
    remove!.click();
    await nextTick();
    expect(s.removed).toEqual(["up"]);
  });

  it("emits preview with the item once ready, and remove with the id", async () => {
    const s = mountStrip([IMAGE]);
    const buttons = buttonsOf(tileFor(s.container, IMAGE));
    buttons[0]!.click();
    await nextTick();
    expect(s.previews).toHaveLength(1);
    expect(s.previews[0]!.id).toBe("img");
    expect(s.removed).toHaveLength(0);

    buttons[1]!.click();
    await nextTick();
    expect(s.removed).toEqual(["img"]);
  });

  it("treats an absent progress as ready (no overlay, live eye)", () => {
    const s = mountStrip([FILE]);
    const buttons = buttonsOf(tileFor(s.container, FILE));
    expect(buttons[0]!.disabled).toBe(false);
    buttons[0]!.click();
    expect(s.previews).toHaveLength(1);
  });
});

describe("HkAttachmentStrip pin", () => {
  it("pins on tile click, unpins on the second click and switches between tiles", async () => {
    const s = mountStrip();
    const image = tileFor(s.container, IMAGE);
    const video = tileFor(s.container, VIDEO);

    image.click();
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(true);

    image.click();
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(false);

    image.click();
    video.click();
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(false);
    expect(video.classList.contains("is-revealed")).toBe(true);
  });

  it("keeps the pin on a press inside the strip and clears it outside", async () => {
    const s = mountStrip();
    const image = tileFor(s.container, IMAGE);
    image.click();
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(true);

    // A click inside the strip (the row gap) keeps the pin.
    s.strip().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(true);

    // A document-level click outside the component clears it.
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(false);
  });

  it("never lets a click on the actions row bounce into the tile pin", async () => {
    const s = mountStrip([IMAGE]);
    const tile = tileFor(s.container, IMAGE);
    const row = actionsOf(tile);
    row.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();
    expect(tile.classList.contains("is-revealed")).toBe(false);
  });

  it("clears the pin when the pinned item leaves the list", async () => {
    const s = mountStrip([IMAGE, FILE]);
    const image = tileFor(s.container, IMAGE);
    image.click();
    await nextTick();
    expect(image.classList.contains("is-revealed")).toBe(true);

    s.items.value = [FILE];
    await nextTick();
    expect(s.container.querySelector(".hk-attachment-tile.is-revealed")).toBeNull();
  });

  it("removes its document click listener on unmount", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const s = mountStrip([IMAGE]);
    const listener = add.mock.calls.find((call) => call[0] === "click")?.[1];
    expect(listener).toBeTypeOf("function");

    const entry = mounts[mounts.length - 1]!;
    entry.app.unmount();
    mounts.splice(mounts.indexOf(entry), 1);
    s.container.remove();
    expect(remove).toHaveBeenCalledWith("click", listener);
    add.mockRestore();
    remove.mockRestore();
  });
});
