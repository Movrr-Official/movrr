import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function fixture(overrides = {}, status = 200, event = "delivered", stale = false) {
  const calls = [];
  const env = { RESEND_API_KEY: "test", CRON_SECRET: "test", MOVRR_NOTIFY_EMAIL: "team@movrr.nl" };
  const job = {
    id: "job", lease: "lock", first_attempt: new Date().toISOString(), attempts: 1,
    provider_id: null, kind: "city", occurred_at: "2026-12-28T10:00:00Z",
    contact: { audience: "brand", email: "rider@example.com" }, ...overrides,
  };
  const database = async (path, method, body) => {
    calls.push({path, method, body});
    if (method === "POST") return Response.json([job]);
    return Response.json(stale ? [] : [{id: job.id}]);
  };
  const fetch = async (url, options) => {
    calls.push({url, options});
    return Response.json({id: "receipt", last_event: event}, {status});
  };
  const modules = {
    "./loops": {database},
    "@react-email/components": {render: async node => node},
    "@/emails/rider-registration": {RiderRegistration: () => "account"},
    "@/emails/waitlist-notification": {WaitlistNotification: props => props.submittedAt, waitlistNotificationText: () => "city"},
  };
  function load(path) {
    const source = readFileSync(new URL("../../" + path, import.meta.url), "utf8");
    const exports = {};
    runInNewContext(ts.transpileModule(source, {compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020,
    }}).outputText, {exports, require: n => modules[n], process: {env}, fetch, Response, AbortSignal, console: {error() {}}});
    return exports;
  }
  const worker = load("lib/waitlist/signup-alerts.ts");
  modules["@/lib/waitlist/signup-alerts"] = worker;
  return {worker, calls, env, route: load("app/api/cron/signup-alerts/route.ts")};
}

test("only approved inboxes receive alerts and retries have a stable key and body", async () => {
  const {worker, calls, env} = fixture();
  for (const inbox of ["", "team@movrr.nl", "bad@example.com", "signups@movrr.nl,other@example.com"]) {
    env.MOVRR_NOTIFY_EMAIL = inbox;
    assert.equal(worker.signupInbox(), "hello@movrr.nl");
  }
  env.MOVRR_NOTIFY_EMAIL = "signups@movrr.nl";
  for (let i=0;i<2;i++) await worker.deliverSignupAlert("city-id");
  assert.equal(calls[0].body.target,"city-id");
  assert.equal(calls[1].options.headers["Idempotency-Key"],"movrr-signup/job");
  assert.equal(calls[1].options.body,calls[4].options.body);
  assert.deepEqual(JSON.parse(calls[1].options.body).to, ["signups@movrr.nl"]);
  assert.equal(calls[2].body.provider_id,"receipt");
  assert.match(calls[2].path,/lease=eq.lock/);
});

test("verified rider uses its own template and does not subscribe the account", async () => {
  const {worker, calls} = fixture({kind:"account"});
  await worker.deliverSignupAlert();
  assert.equal(JSON.parse(calls[1].options.body).html,"account");
  assert.equal(calls.length,3);
});

for (const event of ["delivered","bounced","suppressed","sent","failed"]) {
  test("receipt " + event + " never resends", async () => {
    const {worker, calls} = fixture({provider_id:"receipt"},200,event);
    await worker.deliverSignupAlert();
    assert.equal(calls[1].url,"https://api.resend.com/emails/receipt");
    assert.equal(calls[1].options.body,undefined);
    assert.equal(calls[2].body.outcome,event==="delivered" ? "delivered" : event==="sent" ? null : "review");
  });
}

test("retry transient errors, cap attempts and stop before idempotency expires", async () => {
  assert.equal(await fixture({},429).worker.deliverSignupAlert(),"retry");
  assert.equal(await fixture({attempts:10},503).worker.deliverSignupAlert(),"review");
  const expired=fixture({first_attempt:"2020-01-01"});
  assert.equal(await expired.worker.deliverSignupAlert(),"review");
  assert.equal(expired.calls.length,2);
  assert.equal(await fixture({contact:null}).worker.deliverSignupAlert(),"skipped");
  await assert.rejects(fixture({},200,"delivered",true).worker.deliverSignupAlert(),/lease/);
});

test("anonymous cron cannot claim an alert",async () => {
  const {route, calls}=fixture();
  assert.equal((await route.GET(new Request("https://example.com"))).status,401);
  assert.equal(calls.length,0);
});
