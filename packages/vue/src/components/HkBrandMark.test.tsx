import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { renderToString } from "@vue/server-renderer";
import { createApp, createSSRApp, h, nextTick } from "vue";

import HkBrandMark, { parseBrandSvg, type BrandMarkSize, type BrandMarkSource } from "./HkBrandMark";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

async function mount(props: BrandMarkSource & { size?: BrandMarkSize; decorative?: boolean }) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => h(HkBrandMark, props) });
  app.mount(container);
  await nextTick();
  mounts.push({ app, container });
  return container;
}

afterEach(() => {
  for (const { app, container } of mounts.splice(0)) {
    app.unmount();
    container.remove();
  }
});

const MONO =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M2 2h20v20H2z"/></svg>';
const COLORED =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FEC13E"/><stop offset="100%" stop-color="#FF6933"/></linearGradient></defs><path d="M2 2h20v20H2z" fill="url(#g)" fill-rule="evenodd"/></svg>';

function mark(container: HTMLElement): HTMLElement {
  return container.querySelector(".hk-brand-mark") as HTMLElement;
}

describe("HkBrandMark", () => {
  it("renders a normalized inline SVG through the controlled AST path", async () => {
    const c = await mount({ svg: MONO, name: "DeepSeek" });
    const root = mark(c);
    expect(root.getAttribute("role")).toBe("img");
    expect(root.getAttribute("aria-label")).toBe("DeepSeek");
    const svg = root.querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("fill")).toBe("currentColor");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.querySelector("path")?.getAttribute("d")).toBe("M2 2h20v20H2z");
  });

  it("uses the closed size set as a box", async () => {
    for (const [size, px] of [["xs", "14"], ["sm", "16"], ["md", "20"], ["lg", "24"], ["xl", "32"]] as const) {
      const c = await mount({ svg: MONO, name: "DeepSeek", size });
      const root = mark(c);
      expect(root.className).toContain("hk-brand-mark-" + size);
      expect(root.style.width).toBe(px + "px");
      expect(root.style.height).toBe(px + "px");
    }
  });

  it("lets the host own the box in fill mode", async () => {
    const c = await mount({ svg: MONO, name: "DeepSeek", size: "fill" });
    const root = mark(c);
    expect(root.className).toContain("hk-brand-mark-fill");
    expect(root.style.width).toBe("");
    expect(root.style.height).toBe("");
    expect(root.querySelector("svg")).toBeTruthy();
  });

  it("keeps a decorative mark out of the accessibility tree", async () => {
    const c = await mount({ svg: MONO, name: "DeepSeek", decorative: true });
    const root = mark(c);
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("role")).toBeNull();
    expect(root.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("hides a nameless mark from assistive tech", async () => {
    const c = await mount({ svg: MONO });
    const root = mark(c);
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("role")).toBeNull();
  });

  it("renders an image source as an inert img with alt/aria", async () => {
    const c = await mount({ src: "/logos/deepseek.svg", name: "DeepSeek" });
    const root = mark(c);
    const img = root.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/logos/deepseek.svg");
    expect(img.getAttribute("alt")).toBe("DeepSeek");
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(root.querySelector("svg")).toBeNull();
  });

  it("falls through to the image when the inline SVG is unparseable", async () => {
    const c = await mount({ svg: "<svg><script>x</script></svg>", src: "/logos/deepseek.svg", name: "DeepSeek" });
    const img = mark(c).querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/logos/deepseek.svg");
  });

  it("falls back to the upper-cased name initial when no usable artwork is supplied", async () => {
    const c = await mount({ name: "yi" });
    expect(mark(c).querySelector(".hk-brand-mark-fallback")?.textContent).toBe("Y");
    expect(mark(c).querySelector("svg")).toBeNull();
  });

  it("preserves vendor colours and namespaces internal ids", async () => {
    const c = await mount({ svg: COLORED, name: "Baichuan" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    const gradient = svg.querySelector("linearGradient") as SVGLinearGradientElement;
    const id = gradient.getAttribute("id")!;
    expect(id).toMatch(/^hkb[0-9a-z]+-a0$/);
    expect(svg.querySelector("path")?.getAttribute("fill")).toBe("url(#" + id + ")");
    expect(svg.querySelectorAll("stop")[0]?.getAttribute("stop-color")).toBe("#FEC13E");
    expect(svg.querySelectorAll("stop")[1]?.getAttribute("stop-color")).toBe("#FF6933");
    expect(svg.querySelector("path")?.getAttribute("fill-rule")).toBe("evenodd");
  });

  it("keeps combine layer classes so a host can select a layer", async () => {
    const layered =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g class="pr-combine-mark-color" transform="scale(1)"><path d="M2 2h20v20H2z"/></g></svg>';
    const c = await mount({ svg: layered, name: "Layered", decorative: true });
    const group = mark(c).querySelector("g")!;
    expect(group.classList.contains("pr-combine-mark-color")).toBe(true);
  });

  it("prefers a valid inline SVG over an image source", async () => {
    const c = await mount({ svg: MONO, src: "/logos/deepseek.svg", name: "DeepSeek" });
    expect(mark(c).querySelector("svg")).toBeTruthy();
    expect(mark(c).querySelector("img")).toBeNull();
  });

  it("trims the accessible name", async () => {
    const c = await mount({ svg: MONO, name: "  Yi  " });
    expect(mark(c).getAttribute("aria-label")).toBe("Yi");
  });

  it("gives two different assets with the same internal id different namespaces", () => {
    const first = parseBrandSvg(COLORED)!;
    const second = parseBrandSvg(COLORED.replace("M2 2h20v20H2z", "M3 3h18v18H3z"))!;
    const firstId = first.children[0]!.children[0]!.attrs.id!;
    const secondId = second.children[0]!.children[0]!.attrs.id!;
    expect(firstId).not.toBe(secondId);
  });

  it("accepts non-ASCII ids and unit-suffixed geometry after renaming", async () => {
    const zhipuLike =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 30"><g id="图层_1" transform="translate(0 0)"><rect id="图层_2" x="0px" y="0px" width="30px" height="30px" rx="3" fill="#1F63EC"/></g></svg>';
    const c = await mount({ svg: zhipuLike, name: "Zhipu" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    const rect = svg.querySelector("rect") as SVGRectElement;
    expect(rect.getAttribute("width")).toBe("30px");
    expect(rect.getAttribute("height")).toBe("30px");
    expect(rect.getAttribute("rx")).toBe("3");
    expect(rect.getAttribute("id")).toMatch(/^hkb[0-9a-z]+-a1$/);
  });

  it("accepts a raw simple-icons title and drops it from the rendered tree", async () => {
    const raw = '<svg xmlns="http://www.w3.org/2000/svg" role="img" viewBox="0 0 24 24"><title>DeepSeek</title><path d="M2 2h20v20H2z"/></svg>';
    const c = await mount({ svg: raw, name: "DeepSeek" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("role")).toBeNull();
    expect(svg.textContent).toBe("");
  });

  it("rejects unknown elements and malformed viewBoxes instead of drawing partial artwork", async () => {
    const withScript =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h1v1H0z"/></svg>';
    const withForeign =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml">x</body></foreignObject></svg>';
    const shortBox = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24"><path d="M0 0h1v1H0z"/></svg>';
    const packedBox = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0024"><path d="M0 0h1v1H0z"/></svg>';
    const noBox = '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h1v1H0z"/></svg>';
    for (const bad of [withScript, withForeign, shortBox, packedBox, noBox]) {
      expect(parseBrandSvg(bad)).toBeNull();
    }
    const c = await mount({ svg: withScript, name: "Bad" });
    expect(mark(c).querySelector("svg")).toBeNull();
    expect(mark(c).querySelector(".hk-brand-mark-fallback")?.textContent).toBe("B");
  });

  it("drops style and event attributes and refuses external references", async () => {
    const dirty =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><path d="M0 0h1v1H0z" style="fill:red" onclick="alert(2)"/></svg>';
    const c = await mount({ svg: dirty, name: "Dirty" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("onload")).toBeNull();
    const path = svg.querySelector("path")!;
    expect(path.getAttribute("style")).toBeNull();
    expect(path.getAttribute("onclick")).toBeNull();
    const external =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h1v1H0z" fill="url(https://evil.example/x)"/></svg>';
    const badTransform =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h1v1H0z" transform="url(https://evil.example/x)"/></svg>';
    const badStop =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs><linearGradient id="g"><stop offset="0%" stop-color="url(https://evil.example/x)"/></linearGradient></defs></svg>';
    const href =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><image href="https://evil.example/x"/></svg>';
    for (const bad of [external, badTransform, badStop, href]) {
      expect(parseBrandSvg(bad)).toBeNull();
    }
  });

  it("renders letter fallback during SSR and on hydration before the client upgrade", async () => {
    const original = globalThis.DOMParser;
    try {
      // @ts-expect-error simulate a non-DOM server process
      delete globalThis.DOMParser;
      const html = await renderToString(h(HkBrandMark, { svg: MONO, name: "DeepSeek" }));
      expect(html).toContain("hk-brand-mark-fallback");
      expect(html).not.toContain("<svg");
    } finally {
      globalThis.DOMParser = original;
    }
    const c = await mount({ svg: MONO, name: "DeepSeek" });
    expect(mark(c).querySelector("svg")).toBeTruthy();
  });

  it("hydrates server markup without a mismatch warning", async () => {
    // Server simulation first: without DOMParser the renderer emits the
    // same fallback the client's pre-mount pass emits.
    const original = globalThis.DOMParser;
    let html: string;
    try {
      // @ts-expect-error simulate a non-DOM server process
      delete globalThis.DOMParser;
      html = await renderToString(h(HkBrandMark, { svg: MONO, name: "DeepSeek" }));
    } finally {
      globalThis.DOMParser = original;
    }
    const container = document.createElement("div");
    document.body.appendChild(container);
    container.innerHTML = html;
    const warnings: unknown[] = [];
    const originalWarn = console.warn;
    const originalError = console.error;
    console.warn = (...args: unknown[]) => warnings.push(args);
    console.error = (...args: unknown[]) => warnings.push(args);
    try {
      // MUT:brandmark-hydration-parity — removing the mounted gate (or the
      // SSR fallback) makes the client's first patch disagree with this
      // markup and Vue logs a hydration mismatch, reding here.
      createSSRApp({ render: () => h(HkBrandMark, { svg: MONO, name: "DeepSeek" }) }).mount(container);
    } finally {
      console.warn = originalWarn;
      console.error = originalError;
    }
    expect(warnings, JSON.stringify(warnings)).toEqual([]);
    container.remove();
  });

  it("enforces the byte and structural budgets", () => {
    const fat = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="' + "M0 0l1 1 ".repeat(7600) + '"/></svg>';
    expect(fat.length).toBeGreaterThan(64 * 1024);
    expect(parseBrandSvg(fat)).toBeNull();
    const deep = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + "<g>".repeat(40) + '<path d="M0 0h1v1H0z"/>' + "</g>".repeat(40) + "</svg>";
    expect(parseBrandSvg(deep)).toBeNull();
    const wide = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + '<path d="M0 0h1v1H0z"/>'.repeat(600) + "</svg>";
    expect(parseBrandSvg(wide)).toBeNull();
  });

  it("never uses raw HTML insertion in its own source", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(join(here, "HkBrandMark.tsx"), "utf8");
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(code).not.toContain("dangerouslySetInnerHTML");
    expect(code).not.toContain("v-html");
    expect(code).not.toContain("insertAdjacentHTML");
    expect(code).not.toMatch(/\.innerHTML\s*=/);
    expect(code).not.toMatch(/\.outerHTML\s*=/);
    expect(code).not.toContain("createContextualFragment");
    expect(code).not.toContain("document.write");
    // MUT:brandmark-namespace-width — the id namespace is FNV-1a 64-bit
    // (the 32-bit form shipped a real collision on two SVGs differing only
    // in a stop colour); a revert to 32-bit arithmetic reds this source pin.
    expect(code).toContain("0xcbf29ce484222325");
    // MUT:brandmark-transform-url — the transform charset alone happens to
    // reject urls; this explicit guard must stay so a charset widening
    // cannot reintroduce url(transforms).
    expect(code).toContain('includes("url")');
  });

  it("stays exported from the package barrel", () => {
    // MUT:brandmark-barrel-export — dropping either export (or the type
    // exports) from index.ts reds this source pin; the barrel itself is
    // too heavy to import in a unit test (it pulls the whole library).
    const barrel = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../index.ts"), "utf8");
    expect(barrel).toContain('export { default as HkBrandMark } from "./components/HkBrandMark"');
    expect(barrel).toContain('export { default as HBrandMark } from "./components/HkBrandMark"');
    expect(barrel).toContain('export { type BrandMarkSize, type BrandMarkSource }');
  });
});

describe("HkBrandMark non-string name (JS consumers)", () => {
  it("ssr-renders the ? fallback instead of throwing", async () => {
    const html = await renderToString(h(HkBrandMark, { name: 42 } as never));
    expect(html).toContain("hk-brand-mark-fallback");
    expect(html).toContain("?");
  });
});
