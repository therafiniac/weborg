import {
  addItem,
  dropOnItem,
  findLink,
  moveItem,
  moveLinkTo,
  parentOf,
  removeItem,
  updateItem,
} from "./items";
import type { Folder, Item, Link } from "./model";
import {
  glassPreset,
  hexToRgba,
  plainPreset,
  resolveStyle,
  styleClasses,
  styleVars,
} from "./style";
import { hostname, linkLabel, normalizeUrl } from "./url";

const link = (id: string): Link => ({
  kind: "link",
  id,
  url: `https://${id}.test/`,
  name: "",
  icon: "auto",
});
const folder = (id: string, links: Link[] = []): Folder => ({
  kind: "folder",
  id,
  name: id,
  icon: "folder",
  links,
});
const ids = (items: Item[]) =>
  items.map((item) =>
    item.kind === "folder"
      ? `${item.id}[${item.links.map((l) => l.id).join(",")}]`
      : item.id,
  );

describe("normalizeUrl()", () => {
  it.each([
    ["github.com", "https://github.com/"],
    ["  https://example.com/a?b=1 ", "https://example.com/a?b=1"],
    ["http://localhost:3000", "http://localhost:3000/"],
    ["localhost:3000", "https://localhost:3000/"],
    ["example.com:8080/x", "https://example.com:8080/x"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeUrl(input)).toBe(expected);
  });

  it.each([
    "",
    "javascript:alert(1)",
    "data:text/html,hi",
    "ftp://example.com",
    "not a url",
    "intranet",
  ])("rejects %j", (input) => {
    expect(normalizeUrl(input)).toBeNull();
  });

  it("labels links by name, then domain", () => {
    expect(linkLabel({ name: " Mail ", url: "https://x.test" })).toBe("Mail");
    expect(linkLabel({ name: "", url: "https://www.example.com/a" })).toBe(
      "example.com",
    );
    expect(hostname("::bad")).toBe("::bad");
  });
});

describe("link items", () => {
  const items: Item[] = [
    link("a"),
    folder("f", [link("b"), link("c")]),
    link("d"),
  ];

  it("finds links and their parent at any level", () => {
    expect(findLink(items, "c")?.id).toBe("c");
    expect(parentOf(items, "a")).toBeNull();
    expect(parentOf(items, "c")).toBe("f");
    expect(parentOf(items, "zzz")).toBeUndefined();
  });

  it("adds links at the top level or into a folder, never nests folders", () => {
    expect(ids(addItem(items, link("e")))).toEqual(["a", "f[b,c]", "d", "e"]);
    expect(ids(addItem(items, link("e"), "f"))).toEqual(["a", "f[b,c,e]", "d"]);
    expect(ids(addItem(items, folder("g"), "f"))).toEqual(ids(items));
  });

  it("updates and removes items at any level", () => {
    const updated = updateItem<Link>(items, "b", { name: "Bee" });
    expect(findLink(updated, "b")?.name).toBe("Bee");
    expect(ids(removeItem(items, "b"))).toEqual(["a", "f[c]", "d"]);
    expect(ids(removeItem(items, "f"))).toEqual(["a", "d"]);
  });

  it("moves items within their own list", () => {
    expect(ids(moveItem(items, "d", -1))).toEqual(["a", "d", "f[b,c]"]);
    expect(ids(moveItem(items, "b", 1))).toEqual(["a", "f[c,b]", "d"]);
    expect(ids(moveItem(items, "a", -1))).toEqual(ids(items));
  });

  it("moves links between top level and folders", () => {
    expect(ids(moveLinkTo(items, "a", "f"))).toEqual(["f[b,c,a]", "d"]);
    expect(ids(moveLinkTo(items, "b", null))).toEqual(["a", "f[c]", "d", "b"]);
    expect(ids(moveLinkTo(items, "a", "missing"))).toEqual(ids(items));
    expect(ids(moveLinkTo(items, "f", null))).toEqual(ids(items));
  });
});

