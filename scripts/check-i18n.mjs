// Verify every locale has a complete dictionary and no placeholder copy remains.
import { readFileSync } from "node:fs";
const src = readFileSync("lib/dictionaries.ts", "utf8");
const locales = ["en", "sw", "fr", "es", "de", "ja", "pt"];
const fields = [
  "siteName", "siteDescription", "heroEyebrow", "heroTitle", "summary",
  "featureTitle", "featureIntro", "noteTitle", "noteBody", "premium", "labels",
  "globe", "footer", "features",
];

let bad = 0;
const blocks = {
  en: (src.match(/const en: Dictionary = \{([\s\S]*?)\n\};/) || [, ""])[1],
};
for (const l of locales.filter((locale) => locale !== "en")) {
  blocks[l] = (src.match(new RegExp(`^  ${l}: \\{([\\s\\S]*?)\\n  \\},`, "m")) || [, ""])[1];
}

const heroTitles = new Set();
for (const l of locales) {
  const block = blocks[l];
  if (!block) {
    console.error("missing dictionary:", l);
    bad++;
    continue;
  }
  for (const field of fields) {
    if (!new RegExp(`\\b${field}\\b`).test(block)) {
      console.error(`${l}: missing field ${field}`);
      bad++;
    }
  }
  const heroTitle = (block.match(/heroTitle:\s*"([^"]+)"/) || [, ""])[1];
  if (!heroTitle || heroTitles.has(heroTitle)) {
    console.error(`${l}: missing or duplicated heroTitle`);
    bad++;
  }
  heroTitles.add(heroTitle);
}

if (/\b(placeholder|translationNotice|draftNotice|provisional)\b/i.test(src)) {
  console.error("placeholder machinery or copy found in lib/dictionaries.ts");
  bad++;
}

if (bad) process.exit(1);
console.log("check-i18n: all seven locales complete and distinct");
