import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path, globals = {}) {
  const src = readFileSync(new URL("../../" + path, import.meta.url), "utf8");
  const code = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  runInNewContext(code, { exports, require, ...globals });
  return exports;
}
const schema = load("lib/feedback.ts");
const input = {
  locale: "nl",
  email: "",
  message: "Mijn rit",
  rating: null,
  website: "",
  category: "idea",
};
function fixture(status = "ok") {
  const calls = [];
  const { submitFeedback } = load("app/actions/feedback.ts", {
    require: (name) =>
      name === "@/lib/feedback"
        ? schema
        : name === "next/headers"
          ? {
              headers: async () =>
                new Headers({ "x-vercel-forwarded-for": "192.0.2.1" }),
            }
          : require(name),
    process: {
      env: {
        VERCEL: "1",
        NEXT_PUBLIC_SUPABASE_URL: "https://fixture.invalid",
        SUPABASE_SERVICE_ROLE_KEY: "test",
      },
    },
    AbortSignal,
    fetch: async (url, params) => {
      calls.push({ url, body: JSON.parse(params.body) });
      return Response.json(status);
    },
  });
  return { calls, submitFeedback };
}
test("optional email, pseudonymous rate bucket and no marketing subscription", async () => {
  const { calls, submitFeedback } = fixture();
  assert.equal(await submitFeedback(input), "ok");
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://fixture.invalid/rest/v1/rpc/submit_website_feedback",
  );
  assert.match(calls[0].body.p_bucket, /^[0-9a-f]{64}$/);
  assert.equal(calls[0].body.p_email, null);
  assert.equal(calls[0].body.p_rating, null);
});
test("rejects malformed or forged inputs before any write", async () => {
  const { calls, submitFeedback } = fixture();
  for (const bad of [
    { message: "   " },
    { message: "a".repeat(3001) },
    { rating: 6 },
    { website: "spam" },
    { locale: "xx" },
    { email: "invalid" },
    { category: "unknown" },
    { status: "resolved" },
  ])
    assert.equal(await submitFeedback({ ...input, ...bad }), "invalid");
  assert.equal(calls.length, 0);
});
test("propagates throttling and fails closed on unknown responses", async () => {
  assert.equal(await fixture("limited").submitFeedback(input), "limited");
  assert.equal(await fixture("unknown").submitFeedback(input), "error");
});
