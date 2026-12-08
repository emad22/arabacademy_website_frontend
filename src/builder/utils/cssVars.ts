/**
 * Shared CSS variable synthesis for pasted Figma exports.
 *
 * Figma frames often reference variables from another global.css that the user
 * never pasted (--fs-40, --lh-26, --color-whitesmoke, ...). Both the Custom HTML
 * widget (iframe rendering) and the HTML→Builder converter resolve these the
 * same way so a converted section keeps the sizes/colors the design intended.
 */

/**
 * Brand values for the token names AA Figma exports reference from their
 * global.css. Used only when neither the pasted CSS nor the Global CSS field
 * defines the variable, so pasted sections keep their colors on their own.
 */
export const COLOR_TOKEN_FALLBACKS: Record<string, string> = {
  "--color-black": "#000000",
  "--color-white": "#ffffff",
  "--color-gray": "#1d242e",
  "--color-darkslategray": "#4a5462",
  "--color-slategray": "#64748b",
  "--color-lightgray": "#f3f4f6",
  "--color-gainsboro": "#e5e7eb",
  "--color-whitesmoke": "#f8f9fb",
  "--color-whitesmoke-100": "#f8f9fb",
  "--color-whitesmoke-200": "#eef0f3",
  "--color-indianred": "#aa3a53",
  "--color-palevioletred": "#bf6a7d",
};

export function synthesizeMissingVars(cssList: string[]): string {
  const all = cssList.filter(Boolean).join("\n");
  if (!all) return "";
  const values = new Map<string, string>();
  const defRe = /(--[a-z0-9-]+)\s*:\s*([^;{}]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = defRe.exec(all))) values.set(m[1].toLowerCase(), m[2].trim());

  const used = new Set<string>();
  const useRe = /var\(\s*(--[a-z0-9-]+)/gi;
  while ((m = useRe.exec(all))) used.add(m[1].toLowerCase());

  const decls: string[] = [];
  used.forEach((name) => {
    if (values.has(name)) return;
    if (name.startsWith("--color-")) {
      const base = name.slice("--color-".length);
      const candidates = Array.from(values.keys())
        .filter((key) => key.startsWith(`--color-${base}-`))
        .sort();
      if (candidates.length) {
        decls.push(`${name}: ${values.get(candidates[0])}`);
        return;
      }
      // Exact brand token, or the unnumbered base (--color-whitesmoke-300 → --color-whitesmoke)
      const family = name.replace(/-\d+$/, "");
      const fallback = COLOR_TOKEN_FALLBACKS[name] || COLOR_TOKEN_FALLBACKS[family];
      if (fallback) {
        decls.push(`${name}: ${fallback}`);
        return;
      }
      // Token names are usually the literal CSS color (--color-lavenderblush)
      if (/^[a-z]+$/.test(base) && typeof CSS !== "undefined" && CSS.supports("color", base)) {
        decls.push(`${name}: ${base}`);
      }
      return;
    }
    if (name.startsWith("--font-")) {
      const family = name
        .slice("--font-".length)
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
      decls.push(`${name}: "${family}", Arial, sans-serif`);
      return;
    }
    const numeric = name.match(/^--[a-z-]+?-(\d+(?:\.\d+)?)$/);
    if (!numeric) return;
    // opacity is unitless: `opacity: var(--opacity-0)` must become 0, not 0px
    // (0px is invalid there and the element falls back to fully visible).
    if (name.startsWith("--opacity-")) {
      const n = Number(numeric[1]);
      decls.push(`${name}: ${n > 1 ? n / 100 : n}`);
      return;
    }
    decls.push(`${name}: ${numeric[1]}px`);
  });

  return decls.length ? `:root {\n${decls.map((d) => `  ${d};`).join("\n")}\n}` : "";
}
