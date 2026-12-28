import { chromium } from "playwright-core";
import { PNG } from "pngjs";
import type { RawRow, Rules } from "../app/domain/contracts.ts";

const port = "5198";
const origin = `http://127.0.0.1:${port}`;
const places = [
  { name: "Fixture grocery A", lat: 60.170, lon: 24.938 },
  { name: "Fixture grocery B", lat: 60.173, lon: 24.938 },
  { name: "Fixture grocery C", lat: 60.170, lon: 24.944 },
];
const server = Bun.spawn(["bun", "run", "dev"], { env: { ...process.env, PORT: port }, stdout: "ignore", stderr: "inherit" });
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  let ready = false;
  for (let i = 0; i < 100 && !ready; i++) {
    ready = await fetch(origin + "/api/data").then((r) => r.ok).catch(() => false);
    if (!ready) await Bun.sleep(100);
  }
  if (!ready) throw new Error("Demo did not start");
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const tile = new PNG({ width: 256, height: 256 });
  tile.data.fill(255);
  const tilePng = PNG.sync.write(tile);
  for (const viewport of [{ width: 1280, height: 850 }, { width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    // Use real Leaflet scripts and interactions, but never contact the external map provider.
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      if (url.hostname === "server.arcgisonline.com") return route.fulfill({ contentType: "image/png", body: tilePng });
      errors.push(`Unexpected request: ${url.hostname}`);
      return route.abort();
    });
    await page.route(origin + "/api/data", async (route) => {
      const response = await route.fetch();
      const body = await response.json() as { rows: RawRow[] };
      body.rows = places.map(({ name }, i) => ({ ...body.rows[0], id: `map-fixture-${i}`, date: "2026-12-01", amount: -100, amount_orig: -100, account: "op", kind: "CARD PAYMENT", counterparty: name, merchant: name.toLowerCase(), details: "", source: "fixture" }));
      await route.fulfill({ response, json: body });
    });
    await page.route(origin + "/rules.json", async (route) => {
      const response = await route.fetch();
      const rules = await response.json() as Rules;
      const merchants = { ...rules.merchants };
      const brands = { ...rules.brands };
      const brand_city: Record<string, string> = {};
      const points: Record<string, { lat: number; lon: number; approx: boolean }> = {};
      for (const { name, lat, lon } of places) {
        merchants[name.toLowerCase()] = { category: "Groceries", confidence: "high" };
        brands[name.toLowerCase()] = { brand: name, domain: "" };
        brand_city[name] = "Helsinki";
        points[`${name}|Helsinki`] = { lat, lon, approx: false };
      }
      await route.fulfill({ response, json: { ...rules, merchants, brands, places: { online: [], brand_city, points } } });
    });
    await page.goto(origin + "/year");
    await page.getByText("Spending map", { exact: true }).click();
    await page.waitForFunction(() => document.getElementById("map-lead")?.textContent?.includes("3 places"));
    const cluster = page.locator("#map .pin.cluster");
    await cluster.waitFor({ state: "visible" });
    await cluster.click();
    await page.waitForFunction(() => document.querySelectorAll("#map .pin:not(.cluster)").length === 3);
    await page.locator("#map .pin:not(.cluster)").first().click();
    await page.waitForURL(/\/category\/groceries/);
    if (errors.length) throw new Error(errors.join("\n"));
    await page.close();
    console.log(`Map cluster expands and merchant pin opens category at ${viewport.width}x${viewport.height}`);
  }
} finally {
  await browser?.close();
  server.kill();
  await server.exited;
}
