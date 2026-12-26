import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check, Clock } from "lucide-react";
import { formatUsd, getProduct, isBuyable, visibleProducts, FREE_LAUNCH_ONLY } from "@/lib/products";
import { Reviews, reviewsOptions } from "@/components/reviews";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/site";
import { openProductCheckout, isPaddleConfigured } from "@/lib/paddle";
import { toast } from "sonner";

export const Route = createFileRoute("/shop/$slug")({
  loader: async ({ params, context }) => {
    const product = getProduct(params.slug);
    if (!product) throw notFound();
    await context.queryClient.ensureQueryData(reviewsOptions);
    return { product };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.product.name} — Grow & Graphics shop` },
          { name: "description", content: loaderData.product.blurb },
          { property: "og:title", content: `${loaderData.product.name} — Grow & Graphics` },
          { property: "og:description", content: loaderData.product.blurb },
          { property: "og:type", content: "product" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Product not found — Grow & Graphics" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-5 py-32 text-center">
      <h1 className="text-3xl font-extrabold">We couldn't find that one.</h1>
      <Link to="/shop" className="btn-primary mt-6">Back to the shop</Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product: p } = Route.useLoaderData();
  const related = visibleProducts().filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 3);
  return (
    <section className="mx-auto max-w-7xl px-5 py-12 md:px-8">
      <Link to="/shop" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All products
      </Link>
      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <img src={p.image} alt={p.name} width={1024} height={1024} className="aspect-square w-full animate-rise rounded-3xl object-cover shadow-soft" />
        <div className="animate-rise">
          <p className="eyebrow">{p.category}{p.badge ? ` · ${p.badge}` : ""}</p>
          <h1 className="mt-3 text-4xl font-extrabold md:text-5xl">{p.name}</h1>
          <p className="mt-6 text-lg text-muted-foreground">{p.description}</p>
          <div className="mt-8 grid grid-cols-2 gap-4 border-y border-border py-6 text-sm">
            <div><p className="eyebrow">Format</p><p className="mt-1 font-semibold">{p.format}</p></div>
            <div><p className="eyebrow">Licence</p><p className="mt-1 font-semibold">Personal & commercial</p></div>
          </div>
          <ul className="mt-6 space-y-2">
            {p.includes.map((i) => (
              <li key={i} className="flex items-center gap-2"><Check className="h-4 w-4 text-mint" />{i}</li>
            ))}
          </ul>
          {isBuyable(p) ? (
            <div className="mt-8 rounded-2xl border border-border bg-secondary p-6">
              <div className="flex items-center justify-between">
                <p className="font-display text-xl font-extrabold text-mint">FREE - Launch Offer</p>
                {p.delivery && <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" /> Delivered in {p.delivery}
                </p>}
              </div>
              {p.priceUsd != null && <p className="mt-2 text-muted-foreground">Normal price <s>{formatUsd(p.priceUsd)}</s></p>}
              <Button asChild className="mt-4 h-auto py-3"><Link to="/checkout/$slug" params={{ slug: p.slug }} className="btn-primary mt-4 w-full justify-center">
                Get It Free
              </Link></Button>
              <p className="mt-3 text-xs text-muted-foreground">
                One free order per product per email or WhatsApp number.
              </p>
            </div>
          ) : FREE_LAUNCH_ONLY ? (
            <div className="mt-8 rounded-2xl border border-border bg-secondary p-6">
              <div className="flex items-center gap-2 font-display font-bold"><Check className="h-4 w-4 text-mint" /> Coming soon</div>
              <p className="mt-2 text-sm text-muted-foreground">This paid template kit is coming after the free launch. Right now everything in the shop is free.</p>
              <Link to="/shop" className="btn-primary mt-4 w-full justify-center">Browse the free launch</Link>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-border bg-secondary p-6">
              <div className="flex items-center gap-2 font-display font-bold"><Check className="h-4 w-4 text-mint" /> Available now</div>
              {p.priceUsd != null && <p className="mt-2 font-display text-xl font-extrabold">{formatUsd(p.priceUsd)}</p>}
              <p className="mt-2 text-sm text-muted-foreground">One-time payment. After checkout, the studio emails your download files. Sandbox test mode is on, so no real payment is taken yet.</p>
              <button disabled={!p.paddlePriceId || !isPaddleConfigured()} onClick={async () => { if (p.paddlePriceId && !(await openProductCheckout(p.paddlePriceId, p.name))) toast.error("Checkout could not open. Please try again."); }} className="btn-primary mt-4 w-full justify-center disabled:cursor-not-allowed disabled:opacity-60">Buy now{p.priceUsd != null ? ` - ${formatUsd(p.priceUsd)}` : ""}</button>
            </div>
          )}
        </div>
      </div>
      <Reviews slug={p.slug} />
      {related.length > 0 && (
        <div className="mt-24">
          <h2 className="text-2xl font-extrabold">You might also like</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((r) => <ProductCard key={r.slug} p={r} />)}
          </div>
        </div>
      )}
    </section>
  );
}
