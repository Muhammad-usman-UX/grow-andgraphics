import { createFileRoute, Outlet, useMatchRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { PageIntro, ProductCard } from "@/components/site";
import { categories, filterProducts, products, type SortKey } from "@/lib/products";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { title: "Shop — Grow & Graphics" },
      { name: "description", content: "Order design services from Grow & Graphics: logo design, Instagram posts and Facebook banners, delivered fast." },
      { property: "og:title", content: "Shop — Grow & Graphics" },
      { property: "og:description", content: "Logo design, Instagram posts and Facebook banners, delivered fast. Template kits coming soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopLayout,
});

function ShopLayout() {
  const match = useMatchRoute();
  if (match({ to: "/shop/$slug" })) return <Outlet />;
  return <Shop />;
}

function Shop() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<SortKey>("featured");
  const list = useMemo(() => filterProducts(products, { q, category, sort }), [q, category, sort]);

  return (
    <>
      <PageIntro eyebrow="Shop" title="Design, ordered like takeout.">
        Pick a service, tell us what you need, and we deliver. The template kits are still cooking — they're marked Coming soon.
      </PageIntro>
      <section className="mx-auto max-w-7xl px-5 py-12 md:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                  category === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-card px-4 py-2 focus-within:border-ring">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates…" className="w-full min-w-0 bg-transparent text-sm outline-none" />
            </label>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort"
              className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold outline-none">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">{list.length} item{list.length === 1 ? "" : "s"}</p>
        {list.length ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => <ProductCard key={p.slug} p={p} />)}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-border p-16 text-center text-muted-foreground">
            Nothing matches that. Try a different word?
          </div>
        )}
      </section>
    </>
  );
}
