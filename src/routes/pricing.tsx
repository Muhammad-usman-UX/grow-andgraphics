import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check } from "lucide-react";
import { PageIntro } from "@/components/site";
import { PRICING_INCLUDED_SERVICES, formatUsd, pricingPlans } from "@/lib/pricing";
import { FREE_LAUNCH_ONLY } from "@/lib/products";
import { isPaddleConfigured, openPlanCheckout } from "@/lib/paddle";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — Grow & Graphics" },
      { name: "description", content: "Grow & Graphics is in free launch right now: your first logo, Instagram post, Facebook banner or UI/UX audit is free. Paid plans are coming soon." },
      { property: "og:title", content: "Pricing — Grow & Graphics" },
      { property: "og:description", content: "Free launch right now. Paid plans coming soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pricing,
});

function Pricing() {
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutErrorPlan, setCheckoutErrorPlan] = useState<string | null>(null);
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const paddleReady = isPaddleConfigured();

  async function handleCheckout(planSlug: string) {
    setCheckoutError(null);
    setCheckoutErrorPlan(null);
    setCheckingOut(planSlug);
    const opened = await openPlanCheckout(planSlug);
    setCheckingOut(null);
    if (!opened) {
      setCheckoutError("Checkout is not ready yet. Please try again, or contact the studio.");
      setCheckoutErrorPlan(planSlug);
    }
  }

  if (FREE_LAUNCH_ONLY) {
    return (
      <>
        <PageIntro eyebrow="Pricing" title={<>Free launch, <span className="font-serif font-normal italic text-mint">for now.</span></>}>
          Right now everything is free: your first logo, Instagram post, Facebook banner or UI/UX audit. Paid plans are coming soon, once a few people are using the free launch.
        </PageIntro>
        <section className="mx-auto max-w-3xl px-5 py-20 text-center md:px-8">
          <div className="rounded-2xl border border-border bg-secondary p-8">
            <h2 className="text-xl font-extrabold">Plans are coming soon</h2>
            <p className="mt-3 text-muted-foreground">
              Weekly, Monthly, Yearly and Lifetime plans will be here after the free launch. Until then, start with a free design and tell us what you think.
            </p>
            <Link to="/shop" className="btn-primary mt-6 justify-center">Browse the free launch</Link>
            <p className="mt-4 text-muted-foreground">
              Questions? <Link to="/contact" className="font-bold text-primary underline">Contact the studio</Link>.
            </p>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageIntro eyebrow="Pricing" title={<>One plan, <span className="font-serif font-normal italic text-mint">every product.</span></>}>
        Products only, no services. Weekly is up to 10 products, Monthly is up to 30 products, Yearly is up to 200 products.
      </PageIntro>
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {pricingPlans.map((plan) => (
            <article key={plan.slug} className="flex flex-col rounded-2xl border border-border bg-card p-8">
              <h2 className="text-xl font-extrabold">{plan.name}</h2>
              <p className="mt-4 text-4xl font-extrabold">{formatUsd(plan.priceUsd)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{plan.period}</p>
              <p className="mt-3 text-muted-foreground">{plan.tagline}</p>
              {plan.productsPerPeriod ? (
                <p className="mt-3 rounded-lg bg-secondary px-3 py-2 text-sm font-bold">{plan.productsPerPeriod}</p>
              ) : (
                <p className="mt-3 rounded-lg bg-secondary px-3 py-2 text-sm font-bold">Products only</p>
              )}
              <ul className="mt-6 flex-1 space-y-3">
                {PRICING_INCLUDED_SERVICES.map((service) => (
                  <li key={service} className="flex items-center gap-2 text-sm font-medium"><Check className="h-4 w-4 shrink-0 text-mint" />{service}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => void handleCheckout(plan.slug)}
                disabled={!paddleReady || checkingOut === plan.slug}
                className="btn-primary mt-8 justify-center disabled:opacity-50"
              >
                {checkingOut === plan.slug ? "Opening checkout..." : `Choose ${plan.name}`}
              </button>
              <Link to="/shop" className="mt-3 text-center text-sm font-bold underline">Or start with the free launch</Link>
              {checkoutError && checkoutErrorPlan === plan.slug && (
                <p role="alert" className="mt-3 text-sm text-destructive">{checkoutError}</p>
              )}
            </article>
          ))}
        </div>
        <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-border bg-secondary p-8 text-center">
          <h2 className="text-xl font-extrabold">Sandbox test checkout</h2>
          <p className="mt-3 text-muted-foreground">
            Checkout is in Paddle Sandbox test mode: no real payment is taken. Use a Paddle test card at checkout. All four plans are products only, no services. The free launch offer still applies to single orders in the shop: your first Logo Design, Instagram Post, Facebook Banner or UI/UX Audit is free.
          </p>
          <p className="mt-3 text-muted-foreground">
            Questions about a plan? <Link to="/contact" className="font-bold text-primary underline">Contact the studio</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
