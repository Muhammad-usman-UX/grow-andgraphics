import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Clock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { AGENT_HELP_LABEL, AGENT_HELP_PRICE_PKR, formatPkr, getProduct, isBuyable } from "@/lib/products";
import { createCheckout } from "@/lib/orders.functions";

export const Route = createFileRoute("/checkout/$slug")({
  loader: ({ params }) => {
    const product = getProduct(params.slug);
    if (!product || !isBuyable(product)) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData ? `Checkout — ${loaderData.product.name} — Grow & Graphics` : "Checkout — Grow & Graphics" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { product } = Route.useLoaderData();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [agentHelp, setAgentHelp] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);

  const total = product.pricePkr! + (agentHelp ? AGENT_HELP_PRICE_PKR : 0);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!agreed) {
      toast.error("Please agree to the refund policy first.");
      return;
    }
    setBusy(true);
    try {
      const { url } = await createCheckout({
        data: { slug: product.slug, name, email, whatsapp, agentHelp, agreedToRefundPolicy: agreed },
      });
      window.location.href = url;
    } catch (err) {
      setBusy(false);
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      if (msg.includes("not configured")) {
        toast.error("Payments aren't switched on yet — we're still in test setup. Try again soon.");
      } else {
        toast.error(msg);
      }
    }
  }

  const inputCls =
    "w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-ring";

  return (
    <section className="mx-auto max-w-5xl px-5 py-12 md:px-8">
      <button
        onClick={() => navigate({ to: "/shop/$slug", params: { slug: product.slug } })}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to {product.name}
      </button>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <form onSubmit={pay} className="animate-rise">
          <p className="eyebrow">Checkout</p>
          <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{product.name}</h1>
          <p className="mt-2 text-muted-foreground">No account needed — just your details and you're done.</p>

          <div className="mt-8 space-y-4">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">Full name</label>
              <input id="name" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Your name" />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">Email</label>
              <input id="email" type="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="whatsapp" className="mb-1.5 block text-sm font-semibold">WhatsApp number</label>
              <input id="whatsapp" type="tel" required maxLength={20} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputCls} placeholder="+92 300 1234567" />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-secondary p-4">
              <input type="checkbox" checked={agentHelp} onChange={(e) => setAgentHelp(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
              <span>
                <span className="block text-sm font-semibold">{AGENT_HELP_LABEL}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  Optional add-on — +{formatPkr(AGENT_HELP_PRICE_PKR)}
                </span>
              </span>
            </label>

            <label className="flex cursor-pointer items-start gap-3 p-1">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 accent-primary" />
              <span className="text-sm text-muted-foreground">
                I agree to the{" "}
                <Link to="/refund-policy" className="font-semibold text-primary underline">
                  refund policy
                </Link>
                .
              </span>
            </label>
          </div>

          <button type="submit" disabled={busy || !agreed} className="btn-primary mt-8 w-full justify-center disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? "Taking you to payment…" : `Pay ${formatPkr(total)}`}
          </button>
          <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-mint" /> Payment is handled securely by Stripe. We're in test mode — no real money moves.
          </p>
        </form>

        <aside className="h-fit animate-rise rounded-3xl border border-border bg-card p-6 shadow-soft">
          <img src={product.image} alt={product.name} width={1024} height={1024} className="aspect-square w-full rounded-2xl object-cover" />
          <h2 className="mt-4 font-display text-lg font-bold">{product.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" /> Delivered in {product.delivery}
          </p>
          <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <span>{product.name}</span>
              <span className="font-semibold">{formatPkr(product.pricePkr!)}</span>
            </div>
            {agentHelp && (
              <div className="flex justify-between">
                <span>Agent Help</span>
                <span className="font-semibold">{formatPkr(AGENT_HELP_PRICE_PKR)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-border pt-2 font-display text-base font-extrabold">
              <span>Total</span>
              <span>{formatPkr(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