describe("link style", () => {
  it("fills missing style fields from the glass preset", () => {
    expect(resolveStyle({ radius: 4 })).toEqual({ ...glassPreset, radius: 4 });
  });

  it("converts colours with opacity", () => {
    expect(hexToRgba("#1e1e2e", 0.7)).toBe("rgba(30, 30, 46, 0.7)");
    expect(hexToRgba("#fff", 2)).toBe("rgba(255, 255, 255, 1)");
    expect(hexToRgba("nope", 0.5)).toBe("rgba(0, 0, 0, 0.5)");
  });

  it("renders solid and outline surfaces without glass blur", () => {
    const solid = styleVars(
      resolveStyle({
        mode: "solid",
        background: "#123456",
        backgroundOpacity: 20,
      }),
      2,
    );
    expect(solid).toMatchObject({
      "--links-bg": "rgba(18, 52, 86, 1)",
      "--links-panel-bg": "rgba(18, 52, 86, 1)",
      "--links-solid-tab-opacity": 1,
      "--links-blur": "none",
    });
    expect(solid).toHaveProperty(
      "--links-hover-bg",
      expect.stringMatching(/, rgba\(18, 52, 86, 1\)$/),
    );
    expect(styleVars(resolveStyle({ mode: "outline" }), 2)).toMatchObject({
      "--links-bg": "transparent",
      "--links-panel-bg": "transparent",
      "--links-blur": "none",
    });
  });

  it("builds variables and classes", () => {
    const vars = styleVars(glassPreset, 0) as Record<string, string>;
    expect(vars["--links-columns"]).toBe("1");
    // Preset colours follow the theme; picked colours are used as chosen
    expect(vars["--links-border"]).toBe("rgb(var(--tile-border-rgb) / 0.16)");
    expect(vars["--links-text"]).toBe(
      "var(--dashboard-custom-colour, var(--tile-text))",
    );
    expect(vars["--links-hover-text"]).toBe(
      "var(--dashboard-hover-colour, var(--links-text))",
    );
    const custom = styleVars(
      {
        ...glassPreset,
        borderColour: "#ff0000",
        textColour: "#ffffff",
        textColourAuto: false,
        textHoverColour: "#99dd00",
      },
      0,
      { colour: "#aa0000", hoverColour: "#00aacc" },
    ) as Record<string, string>;
    expect(custom["--links-border"]).toBe("rgba(255, 0, 0, 0.16)");
    expect(custom["--links-text"]).toBe("#ffffff");
    expect(custom["--links-hover-text"]).toBe("#99dd00");
    const inherited = styleVars(glassPreset, 2, {
      colour: "#aa0000",
      hoverColour: "#00aacc",
    }) as Record<string, string>;
    expect(inherited["--links-text"]).toBe("#aa0000");
    expect(inherited["--links-hover-text"]).toBe("#00aacc");
    expect(styleClasses(glassPreset)).toBe(
      "links links--tiles links--lift links--glow links--shine",
    );
    expect(styleClasses(plainPreset)).toBe("links links--plain links--lift");
  });
});

describe("dropOnItem() (drag and drop)", () => {
  const items: Item[] = [
    link("a"),
    folder("f", [link("b"), link("c")]),
    link("d"),
    folder("g", [link("e")]),
  ];

  it("reorders top-level links", () => {
    expect(ids(dropOnItem(items, "a", "d"))).toEqual([
      "f[b,c]",
      "d",
      "a",
      "g[e]",
    ]);
    expect(ids(dropOnItem(items, "d", "a"))).toEqual([
      "d",
      "a",
      "f[b,c]",
      "g[e]",
    ]);
  });

  it("drops a link on a folder to move it inside", () => {
    expect(ids(dropOnItem(items, "a", "g"))).toEqual(["f[b,c]", "d", "g[e,a]"]);
  });

  it("reorders links inside a folder", () => {
    expect(ids(dropOnItem(items, "c", "b"))).toEqual([
      "a",
      "f[c,b]",
      "d",
      "g[e]",
    ]);
  });

  it("moves links between folders and out to the top level", () => {
    expect(ids(dropOnItem(items, "b", "e"))).toEqual([
      "a",
      "f[c]",
      "d",
      "g[b,e]",
    ]);
    expect(ids(dropOnItem(items, "b", "d"))).toEqual([
      "a",
      "f[c]",
      "b",
      "d",
      "g[e]",
    ]);
    expect(ids(dropOnItem(items, "a", "c"))).toEqual(["f[b,a,c]", "d", "g[e]"]);
  });

  it("only reorders folders at the top level, never nests them", () => {
    expect(ids(dropOnItem(items, "g", "a"))).toEqual([
      "g[e]",
      "a",
      "f[b,c]",
      "d",
    ]);
    // Dropping a folder on a nested link targets that link's folder
    expect(ids(dropOnItem(items, "g", "b"))).toEqual([
      "a",
      "g[e]",
      "f[b,c]",
      "d",
    ]);
  });

  it("ignores unknown ids and dropping on itself", () => {
    expect(ids(dropOnItem(items, "a", "a"))).toEqual(ids(items));
    expect(ids(dropOnItem(items, "zzz", "a"))).toEqual(ids(items));
  });
});
