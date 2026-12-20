import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h } from "vue";

import HkBrandMark, { parseBrandSvg, type BrandMarkSource } from "./HkBrandMark";

const mounts: Array<{ app: ReturnType<typeof createApp>; container: HTMLElement }> = [];

function mount(props: BrandMarkSource & { size?: "xs" | "sm" | "md" | "lg" | "xl"; decorative?: boolean }) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const app = createApp({ render: () => h(HkBrandMark, props) });
  app.mount(container);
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
  it("renders a normalized inline SVG through the controlled AST path", () => {
    const c = mount({ svg: MONO, name: "DeepSeek" });
    const root = mark(c);
    expect(root.getAttribute("role")).toBe("img");
    expect(root.getAttribute("aria-label")).toBe("DeepSeek");
    const svg = root.querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
    expect(svg.getAttribute("fill")).toBe("currentColor");
    expect(svg.querySelector("path")?.getAttribute("d")).toBe("M2 2h20v20H2z");
  });

  it("uses the closed size set as a box", () => {
    for (const [size, px] of [["xs", "14"], ["sm", "16"], ["md", "20"], ["lg", "24"], ["xl", "32"]] as const) {
      const c = mount({ svg: MONO, name: "DeepSeek", size });
      const root = mark(c);
      expect(root.className).toContain("hk-brand-mark-" + size);
      expect(root.style.width).toBe(px + "px");
      expect(root.style.height).toBe(px + "px");
    }
  });

  it("lets the host own the box in fill mode", () => {
    const c = mount({ svg: MONO, name: "DeepSeek", size: "fill" });
    const root = mark(c);
    expect(root.className).toContain("hk-brand-mark-fill");
    expect(root.style.width).toBe("");
    expect(root.style.height).toBe("");
    expect(root.querySelector("svg")).toBeTruthy();
  });

  it("keeps a decorative mark out of the accessibility tree", () => {
    const c = mount({ svg: MONO, name: "DeepSeek", decorative: true });
    const root = mark(c);
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.getAttribute("role")).toBeNull();
    expect(root.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders an image source as an inert img with alt/aria", () => {
    const c = mount({ src: "/logos/deepseek.svg", name: "DeepSeek" });
    const root = mark(c);
    const img = root.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src")).toBe("/logos/deepseek.svg");
    expect(img.getAttribute("alt")).toBe("DeepSeek");
    expect(img.getAttribute("loading")).toBe("lazy");
  });

  it("falls back to the name initial when no usable artwork is supplied", () => {
    const c = mount({ name: "Yi" });
    expect(mark(c).querySelector(".hk-brand-mark-fallback")?.textContent).toBe("Y");
    expect(mark(c).querySelector("svg")).toBeNull();
  });

  it("preserves vendor colours and namespaces internal ids", () => {
    const c = mount({ svg: COLORED, name: "Baichuan" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    const gradient = svg.querySelector("linearGradient") as SVGLinearGradientElement;
    const id = gradient.getAttribute("id")!;
    expect(id).toMatch(/^hkb[0-9a-z]+-g$/);
    expect(svg.querySelector("path")?.getAttribute("fill")).toBe("url(#" + id + ")");
    expect(svg.querySelectorAll("stop")[0]?.getAttribute("stop-color")).toBe("#FEC13E");
    expect(svg.querySelectorAll("stop")[1]?.getAttribute("stop-color")).toBe("#FF6933");
    expect(svg.querySelector("path")?.getAttribute("fill-rule")).toBe("evenodd");
  });

  it("gives two different assets with the same internal id different namespaces", () => {
    const first = parseBrandSvg(COLORED)!;
    const second = parseBrandSvg(COLORED.replace("M2 2h20v20H2z", "M3 3h18v18H3z"))!;
    const firstId = first.children[0]!.children[0]!.attrs.id!;
    const secondId = second.children[0]!.children[0]!.attrs.id!;
    expect(firstId).not.toBe(secondId);
  });

  it("rejects unknown elements instead of drawing partial artwork", () => {
    const withScript =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0h1v1H0z"/></svg>';
    expect(parseBrandSvg(withScript)).toBeNull();
    const withForeign =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><foreignObject><body xmlns="http://www.w3.org/1999/xhtml">x</body></foreignObject></svg>';
    expect(parseBrandSvg(withForeign)).toBeNull();
    const c = mount({ svg: withScript, name: "Bad" });
    expect(mark(c).querySelector("svg")).toBeNull();
    expect(mark(c).querySelector(".hk-brand-mark-fallback")?.textContent).toBe("B");
  });

  it("drops style and event attributes and refuses external references", () => {
    const dirty =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" onload="alert(1)"><path d="M0 0h1v1H0z" style="fill:red" onclick="alert(2)"/></svg>';
    const c = mount({ svg: dirty, name: "Dirty" });
    const svg = mark(c).querySelector("svg") as SVGSVGElement;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute("onload")).toBeNull();
    const path = svg.querySelector("path")!;
    expect(path.getAttribute("style")).toBeNull();
    expect(path.getAttribute("onclick")).toBeNull();
    const external =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h1v1H0z" fill="url(https://evil.example/x)"/></svg>';
    expect(parseBrandSvg(external)).toBeNull();
    const href =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><image href="https://evil.example/x"/></svg>';
    expect(parseBrandSvg(href)).toBeNull();
  });

  it("never uses raw HTML insertion in its own source", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(join(here, "HkBrandMark.tsx"), "utf8");
    // The doc comment names the rejected mechanisms; strip comments before
    // scanning so the pin sees code, not prose.
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(code).not.toContain("dangerouslySetInnerHTML");
    expect(code).not.toContain("v-html");
    expect(code).not.toMatch(/\.innerHTML\s*=/);
  });
});
