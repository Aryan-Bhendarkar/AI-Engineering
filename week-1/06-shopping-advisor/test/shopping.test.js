import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/catalogue.js";
import { customTools, filterProductsTool, searchProductTool } from "../src/tools.js";
import { createApp } from "../src/app.js";

const names = (r) => r.products.map((p) => p.name);

test("search_product: exact, case-insensitive, partial, unknown, ambiguous", () => {
  assert.equal(C.searchProduct("MacBook Air").product.price, 90000);
  assert.equal(C.searchProduct("  macbook   AIR ").found, true);
  assert.equal(C.searchProduct("dell").product.name, "Dell Inspiron");
  assert.equal(C.searchProduct("iPhone").found, false);
  const amb = C.searchProduct("a"); // many partial matches
  assert.equal(amb.ambiguous, true);
  assert.equal(C.searchProduct("").found, false);
});

test("filter: laptops <= 60000 includes Lenovo, ASUS, Dell (price equal to budget is inclusive)", () => {
  assert.deepEqual(names(C.filterProducts({ category: "laptop", maxPrice: 60000 })), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  assert.deepEqual(names(C.filterProducts({ category: "laptop", maxPrice: 59999 })), ["Lenovo IdeaPad", "ASUS Vivobook"]);
});

test("filter: RAM numeric compare; accessories lack RAM; unavailable RAM requirement", () => {
  const r = C.filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.deepEqual(names(r), ["ASUS Vivobook", "Dell Inspiron"]);
  assert.equal(r.products.find((p) => p.name === "Dell Inspiron").inStock, false);
  assert.equal(C.filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
  assert.equal(C.filterProducts({ category: "laptop", minRamGB: 32 }).count, 0);
  assert.equal(C.filterProducts({ category: "Laptops" }).count, 4);
  assert.equal(C.filterProducts({ category: "accessories", maxPrice: 1500 }).count, 1);
  assert.equal(C.ramGB({ ram: "16GB" }), 16);
  assert.equal(C.ramGB({}), null);
});

test("recommendation helper: available 16GB laptop within 60000 is only ASUS", () => {
  const r = C.filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 }).products.filter((p) => p.inStock);
  assert.deepEqual(r.map((p) => p.name), ["ASUS Vivobook"]);
});

test("check_stock", () => {
  assert.deepEqual(C.checkStock("Dell Inspiron"), { found: true, name: "Dell Inspiron", inStock: false, stock: 0 });
  assert.equal(C.checkStock("Logitech Mouse").inStock, true);
  assert.equal(C.checkStock("nope").found, false);
});

test("bonus calculate_bundle: totals, quantities, budget, stock, unknown", () => {
  const ok = C.calculateBundle([{ productName: "ASUS Vivobook" }, { productName: "Logitech Mouse", quantity: 2 }], 60000);
  assert.equal(ok.total, 58000);
  assert.equal(ok.withinBudget, true);
  const over = C.calculateBundle([{ productName: "MacBook Air" }], 60000);
  assert.equal(over.exceedsBudgetBy, 30000);
  assert.equal(C.calculateBundle([{ productName: "MacBook Air", quantity: 4 }]).allInStock, false);
  assert.equal(C.calculateBundle([{ productName: "Toaster" }]).problems.length, 1);
});

test("tools: three required custom + bonus; zod validation", async () => {
  assert.deepEqual(customTools.map((t) => t.name), ["search_product", "filter_products", "check_stock", "calculate_bundle"]);
  assert.equal(JSON.parse(await searchProductTool.invoke({ productName: "MacBook Air" })).product.price, 90000);
  const f = JSON.parse(await filterProductsTool.invoke({ category: "laptop", maxPrice: 60000, minRamGB: 16 }));
  assert.equal(f.count, 2);
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", maxPrice: -1 }));
  await assert.rejects(() => filterProductsTool.invoke({ category: "laptop", minRamGB: "16" }));
  await assert.rejects(() => searchProductTool.invoke({ productName: 5 }));
});

test("endpoint 200/400/502", async () => {
  const mk = async (ask) => {
    const server = createApp({ ask }).listen(0);
    await new Promise((r) => server.once("listening", r));
    const url = `http://localhost:${server.address().port}/shopping/chat`;
    return { post: (b, raw) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: raw ?? JSON.stringify(b) }), close: () => server.close() };
  };
  let s = await mk(async (p) => `ok:${p}`);
  assert.deepEqual(await (await s.post({ prompt: "price?" })).json(), { response: "ok:price?" });
  for (const bad of [{}, { prompt: "" }, { prompt: 3 }]) assert.equal((await s.post(bad)).status, 400);
  assert.equal((await s.post(null, "{")).status, 400);
  s.close();
  s = await mk(async () => { throw new Error("x"); });
  assert.equal((await s.post({ prompt: "hi" })).status, 502);
  s.close();
});
