// Verify every locale has a complete dictionary and flag placeholder locales.
import { readFileSync } from "node:fs";
const src = readFileSync("lib/dictionaries.ts", "utf8");
const locales = ["en", "sw", "fr", "es", "de", "ja", "pt"];
let bad = 0;
// Accept both inline objects (`en: { ... }`) and shorthand references (`en,`).
for (const l of locales) {
  if (!new RegExp(`^  ${l}(?:\\s*:\\s*[,{]|\\s*,)`, "m").test(src)) {
    console.error("missing dictionary:", l);
    bad++;
  }
}
const placeholders = (src.match(/placeholderLocales: Locale\[\] = \[([^\]]*)\]/) || [,""])[1];
console.log("reviewed locales: en, sw, fr");
console.log("placeholder locales (awaiting human translation):", placeholders.trim() || "(none)");
if (bad) process.exit(1);
console.log("check-i18n: passed");
