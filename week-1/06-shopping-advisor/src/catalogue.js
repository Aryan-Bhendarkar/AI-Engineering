// Fictional internal catalogue; prices in INR. This is the only source of STORE facts.
export const products = [
  { id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" },
  { id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" },
  { id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" },
  { id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" },
  { id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 },
  { id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 },
];

const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();

// RAM is stored as "16GB"; parse to a number so comparisons are numeric. Missing RAM -> null.
export function ramGB(product) {
  const m = /^(\d+(?:\.\d+)?)\s*gb$/i.exec(product.ram ?? "");
  return m ? Number(m[1]) : null;
}

const view = (p) => ({ ...p, inStock: p.stock > 0 });

const CATEGORY_ALIASES = { laptops: "laptop", accessory: "accessories", notebook: "laptop", notebooks: "laptop" };
const normCategory = (c) => {
  const n = norm(c);
  return CATEGORY_ALIASES[n] ?? n;
};

// Exact name first, then unique partial match; several partial matches -> ambiguity result.
export function findProducts(name, catalogue = products) {
  if (typeof name !== "string" || !norm(name)) return { matches: [] };
  const q = norm(name);
  const exact = catalogue.filter((p) => norm(p.name) === q);
  if (exact.length) return { matches: exact };
  return { matches: catalogue.filter((p) => norm(p.name).includes(q) || q.includes(norm(p.name))) };
}

export function searchProduct(productName, catalogue = products) {
  const { matches } = findProducts(productName, catalogue);
  if (matches.length === 0) return { found: false, message: `No product matching "${productName}" in the store catalogue.` };
  if (matches.length > 1)
    return { found: false, ambiguous: true, message: "Several products match; ask the user which one they mean.", candidates: matches.map((p) => p.name) };
  return { found: true, product: view(matches[0]), currency: "INR" };
}

export function checkStock(productName, catalogue = products) {
  const r = searchProduct(productName, catalogue);
  if (!r.found) return r;
  const { name, stock } = r.product;
  return { found: true, name, inStock: stock > 0, stock };
}

// maxPrice is inclusive. If minRamGB is given, products without a RAM spec are excluded.
// Out-of-stock products ARE returned (with inStock:false) so the model can disclose them.
export function filterProducts({ category, maxPrice, minRamGB } = {}, catalogue = products) {
  const c = typeof category === "string" ? normCategory(category) : "";
  const results = catalogue.filter((p) => {
    if (c && p.category !== c) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (minRamGB !== undefined) {
      const r = ramGB(p);
      if (r === null || r < minRamGB) return false;
    }
    return true;
  });
  return { count: results.length, currency: "INR", products: results.map(view) };
}

// Bonus: combined price of selected products (with quantities) and optional budget check.
export function calculateBundle(items, budget, catalogue = products) {
  const lines = [];
  const problems = [];
  for (const { productName, quantity = 1 } of items) {
    const r = searchProduct(productName, catalogue);
    if (!r.found) {
      problems.push({ productName, issue: r.ambiguous ? "ambiguous" : "not found", ...(r.candidates && { candidates: r.candidates }) });
      continue;
    }
    const p = r.product;
    lines.push({ name: p.name, unitPrice: p.price, quantity, lineTotal: p.price * quantity, inStock: p.stock >= quantity, available: p.stock });
  }
  const total = lines.reduce((s, l) => s + l.lineTotal, 0);
  const out = { currency: "INR", lines, problems, total };
  if (budget !== undefined) Object.assign(out, { budget, withinBudget: total <= budget, ...(total > budget && { exceedsBudgetBy: total - budget }) });
  out.allInStock = lines.every((l) => l.inStock);
  return out;
}
