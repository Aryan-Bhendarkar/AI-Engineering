import { tool } from "langchain";
import * as z from "zod";
import { calculateBundle, checkStock, filterProducts, searchProduct } from "./catalogue.js";

const run = (name, args, fn) => {
  console.log(`[tool] ${name}`, JSON.stringify(args));
  return JSON.stringify(fn());
};

export const searchProductTool = tool(
  async ({ productName }) => run("search_product", { productName }, () => searchProduct(productName)),
  {
    name: "search_product",
    description: "Exact lookup of ONE product in OUR STORE catalogue by name: returns price (INR), stock, category and specs. Use for 'price of X' or details of a specific store product.",
    schema: z.object({ productName: z.string().describe("Product name, e.g. 'MacBook Air'") }),
  },
);

export const filterProductsTool = tool(
  async (args) => run("filter_products", args, () => filterProducts(args)),
  {
    name: "filter_products",
    description: "List OUR STORE products by category with optional maxPrice (inclusive, INR) and minimum RAM in GB. Returns every match INCLUDING out-of-stock ones with stock info. Categories: laptop, accessories.",
    schema: z.object({
      category: z.string().describe("Product category: 'laptop' or 'accessories'"),
      maxPrice: z.number().nonnegative().finite().optional().describe("Maximum price in INR, inclusive"),
      minRamGB: z.number().positive().finite().optional().describe("Minimum RAM in GB, e.g. 16"),
    }),
  },
);

export const checkStockTool = tool(
  async ({ productName }) => run("check_stock", { productName }, () => checkStock(productName)),
  {
    name: "check_stock",
    description: "Check whether ONE product is currently available in OUR STORE and how many units are in stock.",
    schema: z.object({ productName: z.string().describe("Product name") }),
  },
);

// Bonus tool
export const bundleTool = tool(
  async (args) => run("calculate_bundle", args, () => calculateBundle(args.items, args.budget)),
  {
    name: "calculate_bundle",
    description: "Compute the exact combined store price of several selected products with quantities, optionally checking it against a budget. Use instead of adding prices yourself.",
    schema: z.object({
      items: z.array(z.object({
        productName: z.string(),
        quantity: z.number().int().positive().optional().describe("Defaults to 1"),
      })).min(1),
      budget: z.number().nonnegative().finite().optional().describe("Budget in INR to check against"),
    }),
  },
);

export const customTools = [searchProductTool, filterProductsTool, checkStockTool, bundleTool];
