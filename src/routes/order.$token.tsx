import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, MessageCircle, PartyPopper } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { formatPkr } from "@/lib/products";
import { getOrderByToken } from "@/lib/orders.functions";

export const Route = createFileRoute("/order/$token")({
  loader: async ({ params }) => {
    const order = await getOrderByToken({ data: { token: params.token } });
    return { order, token: params.token };
  },
  head: () => ({
    meta: [{ title: "Your order — Grow & Graphics" }, { name: "robots", content: "noindex" }],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { order, token } = Route.useLoaderData();
  const [copied, setCopied] = useState(false);

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-5 py-32 text-center">
        <h1 className="text-3xl font-extrabold">This link isn't valid.</h1>
        <p className="mt-3 text-muted-foreground">
          Order links are private and only work once payment is complete. If you think this is a mistake, email us at meet.withmuhammad1@gmail.com.
        </p>
        <Link to="/shop" className="btn-primary mt-6">Back to the shop</Link>
      </div>
    );
  }

  const url = `${window.location.origin}/order/${token}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`My Grow & Graphics order link: ${url}`)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy — long-press the link instead.");
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-5 py-16 md:px-8">
      <div className="animate-rise rounded-3xl border border-border bg-card p-8 shadow-soft">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <PartyPopper className="h-6 w-6" />
          </span>
          <div>
            <p className="eyebrow">Payment received</p>
            <h1 className="text-2xl font-extrabold">Thanks, {order.customerName.split(" ")[0]} — your order is in.</h1>
          </div>
        </div>

        <div className="mt-8 space-y-2 rounded-2xl bg-secondary p-5 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Product</span><span className="font-semibold">{order.productName}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Agent Help</span><span className="font-semibold">{order.agentHelp ? "Yes" : "No"}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Total paid</span><span className="font-semibold">{formatPkr(order.totalPkr)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Order status</span><span className="font-semibold">{order.orderStatus}</span></div>
        </div>

        <div className="mt-8 rounded-2xl border border-border p-5">
          <h2 className="font-display font-bold">Next step: fill in your project details</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            We'll ask what you want designed — colours, text, references — right here. That form is coming next; for now, keep this link safe. It's the only way back to your order.
          </p>
        </div>

        <div className="mt-8">
          <p className="text-sm font-semibold">Your private order link</p>
          <p className="mt-2 break-all rounded-xl bg-secondary px-4 py-3 font-mono text-xs text-muted-foreground">{url}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button onClick={copyLink} className="btn-primary flex-1 justify-center">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-outline flex-1 justify-center">
              <MessageCircle className="h-4 w-4" /> Send this link to my WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
