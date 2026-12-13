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
  eligible: true,
  points_balance: 320,
  voucher_code: "private",
  internal_notes: "private",
};

function fixture(rows) {
  const api = { rows, calls: [] };
  const exports = {};
  runInNewContext(source, {
    exports,
    URL,
    AbortSignal,
    require: (name) => (name === "server-only" ? {} : require(name)),
    process: {
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "https://catalogue.test",
        SUPABASE_SERVICE_ROLE_KEY: "server",
      },
    },
    fetch: async (url, options) => {
      assert.equal(url.href, "https://catalogue.test/rest/v1/rpc/shop_catalog");
      assert.equal(options.method, "POST");
      assert.equal(options.redirect, "error");
      api.calls.push(options.headers.apikey);
      assert.equal(options.cache, "no-store");
      assert.deepEqual(JSON.parse(options.body), { p_actor: null });
      return { ok: true, json: async () => api.rows };
    },
  });
  return { api, catalogue: exports.catalogue };
}

test("reads the mobile feed without rider identity and only returns display fields", async () => {
  const { catalogue } = fixture([
    coffee,
    null,
    { ...coffee, status: "inactive" },
  ]);
  const result = await catalogue();
  assert.equal(result.failed, false);
  assert.equal(result.items.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(result.items[0])), {
    id: coffee.id,
    title: "Coffee",
    category: "Cafe",
    comingSoon: false,
    partner: "",
    description: "",
    points: 150,
    story: "coffee",
    image: "/images/marketplace/coffee.webp",
    available: true,
  });
});

test("disabled previews omit partner claims, while hold never advertises a launch", async () => {
  const example = {
    ...coffee,
    pilot_invitation_id: "00000000-0000-4000-8000-000000000001",
    description: "Claim now",
    partner: { name: "Example" },
    operating_state: "disabled",
  };
  const { api, catalogue } = fixture([example]);
  const [preview] = (await catalogue()).items;
  assert.equal(preview.comingSoon, true);
  assert.ok(!JSON.stringify(preview).includes(example.pilot_invitation_id));
  assert.equal(preview.available, false);
  assert.equal(preview.partner, "");
  assert.equal(preview.description, "");
  api.rows = [{ ...example, operating_state: undefined }];
  const [unknown] = (await catalogue()).items;
  assert.equal(unknown.comingSoon, true);
  assert.equal(unknown.partner, "");
  assert.equal(unknown.available, false);
  api.rows = [{ ...example, operating_state: "hold" }];
  const [paused] = (await catalogue()).items;
  assert.equal(paused.comingSoon, false);
  assert.equal(paused.available, false);
  api.rows = [coffee];
  assert.equal((await catalogue()).items[0].available, true);
});

test("new rewards appear automatically and withdrawn rewards disappear", async () => {
  const { api, catalogue } = fixture([coffee]);
  assert.equal((await catalogue()).items.length, 1);
  const added = {
    ...coffee,
    id: "20000000-0000-4000-8000-000000000002",
    sku: "NEW",
    title: "Tea",
    redemption_enabled: false,
  };
  api.rows = [coffee, added];
  const result = await catalogue();
  assert.equal(result.items.length, 2);
  assert.equal(result.items[1].title, "Tea");
  assert.equal(result.items[1].available, false);
  api.rows = [];
  assert.equal((await catalogue()).items.length, 0);
  assert.deepEqual(api.calls, ["server", "server", "server"]);
});

test("invalid shop response fails closed", async () => {
  const { catalogue } = fixture(null);
  const result = await catalogue();
  assert.equal(result.failed, true);
  assert.equal(result.items.length, 0);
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

test("rejects untrusted photos", async () => {
  const { catalogue } = fixture([
    { ...coffee, thumbnail_url: "https://example.test/a" },
  ]);
  const result = await catalogue();
  assert.equal(result.items[0].image, null);
});
