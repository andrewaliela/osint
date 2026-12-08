// Fail if a tracked-looking source file contains credential-like literals.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const roots = ["app", "components", "lib", "scripts", "proxy.ts", "next.config.ts"];
const pattern = /(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN (RSA|OPENSSH) PRIVATE KEY)/;
let bad = 0;
function walk(p) {
  if (!statSync(p).isDirectory()) {
    if (/\.(ts|tsx|js|mjs|css)$/.test(p) && pattern.test(readFileSync(p, "utf8"))) {
      console.error("Credential-like literal in", p); bad++;
    }
    return;
  }
  for (const e of readdirSync(p)) {
    const f = join(p, e);
    if (statSync(f).isDirectory()) walk(f);
    else if (/\.(ts|tsx|js|mjs|css)$/.test(f) && pattern.test(readFileSync(f, "utf8"))) {
      console.error("Credential-like literal in", f); bad++;
    }
  }
}
for (const r of roots) walk(r);
if (bad) process.exit(1);
console.log("check-secrets: passed");
