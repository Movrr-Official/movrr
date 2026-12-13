import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
function load(id, globals = {}) {
  if (!id.startsWith("@/")) return require(id);
  const file = new URL(`../../${id.slice(2)}.ts`, import.meta.url);
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  runInNewContext(outputText, { exports, require: load, Headers, ...globals });
  return exports;
}
const { proxy } = load("@/proxy");
const { PAGE_PATHS } = load("@/locales/types");
function visit(path, language, cookie = "", extra = {}, method = "GET") {
  const headers = { "accept-language": language, cookie, ...extra };
  const result = proxy(
    new NextRequest("https://movrr.nl" + path, { method, headers }),
  );
  assert.equal(result.headers.get("set-cookie"), null);
  return result;
}

test("homepage prioritises explicit choices, regional languages and quality weights", () => {
  for (const [language, cookie, expected] of [
    ["nl-NL,nl;q=0.9,en;q=0.7", "", 307],
    ["NL-be", "movrr_lang=invalid", 307],
    ["en-GB", "movrr_lang=nl", 307],
    ["nl", "movrr_lang=en", 200],
    ["en;q=0.3, nl;q=0.9", "", 307],
    ["nl;q=0.2, en-US", "", 200],
    ["fr, nl;q=0.7, en;q=0.7", "", 307],
    ["fr,de", "", 200],
    ["nl;q=0", "", 200],
    ["nl;q=bogus,nlxyz,*", "", 200],
    ["", "", 200],
  ]) {
    const res = visit("/?utm_campaign=ride%20more", language, cookie);
    assert.equal(res.status, expected, language);
    assert.equal(
      res.headers.get("location"),
      expected === 307 ? "https://movrr.nl/nl?utm_campaign=ride%20more" : null,
    );
    assert.match(res.headers.get("cache-control"), /no-store/);
    assert.match(res.headers.get("vary"), /Accept-Language, Cookie/i);
  }
});

test("both sets of canonical deep links preserve language and saved preference", () => {
  for (const path of Object.values(PAGE_PATHS)) {
    const nl = visit(
      path === "/" ? "/nl" : "/nl" + path,
      "en",
      "movrr_lang=en",
    );
    assert.equal(nl.status, 200);
    assert.equal(nl.headers.get("x-middleware-request-x-movrr-locale"), "nl");
    if (path === "/") continue;
    const en = visit(path, "nl", "movrr_lang=nl");
    assert.equal(en.status, 200);
    assert.equal(en.headers.get("x-middleware-request-x-movrr-locale"), "en");
  }
});

test("crawler, API, asset, machine, prefetch and action requests stay stable", () => {
  for (const path of [
    "/machine",
    "/nl/machine",
    "/machine.md",
    "/api/health",
    "/robots.txt",
    "/sitemap.xml",
    "/missing",
  ]) {
    assert.equal(visit(path, "nl").status, 200);
  }
  for (const headers of [
    { "user-agent": "Googlebot/2.1" },
    { "user-agent": "Bingbot" },
    { "sec-fetch-dest": "empty" },
    { rsc: "1" },
    { "next-router-prefetch": "1" },
    { "next-router-segment-prefetch": "/_tree" },
    { purpose: "prefetch" },
    { "sec-purpose": "prefetch;prerender" },
  ]) {
    assert.equal(visit("/", "nl", "movrr_lang=nl", headers).status, 200);
  }
  assert.equal(visit("/", "nl", "", {}, "POST").status, 200);
});

test("manual choices survive either storage mechanism being blocked", () => {
  for (const blocked of ["cookie", "localStorage", "both", "neither"]) {
    const stored = new Map();
    const { persistLocale } = load("@/lib/i18n/client", {
      document: {
        set cookie(value) {
          if (blocked === "cookie" || blocked === "both")
            throw Error("blocked");
          stored.set("cookie", value);
        },
      },
      window: {
        location: { protocol: "https:" },
        get localStorage() {
          if (blocked === "localStorage" || blocked === "both")
            throw Error("blocked");
          return { setItem: (key, value) => stored.set(key, value) };
        },
      },
    });
    persistLocale("nl");
    persistLocale("en");
    if (blocked !== "cookie" && blocked !== "both") {
      assert.equal(
        stored.get("cookie"),
        "movrr_lang=en; path=/; max-age=31536000; samesite=lax; secure",
      );
    }
    if (blocked !== "localStorage" && blocked !== "both") {
      assert.equal(stored.get("movrr_lang"), "en");
    }
  }
});
