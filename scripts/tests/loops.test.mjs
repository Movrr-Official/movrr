import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function fixture(audience, status = 200, attempts = 1, stale = false, contacts, clock = Date) {
  const calls = [];
  const env = {
    NEXT_PUBLIC_SUPABASE_URL: "https://db.example.org",
    SUPABASE_SERVICE_ROLE_KEY: "db-test",
    LOOPS_API_KEY: "test",
    LOOPS_RIDER_LIST_ID: "r",
    LOOPS_BRAND_LIST_ID: "b",
    LOOPS_PARTNER_LIST_ID: "p",
    CRON_SECRET: "cron",
    LOOPS_ENABLED: "true",
  };
  const fetch = async (url, options) => {
    const body = options.body && JSON.parse(options.body);
    calls.push({ url, body, options });
    if (url.endsWith("/claim_rider_conversion"))
      return Response.json(contacts ? [{
        email: "r+test@example.com", registered_at: "2026-12-17T10:00:00Z",
        signup_id: "one", lease: "lock", attempts,
      }] : []);
    if (url.includes("contacts/find?")) return Response.json(contacts);
    if (url.endsWith("contacts/update"))
      return Response.json({ success: status === 200, id: "contact" }, { status });
    if (url.includes("rider_conversion_delivery?"))
      return Response.json(stale ? [] : [{ signup_id: "one" }]);
    if (url.endsWith("/waitlist")) return new Response(null, { status: 201 });
    if (url.endsWith("/claim_city_update"))
      return Response.json(
        audience
          ? [
              {
                audience,
                email: "r@example.com",
                city: "Delft",
                signup_id: "one",
                lease: "lock",
                attempts,
                geo_city: "excluded",
                name: "private",
              },
            ]
          : [],
      );
    if (url.includes("city_updates_delivery?"))
      return Response.json(stale ? [] : [{ signup_id: "one" }]);
    if (status === 0) throw Error("offline");
    return Response.json({ success: status === 200 }, { status });
  };
  function load(path, modules) {
    const exports = {};
    const source = readFileSync(
      new URL("../../" + path, import.meta.url),
      "utf8",
    );
    runInNewContext(
      ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      }).outputText,
      {
        exports,
        require: (name) => modules[name],
        process: { env },
        fetch,
        Date: clock,
        AbortSignal,
        Response,
        console: { error() {} },
      },
    );
    return exports;
  }
  const loops = load("lib/waitlist/loops.ts", {
    "node:crypto": { randomUUID: () => "one" },
  });
  const cron = load("app/api/cron/loops/route.ts", {
    "@/lib/waitlist/loops": loops,
  });
  return { calls, env, ...loops, ...cron };
}

for (const [audience, id] of Object.entries({
  rider: "r",
  brand: "b",
  partner: "p",
})) {
  test(
    "queues and delivers only the selected list for " + audience,
    async () => {
      const f = fixture(audience);
      const { id: target } = await f.registerForUpdates({ audience });
      assert.equal(await f.syncCityUpdate(target), "created");
      const [insert, claim, send, save] = f.calls;
      assert.equal(insert.body.id, claim.body.target);
      assert.equal(send.url, "https://app.loops.so/api/v1/contacts/create");
      assert.equal(send.options.headers.Authorization, "Bearer test");
      assert.deepEqual(send.body, {
        email: "r@example.com",
        city: "Delft",
        source: "MOVRR City Updates",
        mailingLists: { [id]: true },
      });
      assert.match(save.url, /signup_id=eq.one&lease=eq.lock/);
      assert.equal(save.body.outcome, "created");
    },
  );
}

test("no overwriting subscriptions on conflicts, retries or ambiguous failures", async () => {
  for (const [status, outcome] of [
    [409, "existing"],
    [400, "review"],
    [429, "retry"],
    [503, "retry"],
    [0, "retry"],
  ]) {
    const f = fixture("partner", status);
    assert.equal(await f.syncCityUpdate(), outcome);
    assert.equal(f.calls.length, 3);
    assert.equal(f.calls[2].body.outcome, outcome === "retry" ? null : outcome);
  }
  assert.equal(await fixture("brand", 503, 10).syncCityUpdate(), "review");
});

test("wrong list configuration fails closed", async () => {
  const f = fixture("rider");
  f.env.LOOPS_RIDER_LIST_ID = "b";
  assert.equal(await f.syncCityUpdate(), "retry");
  assert.equal(f.calls.length, 2);
});

test("cron requires a configured secret and stops when empty", async () => {
  const f = fixture(null);
  const request = new Request("https://example.com", {
    headers: { authorization: "Bearer cron" },
  });
  assert.equal((await f.GET(new Request("https://example.com"))).status, 401);
  assert.equal(f.calls.length, 0);
  assert.equal((await f.GET(request)).status, 200);
  assert.equal(f.calls.length, 2);
  delete f.env.CRON_SECRET;
  assert.equal((await f.GET(request)).status, 401);
});

