export const THEMES = [
  { id: "indigo", name: "Indigo Royal", h: 235, s: 62 },
  { id: "navy", name: "Navy Classic", h: 222, s: 52 },
  { id: "blue", name: "Ocean Blue", h: 210, s: 68 },
  { id: "sky", name: "Sky", h: 199, s: 72 },
  { id: "cyan", name: "Cyan", h: 187, s: 62 },
  { id: "teal", name: "Teal", h: 175, s: 55 },
  { id: "emerald", name: "Emerald", h: 158, s: 58 },
  { id: "green", name: "Forest", h: 132, s: 48 },
  { id: "lime", name: "Lime", h: 84, s: 52 },
  { id: "amber", name: "Amber Gold", h: 40, s: 82 },
  { id: "orange", name: "Orange", h: 24, s: 78 },
  { id: "red", name: "Crimson", h: 358, s: 62 },
  { id: "maroon", name: "Maroon", h: 348, s: 42 },
  { id: "pink", name: "Rose Pink", h: 336, s: 62 },
  { id: "fuchsia", name: "Fuchsia", h: 308, s: 58 },
  { id: "purple", name: "Purple", h: 285, s: 55 },
  { id: "violet", name: "Violet", h: 264, s: 60 },
  { id: "slate", name: "Slate Grey", h: 214, s: 14 },
  { id: "brown", name: "Cocoa", h: 26, s: 32 },
  { id: "night", name: "Night Mode", h: 230, s: 34, dark: true },
];

function hsl(h, s, l) {
  return `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`;
}

export function themeVars(id) {
  const t = THEMES.find((x) => x.id === id) || THEMES[0];
  const { h, s, dark } = t;
  if (dark) {
    return {
      "--c-brand": hsl(h, s, 56),
      "--c-brand2": hsl(h, s, 40),
      "--c-accent": hsl((h + 40) % 360, 88, 58),
      "--c-bg": hsl(h, 24, 8),
      "--c-surface": hsl(h, 18, 13),
      "--c-ink": hsl(h, 18, 96),
      "--c-muted": hsl(h, 12, 66),
      "--c-line": hsl(h, 16, 25),
      "--c-tile": hsl(h, 22, 25),
      "--c-tile-ink": hsl(h, 20, 96),
      "--c-ok": "#34d399",
      "--c-warn": "#fbbf24",
      "--c-danger": "#f87171",
    };
  }
  return {
    "--c-brand": hsl(h, s, 45),
    "--c-brand2": hsl(h, s, 32),
    "--c-accent": hsl((h + 40) % 360, 88, 52),
    "--c-bg": hsl(h, 26, 96),
    "--c-surface": "#ffffff",
    "--c-ink": hsl(h, 40, 12),
    "--c-muted": hsl(h, 12, 42),
    "--c-line": hsl(h, 22, 88),
    "--c-tile": hsl(h, 46, 80),
    "--c-tile-ink": hsl(h, 45, 14),
    "--c-ok": "#12804a",
    "--c-warn": "#b45309",
    "--c-danger": "#b91c1c",
  };
}

export function applyTheme(id) {
  if (typeof document === "undefined") return;
  const vars = themeVars(id);
  const root = document.documentElement;
  Object.keys(vars).forEach((k) => root.style.setProperty(k, vars[k]));
  root.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", vars["--c-brand2"]);
}