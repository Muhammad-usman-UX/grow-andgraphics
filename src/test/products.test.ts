import { describe, expect, it } from "vitest";
import { filterProducts, products } from "@/lib/products";

describe("shop filters", () => {
  it("sorts newest first", () => {
    const out = filterProducts(products, { sort: "newest" });
    const added = out.map((p) => p.added);
    expect([...added].sort((a, b) => b - a)).toEqual(added);
  });
  it("filters by category", () => {
    const out = filterProducts(products, { category: "Icons" });
    expect(out.every((p) => p.category === "Icons")).toBe(true);
    expect(out.length).toBe(2);
  });
});
