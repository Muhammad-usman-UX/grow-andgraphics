import { describe, expect, it } from "vitest";
import { filterProducts, products } from "@/lib/products";

describe("shop filters", () => {
  it("sorts by price low to high", () => {
    const out = filterProducts(products, { sort: "price-asc" });
    expect(out[0]?.price).toBe(12);
  });
  it("filters by category", () => {
    const out = filterProducts(products, { category: "Icons" });
    expect(out.every((p) => p.category === "Icons")).toBe(true);
    expect(out.length).toBe(2);
  });
});
