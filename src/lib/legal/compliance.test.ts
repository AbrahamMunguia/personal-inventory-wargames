/**
 * Guard rails for the licence / trademark workarounds documented in
 * docs/legal/copyright-review.md. If one of these fails, re-read that doc
 * before "fixing" the test.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import messages from "@/messages/en.json";
import { COLLECTIONS } from "@/config/collections";

const ROOT = process.cwd();

function flatten(obj: unknown, prefix = ""): Array<[string, string]> {
  if (typeof obj === "string") return [[prefix, obj]];
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([key, value]) =>
      flatten(value, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [];
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

describe("40kdc-data licence attribution", () => {
  it("uses the exact credit text the package licence requires", () => {
    expect(messages.About.attribution).toBe("Powered by 40kdc-data");
  });

  it("credits the CC BY 4.0 enrichment data authors", () => {
    expect(messages.About.dataLicense).toContain(
      "Alpaca Software and the 40kdc community contributors",
    );
    expect(messages.About.dataLicense).toContain("CC BY 4.0");
  });

  it("keeps the dataset opt-in in the deploy workflow", () => {
    const workflow = readFileSync(
      path.join(ROOT, ".github/workflows/deploy-pages.yml"),
      "utf8",
    );
    expect(workflow).toMatch(/NEXT_PUBLIC_ENABLE_40KDC_LOOKUP: \$\{\{ vars\.ENABLE_40KDC_LOOKUP \|\| 'false' \}\}/);
  });
});

describe("third-party trademarks in UI copy", () => {
  const TRADEMARKS =
    /warhammer|games workshop|stormtrooper|star wars|citadel|tamiya|gundam|bandai|halo|mantic|microsoft/i;
  const ALLOWED_KEYS = new Set([
    "About.trademarkDisclaimer",
    "ModelForm.unitLookupDisclaimer",
  ]);

  it("only mentions third-party marks inside disclaimer strings", () => {
    const offenders = flatten(messages)
      .filter(([key, value]) => TRADEMARKS.test(value) && !ALLOWED_KEYS.has(key))
      .map(([key]) => key);
    expect(offenders).toEqual([]);
  });

  it("ships the trademark disclaimer", () => {
    expect(messages.About.trademarkDisclaimer).toMatch(/not affiliated with or endorsed by/i);
  });

  it("covers every My collections game in the disclaimer", () => {
    for (const collection of COLLECTIONS) {
      // First word of the label is the brand ("Warhammer", "Gundam", "Halo").
      const brand = collection.label.split(/[\s:]/)[0];
      expect(messages.About.trademarkDisclaimer).toContain(brand);
    }
  });
});

describe("app icon", () => {
  it("uses the project's own SVG mark, not the create-next-app (Vercel) favicon", () => {
    const appDir = path.join(ROOT, "src/app");
    expect(readdirSync(appDir)).not.toContain("favicon.ico");
    expect(readFileSync(path.join(appDir, "icon.svg"), "utf8")).toContain("Backlog Bench");
  });
});

describe("icon licence", () => {
  it("ships the current lucide licence text with the site", () => {
    const shipped = readFileSync(path.join(ROOT, "public/licenses/lucide.txt"), "utf8");
    const upstream = readFileSync(path.join(ROOT, "node_modules/lucide-react/LICENSE"), "utf8");
    expect(shipped).toBe(upstream);
  });

  it("takes collection and faction icons from lucide only", () => {
    for (const file of ["src/config/collections.ts", "src/config/faction-icons.ts"]) {
      const source = readFileSync(path.join(ROOT, file), "utf8");
      const packages = [...source.matchAll(/from "([^"]+)"/g)]
        .map((match) => match[1])
        .filter((name) => !name.startsWith("."));
      expect(packages).toEqual(["lucide-react"]);
    }
  });
});

describe("bundled public assets", () => {
  it("contains no third-party images or fonts in public/", () => {
    const publicDir = path.join(ROOT, "public");
    const files = (() => {
      try {
        return listFiles(publicDir).map((file) => path.relative(publicDir, file));
      } catch {
        return [];
      }
    })();
    const media = files.filter((file) =>
      /\.(png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|mp3|mp4)$/i.test(file),
    );
    expect(media).toEqual([]);
  });
});
