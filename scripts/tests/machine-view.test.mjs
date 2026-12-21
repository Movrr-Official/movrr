import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";

// Run after npm run build. A fresh loopback port avoids testing a dev server.
let server;
let origin;
before(async () => {
  server = spawn(process.execPath, [
    "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "0",
  ], { stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, NODE_ENV: "production" } });
  let log = "";
  for await (const chunk of server.stdout.iterator({ destroyOnReturn: false })) {
    log += chunk;
    origin = log.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    if (origin && log.includes("Ready")) {
      server.stdout.resume();
      return;
    }
  }
  assert.fail("Production server failed to start. Run npm run build first.");
}, { timeout: 30000 });
after(() => { server?.kill(); });

async function get(path, status) {
  const response = await fetch(origin + path, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const body = await response.text();
  console.log(path, response.status);
  assert.equal(response.status, status, path);
  assert.doesNotMatch(response.headers.get("content-type") ?? "", /text\/markdown/i);
  // Ordinary pages also carry the shared translation dictionary. Match the
  // serialized Markdown headings and rendered toolbar, not translation labels.
  assert.ok(!/# (?:Note to AI agents|Opmerking voor AI-agents)|machine-copy-toolbar/i.test(body), path);
  assert.ok(!/\/machine(?:\.md)?(?=[/?#"'<>\s\\)]|$)/i.test(body), path);
  return body;
}

for (const prefix of ["", "/nl"]) {
  for (const suffix of ["/machine", "/machine.md"]) {
    const path = prefix + suffix;
    test(path + " is unavailable", async () => { await get(path, 404); });
  }
  test(prefix + "/press still renders", async () => {
    const html = await get(prefix + "/press", 200);
    assert.match(html, prefix ? /<h1[^>]*>Pers en media/ : /<h1[^>]*>Press &amp; Media/);
  });
  test(prefix + "/app retains both store destinations", async () => {
    const html = await get(prefix + "/app", 200);
    const links = [...html.matchAll(/<a\b[^>]*\bhref="(https:\/\/(?:apps\.apple|play\.google)\.com[^"]*)"/gi)];
    assert.deepEqual(new Set(links.map(match => match[1])), new Set([
      "https://apps.apple.com/nl/app/movrr-ride-earn-rewards/id6819029689",
      "https://play.google.com/store/apps/details?id=nl.movrr.app",
    ]));
  });
}

for (const path of ["/llms.txt", "/sitemap.xml", "/robots.txt"]) {
  test(path + " omits Machine View", async () => { await get(path, 200); });
}

test("no route entries or static exports in production", () => {
  const read = name => JSON.parse(readFileSync(".next/" + name + "-manifest.json", "utf8"));
  const paths = Object.values(read("app-path-routes"));
  const prerendered = read("prerender").routes;
  for (const path of ["/machine", "/nl/machine", "/machine.md", "/nl/machine.md"]) {
    assert.ok(!paths.includes(path) && !(path in prerendered), path);
    assert.ok(!existsSync("public" + path) && !existsSync(".next/server/app" + path + ".body"), path);
  }
});
