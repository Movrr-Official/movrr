import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
const compile = (path) =>
  ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
const schemaModule = { exports: {} };
runInNewContext(compile("../../lib/waitlist/schema.ts"), {
  exports: schemaModule.exports,
  require,
});
const actionSource = compile("../../app/actions/waitlist.ts");

function makeAction({
  databaseError,
  unavailable = false,
  apiKey,
  emailError = false,
  loops = false,
} = {}) {
  const synced = [];
  const alerts = [];
  const tasks = [];
  const saved = [];
  const logs = [];
  const sent = [];
  class Resend {
    constructor(key) {
      if (!key) throw new Error("Missing API key");
      this.emails = {
        send: async (message) => (sent.push(message), {
          error: emailError ? { message: "delivery failed" } : null,
        }),
      };
    }
  }
  const modules = {
    "@/lib/waitlist/signup-alerts": {
      signupInbox: () => "hello@movrr.nl",
      deliverSignupAlert: async id => alerts.push(id),
    },
    resend: { Resend },
    "next/server": { after: task => tasks.push(task) },
    "@/lib/waitlist/loops": {
      registerForUpdates: async row => {
        if (databaseError) return { error: databaseError };
        saved.push(row);
        return { error: null, id: "new-signup" };
      },
      syncCityUpdate: async id => synced.push(id),
    },
    "@/lib/waitlist/schema": schemaModule.exports,
    "@/emails/waitlist-confirmation": {
      WaitlistConfirmation: () => ({}),
      waitlistConfirmationText: () => "",
    },
    "@/emails/waitlist-notification": {
      WaitlistNotification: () => ({}),
      waitlistNotificationText: () => "",
    },
    "@/lib/geo": { getGeoFromHeaders: async () => ({ geo_source: "unknown" }) },
    "@/supabase/server": {
      createSupabaseServerClient: async () => {
        if (unavailable) throw new Error("database unavailable");
        return {
          from: () => ({
            insert: async (row) => {
              if (!databaseError) saved.push(row);
              return { error: databaseError };
            },
          }),
        };
      },
    },
    "@/lib/attribution": { classifyAcquisitionChannel: () => "direct" },
    "@/lib/i18n/config": { normalizeLocale: (locale) => locale ?? "en" },
    "@/lib/i18n/dictionary": {
      getDictionary: async () => ({
        pages: {
          waitlist: {
            form: {
              errors: {
                invalid: "invalid",
                duplicate: "duplicate",
                generic: "generic",
              },
            },
          },
        },
      }),
    },
  };
  const exports = {};
  runInNewContext(actionSource, {
    exports,
    require: (name) => modules[name],
    process: { env: { RESEND_API_KEY: apiKey, LOOPS_ENABLED: String(loops) } },
    console: { error: (...args) => logs.push(args) },
  });
  return { submit: exports.submitWaitlist, saved, logs, sent, synced, tasks, alerts };
}

const applicant = (audience) => ({
  audience,
  name: "Example",
  email: "test@example.com",
  city: "Rotterdam",
});

for (const audience of ["rider", "brand", "partner"]) {
  test(`${audience} registration persists despite a missing email key`, async () => {
    const action = makeAction();
    const result = await action.submit(applicant(audience), "en");
    assert.equal(result.success, true);
    assert.equal(action.saved.length, 1);
    assert.equal(action.saved[0].audience, audience);
    assert.equal(action.logs.length, 1);
  });
}

test("database failures never report a successful registration", async () => {
  const action = makeAction({ unavailable: true });
  const result = await action.submit(applicant("rider"), "nl");
  assert.equal(result.success, false);
  assert.equal(result.error, "generic");
  assert.equal(action.saved.length, 0);
});

test("duplicate registrations retain their existing response", async () => {
  const action = makeAction({ databaseError: { code: "23505" } });
  const result = await action.submit(applicant("brand"));
  assert.equal(result.success, false);
  assert.equal(result.error, "duplicate");
});

test("provider-returned email errors are logged without losing a saved registration", async () => {
  const action = makeAction({ apiKey: "test-key", emailError: true });
  const result = await action.submit(applicant("partner"));
  assert.equal(result.success, true);
  assert.equal(action.saved.length, 1);
  assert.equal(action.logs.length, 2);
});

test("successful registration sends confirmation and internal notification", async () => {
  const action = makeAction({ apiKey: "test-key" });
  const result = await action.submit({ ...applicant("brand"), utm_campaign: "launch" }, "en");
  assert.equal(result.success, true);
  assert.equal(action.saved[0].utm_campaign, "launch");
  assert.equal(action.saved[0].source, "movrr_website");
  assert.equal(action.sent.length, 2);
  assert.equal(action.sent[0].to, "test@example.com");
  assert.equal(action.sent[1].to, "hello@movrr.nl");
});

test("invalid audience is rejected without saving or sending email", async () => {
  const action = makeAction({ apiKey: "test-key" });
  const result = await action.submit(applicant("invalid"));
  assert.equal(result.success, false);
  assert.equal(result.error, "invalid");
  assert.equal(action.saved.length, 0);
  assert.equal(action.sent.length, 0);
});

test("Loops runs after a successful insert and independently of Resend", async () => {
  const action = makeAction({ loops: true });
  const result = await action.submit({ ...applicant("rider"), email: "Test@example.com" });
  assert.equal(result.success, true);
  assert.equal(action.saved[0].email, "test@example.com");
  assert.equal(action.tasks.length, 2);
  assert.equal(action.synced.length, 0);
  await Promise.all(action.tasks.map(task => task()));
  assert.deepEqual(action.alerts, ["new-signup"]);
  assert.deepEqual(action.synced, ["new-signup", undefined]);
});

test("queued alerts never duplicate the visitor confirmation or internal message", async () => {
  const action = makeAction({ loops: true, apiKey: "test-key" });
  await action.submit(applicant("brand"));
  await Promise.all(action.tasks.map(task => task()));
  assert.deepEqual(action.sent.map(m => m.to), ["test@example.com"]);
  assert.deepEqual(action.alerts, ["new-signup"]);
});

test("duplicates and database errors do not change mailing preferences", async () => {
  for (const code of ["23505", "42501"]) {
    const action = makeAction({ loops: true, databaseError: { code } });
    assert.equal((await action.submit(applicant("rider"))).success, false);
    assert.equal(action.tasks.length, 0);
    assert.equal(action.sent.length, 0);
  }
});
