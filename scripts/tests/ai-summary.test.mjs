import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Exercise the site's real route and canonical URL helpers, including Dutch paths.
function loadModule(id) {
  assert.ok(id.startsWith("@/"));
  const file = new URL(`../../${id.slice(2)}.ts`, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  runInNewContext(outputText, {
    exports,
    require: loadModule,
    URL,
    process: { env: {} },
  });
  return exports;
}

const { getSummaryLinks } = loadModule("@/lib/ai-summary");
const { summaryMarks } = loadModule("@/components/icons/summaryMarks");
const publicPaths = [
  "",
  "/app",
  "/city-updates",
  "/how-it-works",
  "/rewards",
  "/marketplace",
  "/brands",
  "/riders",
  "/about",
  "/blog",
  "/press",
  "/help",
  "/careers",
  "/contact",
  "/feedback",
  "/partners",
  "/accessibility",
];

for (const locale of ["en", "nl"]) {
  const prefix = locale === "nl" ? "/nl" : "";
  test(`AI summaries use only the public ${locale} page and a distinct prompt per topic`, () => {
    const prompts = new Set();
    for (const path of publicPaths) {
      const { links } = getSummaryLinks(prefix + path || "/", locale);
      assert.equal(links.length, 3);
      const urls = Array.from(links, ({ href }) => new URL(href));
      assert.deepEqual(
        urls.map((url) => url.origin + url.pathname),
        [
          "https://claude.ai/new",
          "https://chatgpt.com/",
          "https://www.google.com/search",
        ],
      );
      assert.equal(urls[2].searchParams.get("udm"), "50");
      const prompt = urls[0].searchParams.get("q");
      assert.match(
        prompt,
        locale === "nl" ? /in het Nederlands/ : /in English/,
      );
      const source = `https://movrr.nl${prefix}${path}`;
      assert.deepEqual(prompt.match(/https?:\S+/g), [source]);
      prompts.add(prompt.replace(source, ""));
      for (const [i, url] of urls.entries()) {
        assert.ok(summaryMarks[links[i].icon]);
        assert.equal(url.searchParams.get("q"), prompt);
        assert.deepEqual(
          [...url.searchParams.keys()],
          i === 2 ? ["udm", "q"] : ["q"],
        );
      }
    }
    assert.equal(prompts.size, publicPaths.length);
  });

  test(`AI summaries exclude private, unknown and legal routes in ${locale}`, () => {
    for (const path of [
      "/machine",
      "/account",
      "/account-deletion",
      "/privacy",
      "/terms",
      "/cookies",
      "/sitemap-page",
      "/brands?token=private",
      "/app#private",
      "/blog/draft",
    ]) {
      assert.equal(getSummaryLinks(prefix + path, locale), null);
    }
  });
}
