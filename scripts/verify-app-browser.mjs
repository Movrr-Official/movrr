// Install optional QA tooling in ignored storage; see docs/app-showcase/README.md.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
const toolingRoot = process.env.APP_QA_TOOLS_DIR;
if (!toolingRoot)
  throw new Error(
    "Set APP_QA_TOOLS_DIR to the temporary QA dependency directory",
  );
const require = createRequire(path.resolve(toolingRoot, "package.json"));
const { chromium } = require("playwright");
const axeModule = require("@axe-core/playwright");
const AxeBuilder = axeModule.default ?? axeModule;
const baseUrl = process.env.APP_BASE_URL ?? "http://localhost:3218";
const dir = path.resolve(
  process.env.APP_QA_OUTPUT_DIR ?? ".tmp/app-showcase/browser",
);
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.APP_QA_BROWSER
    ? { executablePath: process.env.APP_QA_BROWSER }
    : {}),
});
const report = [];
for (const route of ["/app", "/nl/app"]) {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 568 : 900 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.__shifts = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.__shifts.push(entry.value);
      }).observe({ type: "layout-shift", buffered: true });
    });
    const response = await page.goto(`${baseUrl}${route}`, {
      waitUntil: "networkidle",
    });
    const reject = page.getByRole("button", {
      name:
        route === "/app" ? "Reject non-essential" : "Alleen noodzakelijk",
      exact: true,
    });
    if (await reject.count()) await reject.click();
    const heroStores = page.locator("main > section").first().locator(
      'a[href*="apps.apple.com"], a[href*="play.google.com"]',
    );
    const storesAboveFold = await heroStores.evaluateAll((links) =>
      links.length === 2 && links.every((link) => {
        const { top, bottom, width, height } = link.getBoundingClientRect();
        return top >= 0 && bottom <= innerHeight && width >= 44 && height >= 44;
      }),
    );
    for (const section of await page.locator("main > section").all()) {
      await section.scrollIntoViewIfNeeded();
    }
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.querySelectorAll("main img")]
          .filter(
            (img) =>
              img.getBoundingClientRect().height &&
              !img.closest("details:not([open])"),
          )
          .map((img) => img.decode().catch(() => {})),
      );
    });
    const checks = await page.evaluate(() => ({
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      height: document.body.scrollHeight,
      h1: document.querySelectorAll("main h1").length,
      sections: document.querySelectorAll("main > section").length,
      canonical: document.querySelector("link[rel=canonical]")?.href,
      headingLabels: [...document.querySelectorAll("main > section")].map((s) =>
        s.getAttribute("aria-labelledby"),
      ),
      images: [...document.querySelectorAll("main img")]
        .filter((i) => !i.closest("details:not([open])"))
        .map((i) => ({
          src: i.currentSrc,
          loaded: i.complete && i.naturalWidth > 0,
          width: i.getBoundingClientRect().width,
        })),
      cls: window.__shifts.reduce((a, b) => a + b, 0),
      brandClosing:
        getComputedStyle(document.querySelector("main > section:last-child"))
          .backgroundColor ===
        getComputedStyle(document.querySelector("main > section:first-child"))
          .backgroundColor,
      phoneFrames: document.querySelectorAll("[data-app-phone]").length,
      fontFamily: getComputedStyle(document.querySelector("main")).fontFamily,
      imageTransferBytes: performance
        .getEntriesByType("resource")
        .filter((r) => r.name.includes("/_next/image"))
        .reduce((sum, r) => sum + r.transferSize, 0),
      footerApp: [...document.querySelectorAll("footer a")].some((a) =>
        /\/app$/.test(a.pathname),
      ),
      navbarApp: [...document.querySelectorAll("header nav a")].some((a) =>
        /\/app$/.test(a.pathname),
      ),
    }));
    const axe = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    const issues = axe.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.map((n) => ({
        target: n.target,
        summary: n.failureSummary,
      })),
    }));
    if (width === 320) {
      const menu = page.locator("header button[aria-expanded]");
      await menu.click();
      const nav = page.getByRole("navigation", {
        name: route === "/app" ? "Mobile primary navigation" : "Mobiele hoofdnavigatie",
      });
      await nav.waitFor();
      const overlay = nav.locator("..");
      const mobileApp = overlay.locator(`a[href="${route}"]`);
      await mobileApp.click({ trial: true });
      const mobileCTA = await mobileApp.boundingBox();
      assert.ok(
        mobileCTA && mobileCTA.y >= 0 && mobileCTA.y + mobileCTA.height <= 568,
        `Mobile download link is outside the viewport: ${JSON.stringify(mobileCTA)}`,
      );
      assert.equal(await overlay.locator('a[href="https://app.movrr.nl/auth/signin"]').count(), 1);
      await mobileApp.click();
      await nav.waitFor({ state: "hidden" });
      assert.equal(new URL(page.url()).pathname, route);
    }
    if ([390, 768, 1440].includes(width)) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: `${dir}/${route.replaceAll("/", "")}-${width}.png`,
        fullPage: true,
      });
    }
    if (route === "/app" && [390, 1440].includes(width)) {
      await heroStores.last().screenshot({ path: `${dir}/google-play-${width}.png` });
      for (const section of await page.locator("main > section").all()) {
        await section.screenshot({
          path: `${dir}/${width}-${await section.getAttribute("aria-labelledby")}.png`,
        });
      }
    }
    const summary = page.locator("main details summary").first();
    await summary.focus();
    await page.keyboard.press("Enter");
    const heatmapOpened = await summary.evaluate((el) => el.parentElement.open);
    const heatmapLoaded = await summary.evaluate(async (el) => {
      const img = el.parentElement.querySelector("img");
      await img.decode();
      return img.naturalWidth > 0;
    });
    const campaignTopic = page.locator('[aria-labelledby="campaign-details-title"] summary').last();
    await campaignTopic.focus();
    await page.keyboard.press("Enter");
    const campaignOpened = await campaignTopic.evaluate((el) => el.parentElement.open);
    await page.keyboard.press("Space");
    const campaignClosed = await campaignTopic.evaluate((el) => !el.parentElement.open);
    const result = {
      route,
      width,
      status: response.status(),
      ...checks,
      errors,
      issues,
      heatmapOpened,
      heatmapLoaded,
      storesAboveFold,
      campaignOpened,
      campaignClosed,
    };
    report.push(result);
    console.log(
      JSON.stringify({
        route,
        width,
        height: result.height,
        overflow: result.scrollWidth - result.width,
        cls: result.cls,
        errors: result.errors,
        issues: result.issues.map((v) => ({ id: v.id, count: v.nodes.length })),
        heatmapOpened,
        storesAboveFold,
        campaignDisclosure: campaignOpened && campaignClosed,
      }),
    );
    await context.close();
  }
}
// Verify the server HTML with JavaScript disabled, plus a standard-motion load.
const noJS = await browser.newContext({
  javaScriptEnabled: false,
  viewport: { width: 390, height: 844 },
});
const plain = await noJS.newPage();
await plain.goto(`${baseUrl}/app`);
console.log(
  "No-JS main content length:",
  (await plain.locator("main").innerText()).length,
);
await plain.screenshot({ path: `${dir}/no-js.png`, fullPage: true });
await noJS.close();
const cityContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
});
const cityPage = await cityContext.newPage();
const cityField = cityPage.locator("#wl-city");
await cityPage.route("**/api/geo", (request) => request.fulfill({ json: {} }));
await cityPage.goto(`${baseUrl}/city-updates`);
await cityPage.evaluate(() => sessionStorage.setItem(
  "movrr-waitlist-draft", JSON.stringify({ city: "Oost-Souburg" }),
));
await cityPage.reload();
await cityPage.waitForFunction(() =>
  JSON.parse(sessionStorage.getItem("movrr-waitlist-draft"))?.city === "",
);
assert.equal(await cityField.inputValue(), "");
await cityField.fill("Eindhoven");
await cityPage.waitForFunction(() => {
  const draft = JSON.parse(sessionStorage.getItem("movrr-waitlist-draft"));
  return draft?.city === "Eindhoven" && draft.citySource === "entered";
});
await cityPage.reload();
await cityPage.waitForFunction(() => document.querySelector("#wl-city")?.value === "Eindhoven");
await cityPage.goto(`${baseUrl}/nl/city-updates?audience=brand&city=Den%20Haag`);
await cityPage.waitForFunction(() => document.querySelector("#wl-city")?.value === "Den Haag");
await cityContext.close();
console.log("City Updates draft, locale and explicit city checks passed");
const motion = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const mp = await motion.newPage();
const explore = mp.locator('main a[href="#ride-map"]');
const store = mp.locator('main a[href*="apps.apple.com"]').first();
const play = mp.locator('main a[href*="play.google.com"]').first();
await mp.goto(`${baseUrl}/app`, { waitUntil: "networkidle" });
const rejectMotion = mp.getByRole("button", {
  name: "Reject non-essential",
  exact: true,
});
if (await rejectMotion.count()) await rejectMotion.click();
for (const link of [
  store,
  play,
  explore,
  mp.locator("main a[href*=contact]"),
]) {
  await link.hover();
  await mp.waitForTimeout(250);
  if (
    await link
      .locator("svg")
      .evaluate((el) => getComputedStyle(el).transform === "none")
  )
    throw new Error("CTA hover arrow effect missing");
  await mp.mouse.move(0, 0);
  await link.focus();
  if (
    await link
      .locator("svg")
      .evaluate((el) => !el.closest("a").matches(":focus-visible"))
  ) {
    await mp.keyboard.press("Tab");
    await mp.keyboard.press("Shift+Tab");
  }
  await mp.waitForTimeout(250);
  if (
    await link
      .locator("svg")
      .evaluate((el) => getComputedStyle(el).transform === "none")
  )
    throw new Error("CTA keyboard arrow effect missing");
}
await mp.emulateMedia({ reducedMotion: "reduce" });
for (const link of [store, play, explore]) {
  await link.hover();
  if (await link.locator("svg").evaluate((el) => getComputedStyle(el).transform !== "none"))
    throw new Error("CTA arrow ignores reduced motion");
}
await mp.screenshot({ path: `${dir}/standard-motion.png` });
await motion.close();
await writeFile(`${dir}/report.json`, JSON.stringify(report, null, 2));
const homeContext = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const home = await homeContext.newPage();
await home.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
await home.screenshot({ path: `${dir}/homepage-reference.png` });
await home.goto(`${baseUrl}/riders`, { waitUntil: "networkidle" });
await home.screenshot({ path: `${dir}/riders-reference.png` });
await homeContext.close();
await browser.close();
if (
  report.some(
    (r) =>
      r.status !== 200 ||
      !r.brandClosing ||
      r.phoneFrames !== 5 ||
      r.scrollWidth > r.width ||
      r.h1 !== 1 ||
      r.sections !== 8 ||
      r.errors.length ||
      r.issues.length ||
      !r.heatmapOpened ||
      !r.heatmapLoaded ||
      !r.storesAboveFold ||
      !r.campaignOpened ||
      !r.campaignClosed ||
      r.cls > 0.1 ||
      !r.footerApp ||
      !r.navbarApp ||
      r.images.some((i) => !i.loaded),
  )
)
  process.exitCode = 1;
