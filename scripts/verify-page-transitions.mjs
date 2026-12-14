// Run against next start using the optional Playwright setup in docs/app-showcase/README.md.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.resolve(process.env.APP_QA_TOOLS_DIR ?? ".", "package.json"));
const { chromium, webkit } = require("playwright");
const engine = process.env.APP_QA_ENGINE === "webkit" ? webkit : chromium;
const base = process.env.APP_BASE_URL ?? "http://localhost:3218";
const browser = await engine.launch({ executablePath: process.env.APP_QA_BROWSER });
const errors = [];
const cover = "[data-transition-cover]";

async function open(width, prefix, reduced = false) {
  const page = await browser.newPage({
    viewport: { width, height: 840 },
    hasTouch: width < 1024,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => sessionStorage.setItem("movrr:welcome-shown", "1"));
  await page.goto(base + prefix + "/contact");
  await page.getByRole("button", { name: prefix ? "Alleen noodzakelijk" : "Reject non-essential" }).click();
  return page;
}

async function arrive(page, href) {
  await page.waitForURL(url => url.pathname + url.hash === href);
  await page.waitForFunction(selector => {
    const layer = document.querySelector(selector);
    return layer && getComputedStyle(layer).opacity === "0" && getComputedStyle(layer).pointerEvents === "none";
  }, cover);
  if (href.includes("#")) {
    await page.waitForFunction(() => {
      const target = document.getElementById(location.hash.slice(1));
      const top = target?.getBoundingClientRect().top;
      return top >= 0 && top < innerHeight;
    });
  } else {
    await page.waitForFunction(() => window.scrollY === 0);
  }
}

async function visit(page, link, href, touch) {
  const from = page.url();
  await link.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  if (touch) await link.tap();
  else await link.click();
  await page.waitForFunction(selector => Number(getComputedStyle(document.querySelector(selector)).opacity) > 0.1, cover);
  assert.equal(page.url(), from, "The old page must still be visible during the fade to " + href);
  await page.waitForFunction(selector => getComputedStyle(document.querySelector(selector)).opacity === "1", cover);
  assert.ok(await page.locator(cover).evaluate(layer => {
    const header = document.querySelector("[data-marketing-header] nav");
    if (!header) return true;
    const rect = header.getBoundingClientRect();
    return layer.contains(document.elementFromPoint(rect.left + 20, rect.top + rect.height / 2));
  }), "The sweep must cover the sticky navbar");
  await arrive(page, href);
  assert.equal(await page.locator(cover).getAttribute("data-waiting"), null);
}

async function footer(width, prefix) {
  const page = await open(width, prefix);
  const links = await page.locator("footer a[href]").evaluateAll(nodes =>
    [...new Set(nodes.filter(a => a.origin === location.origin && !a.hash).map(a => a.pathname))],
  );
  assert.ok(links.includes(prefix + "/city-updates") && links.includes(prefix + "/privacy"));
  // Move the starting page and Machine View to the end. Machine View has no footer.
  const last = [prefix + "/contact", prefix + "/machine"].filter(url => links.includes(url));
  for (const href of [...links.filter(url => !last.includes(url)), ...last]) {
    console.log(width, href);
    await visit(page, page.locator('footer a[href="' + href + '"]').last(), href, width < 1024);
  }
  await page.close();
}

async function welcomeNavigation() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(base);
  await page.getByRole("button", { name: "Reject non-essential" }).tap();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ timeout: 20000 });
  const href = "/city-updates#signup";
  await visit(page, dialog.locator('a[href="' + href + '"]'), href, true);
  assert.equal(await dialog.count(), 0);
  await page.locator('footer a[href="#page-top"]').tap();
  await page.waitForFunction(() => window.scrollY === 0);
  assert.equal(await page.locator(cover).evaluate(el => el.getAnimations().length), 0);
  await page.close();
}

async function interruptedNavigation() {
  const page = await open(1440, "");
  let resume;
  const gate = new Promise(resolve => { resume = resolve; });
  await page.route("**/partners**", async route => {
    if (route.request().headers()["next-router-prefetch"]) return route.abort();
    await gate;
    await route.continue();
  });
  const request = page.waitForRequest(r => r.url().includes("/partners") && !r.headers()["next-router-prefetch"]);
  await page.locator('footer a[href="/partners"]').click();
  await request;
  // Hold the response beyond the end of the white sweep.
  await page.waitForTimeout(1100);
  assert.equal(new URL(page.url()).pathname, "/contact");
  assert.equal(await page.locator(cover).evaluate(el => getComputedStyle(el).opacity), "1");
  await page.locator('header a[href="/brands"]:visible').first().click();
  resume();
  await arrive(page, "/brands");

  await visit(page, page.locator('footer a[href="/privacy"]'), "/privacy", false);
  await page.locator('footer a[href="/terms"]').click();
  await page.waitForFunction(selector => Number(getComputedStyle(document.querySelector(selector)).opacity) > 0.1, cover);
  await page.goBack();
  await page.waitForURL("**/brands");
  await page.waitForFunction(() => document.querySelector("[data-transition-band]").getAnimations().length > 0);
  await page.waitForTimeout(1500);
  assert.equal(new URL(page.url()).pathname, "/brands", "Back should cancel the pending navigation");
  await page.goForward();
  await page.waitForURL("**/privacy");
  await visit(page, page.locator('header a[href="/rewards"]:visible').first(), "/rewards", false);
  await page.close();
}

async function reducedMotion() {
  const page = await open(768, "", true);
  await page.locator('footer a[href="/privacy"]').tap();
  await arrive(page, "/privacy");
  assert.equal(await page.locator(cover).evaluate(el => el.getAnimations().length), 0);
  await page.close();
}

async function repeatNavigation() {
  const page = await open(390, "/nl");
  const link = page.locator('footer a[href="/nl/city-updates"]');
  await link.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.waitForFunction(selector => document.querySelector(selector).firstElementChild.getAnimations().length > 0, cover);
  await arrive(page, "/nl/city-updates");
  await page.locator("header button[aria-expanded]").tap();
  const menu = page.getByRole("navigation", { name: "Mobiele hoofdnavigatie" });
  await visit(page, menu.locator('a[href="/nl/rewards"]'), "/nl/rewards", true);
  await visit(page, page.locator('footer a[href="/nl/city-updates"]'), "/nl/city-updates", true);
  await page.close();
}

try {
  await Promise.all([footer(1440, ""), footer(390, "/nl")]);
  await interruptedNavigation();
  await repeatNavigation();
  await welcomeNavigation();
  await reducedMotion();
  assert.deepEqual(errors, []);
  console.log("Page transitions passed in " + engine.name());
} finally {
  await browser.close();
}