test("an expired lease cannot be reported as a successful delivery", async () => {
  const f = fixture("partner", 200, 1, true);
  await assert.rejects(f.syncCityUpdate(), /lease no longer held/);
});

test("cron stops on a transient failure and cannot send while disabled", async () => {
  const request = new Request("https://example.com", {
    headers: { authorization: "Bearer cron" },
  });
  const f = fixture("rider", 429);
  f.env.LOOPS_ENABLED = "false";
  assert.equal((await f.GET(request)).status, 204);
  assert.equal(f.calls.length, 0);
  f.env.LOOPS_ENABLED = "true";
  assert.equal((await f.GET(request)).status, 503);
  assert.equal(f.calls.length, 4);
  assert.equal(f.calls[2].body.lease, null);
});

const rider = {
  email: "r+test@example.com", id: "contact",
  subscribed: true, mailingLists: { r: true, b: false },
};
test("conversion changes only the two lifecycle properties on an existing rider", async () => {
  const f = fixture(null, 200, 1, false, [rider]);
  assert.equal(await f.syncRiderConversion(), "synced");
  assert.match(f.calls[1].url, /find\?email=r%2Btest%40example.com/);
  assert.deepEqual(f.calls[2].body, {
    email: rider.email, movrrRiderRegistered: true, movrrRiderRegisteredAt: "2026-12-17T10:00:00.000Z",
  });
  assert.equal(f.calls[2].options.method, "PUT");
  assert.match(f.calls[3].url, /signup_id=eq.one&lease=eq.lock/);
});
test("no conversion writes for missing, opted-out, ambiguous or already synced contacts", async () => {
  for (const contacts of [[], [{ ...rider, subscribed: false }],
    [{ ...rider, mailingLists: { b: true } }], [rider, rider],
    [{ ...rider, email: "other@example.com" }],
    [{ ...rider, movrrRiderRegistered: true, movrrRiderRegisteredAt: "2026-12-17T10:00:00Z" }]]) {
    const f = fixture(null, 200, 1, false, contacts);
    await f.syncRiderConversion();
    assert.equal(f.calls.some(c => c.options.method === "PUT"), false);
  }
});
test("conversion failures retry with a limit and stale workers cannot report success", async () => {
  assert.equal(await fixture(null, 429, 1, false, [rider]).syncRiderConversion(), "retry");
  assert.equal(await fixture(null, 503, 10, false, [rider]).syncRiderConversion(), "review");
  await assert.rejects(fixture(null, 200, 1, true, [rider]).syncRiderConversion(), /lease/);
});

test("ten-minute delivery follows reconciliation and retains an independent daily fallback", () => {
  const migration = readFileSync(new URL("../../supabase/migrations/20261217000002_loops_dispatch.sql", import.meta.url), "utf8");
  const { crons } = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
  assert.ok(crons.some(job => job.path === "/api/cron/loops" && job.schedule === "15 5 * * *"));
  assert.match(migration, /'movrr-loops-dispatch','1,11,21,31,41,51 \* \* \* \*'/);
  assert.match(migration, /https:\/\/movrr\.nl\/api\/cron\/loops/);
  assert.match(migration, /revoke all on function movrr_loops_private\.dispatch_due\(\) from public, anon, authenticated, service_role/i);
  assert.doesNotMatch(migration.split("select cron.schedule(").at(-1), /secret|bearer|authorization/i);
});

test("a retry in one queue does not starve the other or exceed the per-run cap", async () => {
  const f = fixture("rider", 503, 1, false, [{ ...rider, subscribed: false }]);
  const response = await f.GET(new Request("https://movrr.nl/api/cron/loops", {
    headers: { authorization: "Bearer cron" },
  }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).processed, 50);
  assert.equal(f.calls.filter(c => c.url.endsWith("/claim_city_update")).length, 1);
  assert.equal(f.calls.filter(c => c.url.endsWith("/claim_rider_conversion")).length, 49);
  assert.equal(f.calls.some(c => c.options.method === "PUT"), false);
});

test("conversion refuses missing or overlapping list IDs before contacting Loops", async () => {
  for (const id of ["r", "", " ", "r "]) {
    const f = fixture(null, 200, 1, false, [rider]);
    f.env.LOOPS_PARTNER_LIST_ID = id;
    assert.equal(await f.syncRiderConversion(), "retry");
    assert.equal(f.calls.length, 2);
    assert.equal(f.calls[1].body.outcome, null);
    assert.equal(f.calls[1].body.lease, null);
  }
});

test("cron stops claiming jobs with time left to finish the last conversion", async () => {
  let now = 0;
  class Clock extends Date {
    static now() { return now; }
  }
  const f = fixture("rider", 200, 1, false, [rider], Clock);
  const pending = f.GET(new Request("https://movrr.nl/api/cron/loops", {
    headers: { authorization: "Bearer cron" },
  }));
  now = 30_000;
  const response = await pending;
  assert.equal(response.status, 200);
  assert.equal((await response.json()).processed, 1);
  assert.equal(f.calls.length, 3);
  assert.equal(f.calls[2].body.outcome, "created");
});
