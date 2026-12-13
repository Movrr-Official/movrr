import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const source = ts.transpileModule(
  readFileSync(
    new URL("../../lib/marketplace/catalogue.ts", import.meta.url),
    "utf8",
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;

const coffee = {
  id: "20000000-0000-4000-8000-000000000001",
  title: "Coffee",
  category: "Cafe",
  sku: "MOVRR-VOUCHER-COFFEE-007",
  thumbnail_url:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600",
  status: "active",
  points_price: 150,
  available: true,
  redemption_enabled: true,
  operating_state: "enabled",
  internal_notes: "private",
};

function fixture(rows, mode = "production") {
  const api = { ids: [{ id: coffee.id }], calls: [] };
  const exports = {};
  runInNewContext(source, {
    exports,
    URL,
    AbortSignal,
    require: (name) => (name === "server-only" ? {} : require(name)),
    process: {
      env: {
        NODE_ENV: mode,
        MOVRR_MARKETPLACE_PREVIEW: "1",
        NEXT_PUBLIC_SUPABASE_URL: "https://catalogue.test",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "public",
        SUPABASE_SERVICE_ROLE_KEY: "server",
      },
    },
    fetch: async (url, options) => {
      const shop = url.pathname === "/rest/v1/rpc/shop_catalog";
      api.calls.push(options.headers.apikey);
      assert.equal(options.cache, "no-store");
      if (shop) assert.deepEqual(JSON.parse(options.body), { p_actor: null });
      return { ok: true, json: async () => (shop ? rows : api.ids) };
    },
  });
  return { api, catalogue: exports.catalogue };
}

test("production honours public visibility on every read despite a preview flag", async () => {
  const { api, catalogue } = fixture([
    coffee,
    null,
    { ...coffee, status: "inactive" },
    { ...coffee, id: "20000000-0000-4000-8000-000000000002" },
  ]);
  const result = await catalogue();
  assert.equal(result.preview, false);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].image, "/images/marketplace/coffee.webp");
  assert.equal(result.items[0].available, true);
  assert.ok(!("internal_notes" in result.items[0]));
  api.ids = [];
  assert.equal((await catalogue()).items.length, 0);
  assert.deepEqual(api.calls, ["public", "server", "public"]);
});

test("invalid visibility response fails closed before accessing the shop", async () => {
  const { api, catalogue } = fixture([coffee]);
  api.ids = null;
  const result = await catalogue();
  assert.equal(result.failed, true);
  assert.equal(result.items.length, 0);
  assert.deepEqual(api.calls, ["public"]);
});

test("partner uploads take priority and unavailable items stay unavailable", async () => {
  const thumbnail_url =
    "https://catalogue.test/storage/v1/object/public/reward-catalog/rewards/new.jpg";
  for (const change of [
    { inventory_type: "limited", inventory_count: 0 },
    { redemption_enabled: false },
    { available: false },
    { operating_state: "paused" },
  ]) {
    const { catalogue } = fixture([{ ...coffee, thumbnail_url, ...change }]);
    const [item] = (await catalogue()).items;
    assert.equal(item.image, thumbnail_url);
    assert.equal(item.available, false);
  }
});

test("local preview labels its results and rejects untrusted photos", async () => {
  const { catalogue } = fixture(
    [{ ...coffee, thumbnail_url: "https://example.test/a" }],
    "development",
  );
  const result = await catalogue();
  assert.equal(result.preview, true);
  assert.equal(result.items[0].image, null);
});
