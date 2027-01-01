// Local test only. Fake authentication and HTTP transport, real application and database functions.
import { chromium } from "playwright";
import { database, owner } from "./db.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
const db = await database();
const server = await preview({
  preview: { port: 5498, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch();
const origin = "http://127.0.0.1:5498";
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
page.setDefaultTimeout(4000);
await page.route("**/*", async (r) => {
  const url = new URL(r.request().url());
  if (url.origin === origin) return r.continue();
  if (url.origin !== "https://unit.invalid") return r.abort();
  const respond = (json) =>
    r.fulfill({ headers: { "access-control-allow-origin": "*" }, json });
  if (url.pathname === "/auth/v1/token")
    return respond({
      access_token: "local-fixture",
      refresh_token: "local-fixture",
      token_type: "bearer",
      expires_in: 3600,
      user: { id: owner },
    });
  const op = url.pathname.split("/").pop();
  if (
    ![
      "get_directory_state_v2",
      "save_directory_state",
      "record_widget_click",
      "read_widget",
    ].includes(op)
  )
    return r.abort();
  const args = Object.values(r.request().postDataJSON() || {}).map((x) =>
    typeof x === "object" ? JSON.stringify(x) : x,
  );
  const result = await db.query(
    "select " +
      op +
      "(" +
      args.map((_, i) => "$" + (i + 1)).join(",") +
      ") as data",
    args,
  );
  return respond(result.rows[0].data ?? {});
});
try {
  await page.goto(origin);
  await page.locator("[name=email]").fill("user@example.org");
  await page.locator("[name=password]").fill("local-fixture");
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Sign in");
  await click("Add product");
  await page.getByLabel("Product name").fill("Sample");
  await page
    .getByLabel("Affiliate link", { exact: true })
    .fill("links.example.org/demo");
  await click("Review product");
  await click("Publish");
  await page.waitForSelector('.badge:text("Saved")');
  for (const title of [
    "Performance",
    "Categories & tags",
    "Settings",
    "Directory",
    "Widgets",
  ])
    await page.locator('aside button[title="' + title + '"]').click();
  await click("Create widget");
  await page.getByLabel("Widget name").fill("Sample placement");
  await click("Automatically include");
  await page.getByLabel("Widget workspace").waitFor();
  await click("Handpick");
  await page.getByLabel("Remove Sample from widget").click();
  await click("Add products");
  await page.getByLabel("Filter by workspace").waitFor();
  await page.locator("dialog input[type=checkbox]").check();
  await click("Add selected (1)");
  await page.getByLabel("Disclosure wording").selectOption("-1");
  await page.getByLabel("Custom disclosure").fill("Sample disclosure");
  await click("Save widget");
  await page.waitForSelector('.badge:text("Saved")');
  const state = (await db.query("select get_directory_state() as doc")).rows[0]
    .doc;
  assert.equal(state.rows.length, 1);
  assert.equal(state.widgets[0].manual_only,true);
  assert.equal(state.widgets[0].disclosure,"Sample disclosure");
  const path = "/w/" + state.widgets[0].id;
  await page.goto(origin + path);
  assert.equal(
    await page.locator("a").first().getAttribute("href"),
    "https://links.example.org/demo",
  );
  await page.setViewportSize({ width: 375, height: 780 });
  await page.setContent('<div data-aad-widget="' + path + '"></div>');
  await page.addScriptTag({ url: origin + "/widget.js" });
  assert.equal(
    await page.locator("a").first().getAttribute("href"),
    "https://links.example.org/demo",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Dashboard, product publish, saved widget, hosted path and JS embed passed",
  );
} catch (e) {
  console.error((await page.locator("body").innerText()).slice(-650));
  throw e;
} finally {
  await browser.close();
  server.httpServer.close();
  await db.close();
}
