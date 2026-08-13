import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("brand colors stay aligned across CSS and native consumers", () => {
  const css = read("global.css");
  const theme = read("src/theme.tsx");

  for (const token of [
    "--background: 248 250 252",
    "--card: 255 255 255",
    "--foreground: 17 24 39",
    "--muted-foreground: 91 100 112",
    "--primary: 0 51 153",
    "--destructive: 199 0 0",
    "--border: 215 218 224",
    "--background: 7 18 37",
    "--card: 13 27 51",
    "--foreground: 248 250 252",
    "--muted-foreground: 178 186 199",
    "--primary: 127 166 255",
    "--destructive: 255 107 107",
    "--border: 46 69 108",
  ]) {
    assert.match(css, new RegExp(token));
  }

  assert.match(
    theme,
    /export const SEMANTIC_COLORS = \{[\s\S]*light: \{\s*background: "#F8FAFC",\s*card: "#FFFFFF",\s*foreground: "#111827",\s*mutedForeground: "#5B6470",\s*primary: "#003399",\s*destructive: "#C70000",\s*border: "#D7DAE0",\s*\},\s*dark: \{\s*background: "#071225",\s*card: "#0D1B33",\s*foreground: "#F8FAFC",\s*mutedForeground: "#B2BAC7",\s*primary: "#7FA6FF",\s*destructive: "#FF6B6B",\s*border: "#2E456C",\s*\},\s*\} as const;/,
  );

  assert.doesNotMatch(css, /34 197 94/);
  assert.doesNotMatch(theme, /#22C55E/i);
});

test("native system theme mode clears app overrides for Gluestack tokens", () => {
  const provider = read("components/ui/gluestack-ui-provider/index.tsx");

  assert.match(
    provider,
    /mode === ["']system["'] \? ["']unspecified["'] : mode/,
  );
  assert.match(provider, /Appearance\.setColorScheme\(resolvedMode\)/);
  assert.doesNotMatch(provider, /if \(mode !== ["']system["']\)/);
});

test("Lato is loaded once and mapped through Tailwind theme utilities", () => {
  const packageJson = read("package.json");
  const layout = read("src/app/_layout.tsx");
  const css = read("global.css");

  assert.match(packageJson, /"@expo-google-fonts\/lato"/);
  assert.doesNotMatch(packageJson, /@expo-google-fonts\/figtree/);
  assert.match(layout, /from "@expo-google-fonts\/lato"/);
  for (const face of [
    "Lato_300Light",
    "Lato_400Regular",
    "Lato_700Bold",
    "Lato_900Black",
  ]) {
    assert.match(layout, new RegExp(face));
  }
  assert.doesNotMatch(layout, /Figtree/);
  assert.match(css, /--font-body: "Lato_400Regular"/);
  assert.match(css, /--font-heading: "Lato_900Black"/);
  assert.match(css, /--font-sans: "Lato_400Regular"/);
  assert.match(
    css,
    /@media ios \{\s*--font-sans: "Lato_400Regular";\s*\}[\s\S]*@media android \{\s*--font-sans: "Lato_400Regular";/,
  );
});

test("shared primitives carry the brand typography and touch target", () => {
  const text = read("components/ui/text/styles.tsx");
  const heading = read("components/ui/heading/styles.tsx");
  const button = read("components/ui/button/index.tsx");
  const card = read("components/ui/card/styles.tsx");

  assert.match(text, /text-foreground font-body/);
  assert.match(heading, /text-foreground font-heading/);
  assert.match(button, /base: '[^']*min-h-12[^']*rounded-lg[^']*ring-ring/);
  assert.match(button, /base: 'web:select-none font-heading'/);
  assert.match(card, /border border-border rounded-xl/);
  assert.doesNotMatch(`${text}\n${heading}\n${button}\n${card}`, /#(?:[0-9a-f]{3}){1,2}\b/i);
  assert.doesNotMatch(
    `${text}\n${heading}\n${button}\n${card}`,
    /(?:bg|text|border)-(?:white|black|red|green|blue|yellow|gray|slate|neutral)-?\d*/,
  );
});

test("authentication switch keeps a complete native touch target", () => {
  const source = readFileSync("src/app/auth.tsx", "utf8");
  assert.match(
    source,
    /<Switch[\s\S]*?accessibilityLabel="Remember me"[\s\S]*?className="min-h-12 min-w-12"/,
  );
});

test("shared avatar status uses semantic SSP colour", () => {
  const source = readFileSync("components/ui/avatar/index.tsx", "utf8");
  assert.match(source, /bottom-0 bg-primary/);
  assert.doesNotMatch(source, /bg-green-/);
});

test("native tabs and runtime mark use the approved brand assets", () => {
  for (const path of [
    "src/app/(coach)/(tabs)/_layout.tsx",
    "src/app/(player)/(tabs)/_layout.tsx",
  ]) {
    assert.match(read(path), /<NativeTabs[\s\S]*tintColor="#003399"/);
  }

  const mark = readFileSync(
    new URL("../../../assets/brand/ssp-mark.png", import.meta.url),
  );
  assert.equal(
    createHash("sha256").update(mark).digest("hex"),
    "285d48c68c00ec1060f4cc0c0cd0c4694bada2522766c0ccb9c4eec9995bd3f5",
  );
});
